import { useRef, useCallback } from "react";
import { base64ToArrayBuffer } from "@/lib/encoding";
import { AUDIO_SAMPLE_RATE } from "@/lib/types";

/**
 * Connects to the frame-delivery SSE (/api/call) and renders incoming
 * video frames on an <img> element + plays audio via Web Audio API.
 *
 * Returns a ref to attach to the remote <img> element.
 */
export function usePlayback(userId: string) {
  const remoteImgRef = useRef<HTMLImageElement>(null);
  const frameEsRef = useRef<EventSource | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef(0);
  const prevBlobUrlRef = useRef<string | null>(null);

  const start = useCallback(
    (sessionId: string) => {
      const es = new EventSource(
        `/api/call?userId=${encodeURIComponent(userId)}&sessionId=${encodeURIComponent(sessionId)}`,
      );
      frameEsRef.current = es;

      const getPlaybackCtx = () => {
        if (!playbackCtxRef.current) {
          playbackCtxRef.current = new AudioContext({
            sampleRate: AUDIO_SAMPLE_RATE,
          });
          nextPlayTimeRef.current = playbackCtxRef.current.currentTime;
        }
        return playbackCtxRef.current;
      };

      es.onmessage = (event) => {
        try {
          const frame = JSON.parse(event.data);

          if (frame.kind === "video") {
            const bytes = base64ToArrayBuffer(frame.data);
            const blob = new Blob([bytes], { type: "image/jpeg" });
            const url = URL.createObjectURL(blob);

            if (remoteImgRef.current) remoteImgRef.current.src = url;
            if (prevBlobUrlRef.current)
              URL.revokeObjectURL(prevBlobUrlRef.current);
            prevBlobUrlRef.current = url;
          }

          if (frame.kind === "audio") {
            const pCtx = getPlaybackCtx();
            const bytes = base64ToArrayBuffer(frame.data);
            const float32 = new Float32Array(bytes);
            const audioBuf = pCtx.createBuffer(
              1,
              float32.length,
              frame.sampleRate,
            );
            audioBuf.getChannelData(0).set(float32);

            const src = pCtx.createBufferSource();
            src.buffer = audioBuf;
            src.connect(pCtx.destination);

            const now = pCtx.currentTime;
            if (nextPlayTimeRef.current < now) nextPlayTimeRef.current = now;
            src.start(nextPlayTimeRef.current);
            nextPlayTimeRef.current += float32.length / frame.sampleRate;
          }
        } catch {
          // Ignore malformed events
        }
      };
    },
    [userId],
  );

  const stop = useCallback(() => {
    if (frameEsRef.current) {
      frameEsRef.current.close();
      frameEsRef.current = null;
    }
    if (playbackCtxRef.current) {
      playbackCtxRef.current.close().catch(() => {});
      playbackCtxRef.current = null;
    }
    nextPlayTimeRef.current = 0;
    if (prevBlobUrlRef.current) {
      URL.revokeObjectURL(prevBlobUrlRef.current);
      prevBlobUrlRef.current = null;
    }
    if (remoteImgRef.current) remoteImgRef.current.src = "";
  }, []);

  return { remoteImgRef, start, stop };
}
