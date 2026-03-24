import { Client, Pool } from "pg";
import { type NextRequest } from "next/server";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@localhost:5432/pg_magic";

const CHANNEL = "videocall";

const pool = new Pool({ connectionString: DATABASE_URL, max: 5 });

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// GET — SSE endpoint for call signaling via LISTEN/NOTIFY
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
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

      // Initial heartbeat
      controller.enqueue(encoder.encode(`: connected\n\n`));

      client.on("notification", (msg) => {
        if (!msg.payload) return;
        try {
          const data = JSON.parse(msg.payload);
          // Never echo back to sender
          if (data.fromId === userId) return;
          // Targeted messages: only forward to the intended recipient
          if (data.toId && data.toId !== userId) return;
          controller.enqueue(encoder.encode(`data: ${msg.payload}\n\n`));
        } catch {
          // Malformed JSON — ignore
        }
      });

      // Keep-alive every 15 s to prevent proxy/browser timeouts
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
// POST — Send a signaling message via NOTIFY
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const payload = JSON.stringify(body);

    if (Buffer.byteLength(payload, "utf-8") > 7999) {
      return Response.json({ error: "Payload too large" }, { status: 413 });
    }

    await pool.query("SELECT pg_notify($1, $2)", [CHANNEL, payload]);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to send signal" }, { status: 500 });
  }
}
