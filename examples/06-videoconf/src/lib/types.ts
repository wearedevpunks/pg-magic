export type CallState = "idle" | "calling" | "ringing" | "active";

export type SignalMsg =
  | { type: "offer"; callId: string; fromId: string }
  | {
      type: "accept";
      callId: string;
      fromId: string;
      toId: string;
      sessionId: string;
    }
  | { type: "hangup"; callId: string; fromId: string };

export const VIDEO_WIDTH = 640;
export const VIDEO_HEIGHT = 360;
export const VIDEO_FPS = 15;
export const JPEG_QUALITY = 0.65;
export const AUDIO_SAMPLE_RATE = 16_000;
