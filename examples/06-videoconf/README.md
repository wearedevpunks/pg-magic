# PostgreSQL Video Conferencing

A video call demo where **all media flows through PostgreSQL** — no WebRTC, no peer-to-peer. PostgreSQL acts as both the signaling server (`LISTEN`/`NOTIFY`) and the media relay (`INSERT`/`SELECT` on frame tables).

## How It Works

```
Sender Browser              Next.js API Routes              PostgreSQL
  |                              |                              |
  |- canvas->JPEG (15fps) -POST /api/call-->INSERT------------>| video_frames
  |- AudioWorklet->PCM ----POST /api/call-->INSERT------------>| audio_frames
  |                              |                              |
  |                              |  <---SELECT (poll 50ms)-----|
  |  <---- SSE /api/call -------|                              |
  |   (base64 JPEG + PCM)       |                              |
  |                              |                              |
  |  Signaling:                  |                              |
  |- POST /api/signal --NOTIFY-->|----------------------------->| pg_notify
  |  <---- SSE /api/signal ------|<--LISTEN---------------------|
  |                              |                              |
  |           cleanup worker: DELETE WHERE inserted_at < 5s     |
```

## Key Concepts

### Media Through the Database

Video frames (JPEG) and audio chunks (PCM) are stored in PostgreSQL `UNLOGGED` tables. UNLOGGED skips WAL writes for faster inserts — perfect for transient data deleted after 5 seconds.

- **Video**: `<canvas>` captures the webcam at 640x360, encodes JPEG at 15fps, base64-encodes, POSTs to `/api/call` which INSERTs into `video_frames`
- **Audio**: `AudioWorklet` captures mic at 16kHz, batches 100ms PCM chunks, base64-encodes, POSTs to `/api/call` which INSERTs into `audio_frames`
- **Playback**: An SSE connection polls both tables every 50ms, streams frames to the receiver who renders JPEG on `<img>` and schedules PCM on `AudioBufferSourceNode`

### Signaling via LISTEN/NOTIFY

PostgreSQL's pub/sub mechanism handles call signaling:

- **Offer** — broadcast to all connected users ("someone wants to call")
- **Accept** — targeted to the caller, carries a `sessionId` for frame exchange
- **Hangup** — broadcast to end the call

Each browser opens an SSE connection to `/api/signal` backed by a dedicated `pg.Client` running `LISTEN videocall`. Signals are sent via `pg_notify()`.

### First-to-Accept Pattern

When someone starts a call, all connected users see it. The first user to accept generates a `sessionId` and sends it back. The caller locks onto that session — late acceptors are ignored.

### Self-Contained Tables

Tables are created on first API request (no migrations needed):

```sql
CREATE UNLOGGED TABLE video_frames (
  id BIGSERIAL PRIMARY KEY, session_id TEXT, from_id TEXT, to_id TEXT,
  seq INT, width SMALLINT, height SMALLINT, jpeg BYTEA,
  inserted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNLOGGED TABLE audio_frames (
  id BIGSERIAL PRIMARY KEY, session_id TEXT, from_id TEXT, to_id TEXT,
  seq INT, sample_rate INT, samples BYTEA,
  inserted_at TIMESTAMPTZ DEFAULT NOW()
);
```

A background interval deletes frames older than 5 seconds every 2s.

## Project Structure

```
src/
  app/
    api/
      signal/route.ts   -- Signaling SSE + NOTIFY (LISTEN/NOTIFY)
      call/route.ts      -- Frame INSERT/SELECT + SSE + cleanup
    page.tsx             -- Call UI orchestration
  hooks/
    use-signaling.ts     -- SSE connection + sendSignal + hangup beacon
    use-capture.ts       -- Canvas video capture + AudioWorklet
    use-playback.ts      -- Frame SSE receiver + video/audio rendering
  lib/
    types.ts             -- Shared types and constants
    encoding.ts          -- Base64 <-> ArrayBuffer helpers
public/
  audio-processor.js     -- AudioWorklet processor (must be JS, served as-is)
```

## Running

```bash
# Start PostgreSQL
docker compose up -d

# Install and run
cd examples/06-videoconf
pnpm install
pnpm dev
```

Open two browser tabs at `http://localhost:3000`. Start a call in one tab, accept in the other.
