import { Pool } from "pg";
import { type NextRequest } from "next/server";

const DATABASE_URL =
  process.env.DATABASE_URL ??
  "postgres://postgres:postgres@localhost:5432/pg_magic";

const pool = new Pool({ connectionString: DATABASE_URL, max: 10 });

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// One-time table creation
// ---------------------------------------------------------------------------
let initialized = false;

async function init() {
  if (initialized) return;

  // UNLOGGED tables skip WAL writes — faster inserts, perfect for transient
  // media frames that are deleted after 5 seconds anyway.
  await pool.query(`DROP TABLE IF EXISTS video_frames, audio_frames`);
  await pool.query(`
    CREATE UNLOGGED TABLE video_frames (
      id          BIGSERIAL   PRIMARY KEY,
      session_id  TEXT        NOT NULL,
      from_id     TEXT        NOT NULL,
      to_id       TEXT        NOT NULL,
      seq         INT         NOT NULL,
      width       SMALLINT    NOT NULL,
      height      SMALLINT    NOT NULL,
      jpeg        BYTEA       NOT NULL,
      inserted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE UNLOGGED TABLE audio_frames (
      id          BIGSERIAL   PRIMARY KEY,
      session_id  TEXT        NOT NULL,
      from_id     TEXT        NOT NULL,
      to_id       TEXT        NOT NULL,
      seq         INT         NOT NULL,
      sample_rate INT         NOT NULL,
      samples     BYTEA       NOT NULL,
      inserted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(
    `CREATE INDEX IF NOT EXISTS idx_vf_lookup ON video_frames (to_id, session_id, seq)`,
  );
  await pool.query(
    `CREATE INDEX IF NOT EXISTS idx_af_lookup ON audio_frames (to_id, session_id, seq)`,
  );
  initialized = true;
}

// ---------------------------------------------------------------------------
// Background cleanup — delete frames older than 5 s (runs every 2 s)
// ---------------------------------------------------------------------------
let cleanupStarted = false;

function startCleanup() {
  if (cleanupStarted) return;
  cleanupStarted = true;
  setInterval(async () => {
    try {
      await pool.query(
        `DELETE FROM video_frames WHERE inserted_at < NOW() - INTERVAL '5 seconds'`,
      );
      await pool.query(
        `DELETE FROM audio_frames WHERE inserted_at < NOW() - INTERVAL '5 seconds'`,
      );
    } catch {
      // Silently ignore cleanup errors
    }
  }, 2_000);
}

// ---------------------------------------------------------------------------
// GET — SSE that tails video_frames + audio_frames tables
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  await init();
  startCleanup();

  const userId = request.nextUrl.searchParams.get("userId");
  const sessionId = request.nextUrl.searchParams.get("sessionId");
  if (!userId || !sessionId) {
    return new Response("Missing userId or sessionId", { status: 400 });
  }

  const encoder = new TextEncoder();
  let polling: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let lastVideoSeq = -1;
      let lastAudioSeq = -1;

      controller.enqueue(encoder.encode(`: stream-connected\n\n`));

      polling = setInterval(async () => {
        try {
          // Poll video frames
          const vRes = await pool.query(
            `SELECT seq, width, height, encode(jpeg, 'base64') as data
             FROM video_frames
             WHERE to_id = $1 AND session_id = $2 AND seq > $3
             ORDER BY seq`,
            [userId, sessionId, lastVideoSeq],
          );
          for (const row of vRes.rows) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  kind: "video",
                  seq: row.seq,
                  width: row.width,
                  height: row.height,
                  data: row.data,
                })}\n\n`,
              ),
            );
            lastVideoSeq = row.seq;
          }

          // Poll audio frames
          const aRes = await pool.query(
            `SELECT seq, sample_rate, encode(samples, 'base64') as data
             FROM audio_frames
             WHERE to_id = $1 AND session_id = $2 AND seq > $3
             ORDER BY seq`,
            [userId, sessionId, lastAudioSeq],
          );
          for (const row of aRes.rows) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  kind: "audio",
                  seq: row.seq,
                  sampleRate: row.sample_rate,
                  data: row.data,
                })}\n\n`,
              ),
            );
            lastAudioSeq = row.seq;
          }
        } catch {
          // Query failed — skip this tick
        }
      }, 50);
    },

    cancel() {
      if (polling) clearInterval(polling);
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
// POST — Insert a video or audio frame
// ---------------------------------------------------------------------------
export async function POST(request: Request) {
  await init();

  try {
    const body = await request.json();
    const { kind, sessionId, fromId, toId, seq } = body;

    if (kind === "video") {
      const { width, height, data } = body;
      const jpeg = Buffer.from(data, "base64");
      await pool.query(
        `INSERT INTO video_frames (session_id, from_id, to_id, seq, width, height, jpeg)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [sessionId, fromId, toId, seq, width, height, jpeg],
      );
    } else if (kind === "audio") {
      const { sampleRate, data } = body;
      const samples = Buffer.from(data, "base64");
      await pool.query(
        `INSERT INTO audio_frames (session_id, from_id, to_id, seq, sample_rate, samples)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sessionId, fromId, toId, seq, sampleRate, samples],
      );
    } else {
      return Response.json({ error: "Invalid kind" }, { status: 400 });
    }

    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "Failed to insert frame" }, { status: 500 });
  }
}
