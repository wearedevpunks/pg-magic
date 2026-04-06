import { useRef, useCallback } from "react";
import { arrayBufferToBase64 } from "@/lib/encoding";
import {
  VIDEO_WIDTH,
  VIDEO_HEIGHT,
  VIDEO_FPS,
  JPEG_QUALITY,
  AUDIO_SAMPLE_RATE,
} from "@/lib/types";

async function sendFrame(body: Record<string, unknown>) {
  await fetch("/api/call", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export interface CaptureParams {
  stream: MediaStream;
  videoEl: HTMLVideoElement;
  sessionId: string;
  fromId: string;
  toId: string;
}

/**
 * Captures video frames (canvas → JPEG) and audio (AudioWorklet → PCM),
 * then POSTs each frame to /api/call for insertion into PostgreSQL.
 */
export function useCapture() {
  const videoCaptureRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioWorkletRef = useRef<AudioWorkletNode | null>(null);
  const videoSeqRef = useRef(0);
  const audioSeqRef = useRef(0);

  const start = useCallback((params: CaptureParams) => {
    const { stream, videoEl, sessionId, fromId, toId } = params;

    // --- Video capture via canvas ---
    const canvas = document.createElement("canvas");
    canvas.width = VIDEO_WIDTH;
    canvas.height = VIDEO_HEIGHT;
    const ctx = canvas.getContext("2d")!;

    videoCaptureRef.current = setInterval(() => {
      // Maintain source aspect ratio to avoid stretching
      const vw = videoEl.videoWidth || VIDEO_WIDTH;
      const vh = videoEl.videoHeight || VIDEO_HEIGHT;
      const scale = Math.max(VIDEO_WIDTH / vw, VIDEO_HEIGHT / vh);
      const sw = vw * scale;
      const sh = vh * scale;
      const sx = (VIDEO_WIDTH - sw) / 2;
      const sy = (VIDEO_HEIGHT - sh) / 2;
      ctx.clearRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
      ctx.drawImage(videoEl, sx, sy, sw, sh);
      canvas.toBlob(
        async (blob) => {
          if (!blob) return;
          const buf = await blob.arrayBuffer();
          const seq = videoSeqRef.current++;
          sendFrame({
            kind: "video",
            sessionId,
            fromId,
            toId,
            seq,
            width: VIDEO_WIDTH,
            height: VIDEO_HEIGHT,
            data: arrayBufferToBase64(buf),
          });
        },
        "image/jpeg",
        JPEG_QUALITY,
      );
    }, 1000 / VIDEO_FPS);

    // --- Audio capture via AudioWorklet ---
    (async () => {
      try {
        const audioCtx = new AudioContext({ sampleRate: AUDIO_SAMPLE_RATE });
        audioCtxRef.current = audioCtx;

        await audioCtx.audioWorklet.addModule("/audio-processor.js");

        const source = audioCtx.createMediaStreamSource(stream);
        const worklet = new AudioWorkletNode(audioCtx, "audio-capture");
        audioWorkletRef.current = worklet;

        worklet.port.onmessage = (e: MessageEvent<Float32Array>) => {
          const samples = e.data;
          const uint8 = new Uint8Array(samples.buffer);
          const seq = audioSeqRef.current++;
          sendFrame({
            kind: "audio",
            sessionId,
            fromId,
            toId,
            seq,
            sampleRate: AUDIO_SAMPLE_RATE,
            data: arrayBufferToBase64(uint8.buffer as ArrayBuffer),
          });
        };

        source.connect(worklet);
      } catch (err) {
        console.warn("Audio capture failed:", err);
      }
    })();
  }, []);

  const stop = useCallback(() => {
    if (videoCaptureRef.current) {
      clearInterval(videoCaptureRef.current);
      videoCaptureRef.current = null;
    }
    if (audioWorkletRef.current) {
      audioWorkletRef.current.disconnect();
      audioWorkletRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    videoSeqRef.current = 0;
    audioSeqRef.current = 0;
  }, []);

  return { start, stop };
}
