import { Client, Pool } from "pg";
import { type NextRequest } from "next/server";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@localhost:5432/pg_magic";

const CHANNEL = "presence";
const STALE_THRESHOLD_S = 30;

const pool = new Pool({ connectionString: DATABASE_URL, max: 5 });

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// Singleton stale-presence cleanup
// ---------------------------------------------------------------------------
let cleanupStarted = false;

function startCleanup() {
  if (cleanupStarted) return;
  cleanupStarted = true;

  setInterval(async () => {
    try {
      const result = await pool.query(
        `DELETE FROM presence
         WHERE last_seen < NOW() - INTERVAL '${STALE_THRESHOLD_S} seconds'
         RETURNING user_id, display_name`,
      );
      for (const row of result.rows) {
        const payload = JSON.stringify({
          type: "leave",
          userId: row.user_id,
          displayName: row.display_name,
        });
        await pool.query("SELECT pg_notify($1, $2)", [CHANNEL, payload]);
      }
    } catch {
      // Silently ignore cleanup errors
    }
  }, 10_000);
}

// ---------------------------------------------------------------------------
// GET — SSE endpoint: LISTEN presence + initial snapshot
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  startCleanup();

  const userId = request.nextUrl.searchParams.get("userId");
  if (!userId) {
    return new Response("Missing userId", { status: 400 });
  }

  const encoder = new TextEncoder();
  let client: Client | null = null;
  let keepAlive: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      client = new Client({ connectionString: DATABASE_URL });
      await client.connect();
      await client.query(`LISTEN ${CHANNEL}`);

      // Send initial snapshot of online users
      try {
        const result = await pool.query(
          `SELECT user_id, display_name, connected_at
           FROM presence
           WHERE last_seen > NOW() - INTERVAL '${STALE_THRESHOLD_S} seconds'`,
        );
        const snapshot = {
          type: "snapshot",
          users: result.rows.map((r) => ({
            userId: r.user_id,
            displayName: r.display_name,
            connectedAt: r.connected_at,
          })),
        };
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(snapshot)}\n\n`),
        );
      } catch {
        // If snapshot fails, continue — user will get updates via notify
      }

      // Stream presence notifications
      client.on("notification", (msg) => {
        if (!msg.payload) return;
        try {
          const data = JSON.parse(msg.payload);
          // Never echo back to sender
          if (data.userId === userId) return;
          controller.enqueue(encoder.encode(`data: ${msg.payload}\n\n`));
        } catch {
          // Malformed JSON — ignore
        }
      });

      // Keep-alive every 15 s
      keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: keepalive\n\n`));
        } catch {
          if (keepAlive) clearInterval(keepAlive);
        }
      }, 15_000);
    },

    cancel() {
      if (keepAlive) clearInterval(keepAlive);
      if (client) {
        client.end().catch(() => {});
        client = null;
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

// ---------------------------------------------------------------------------
// POST — join / heartbeat / leave
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, userId, displayName } = body;

    if (!userId || !action) {
      return Response.json(
        { error: "Missing userId or action" },
        { status: 400 },
      );
    }

    if (action === "join") {
      await pool.query(
        `INSERT INTO presence (user_id, display_name, last_seen, connected_at)
         VALUES ($1, $2, NOW(), NOW())
         ON CONFLICT (user_id)
         DO UPDATE SET last_seen = NOW(), display_name = $2`,
        [userId, displayName || userId],
      );
      const payload = JSON.stringify({
        type: "join",
        userId,
        displayName: displayName || userId,
      });
      await pool.query("SELECT pg_notify($1, $2)", [CHANNEL, payload]);
      return Response.json({ ok: true });
    }

    if (action === "heartbeat") {
      // UPSERT so duplicate tabs survive one tab closing
      await pool.query(
        `INSERT INTO presence (user_id, display_name, last_seen, connected_at)
         VALUES ($1, $2, NOW(), NOW())
         ON CONFLICT (user_id)
         DO UPDATE SET last_seen = NOW()`,
        [userId, displayName || userId],
      );
      return Response.json({ ok: true });
    }

    if (action === "leave") {
      const result = await pool.query(
        `DELETE FROM presence WHERE user_id = $1 RETURNING display_name`,
        [userId],
      );
      if (result.rows.length > 0) {
        const payload = JSON.stringify({
          type: "leave",
          userId,
          displayName: result.rows[0].display_name,
        });
        await pool.query("SELECT pg_notify($1, $2)", [CHANNEL, payload]);
      }
      return Response.json({ ok: true });
    }

    return Response.json({ error: "Invalid action" }, { status: 400 });
  } catch {
    return Response.json(
      { error: "Presence update failed" },
      { status: 500 },
    );
  }
}
