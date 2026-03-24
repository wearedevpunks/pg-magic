import { useEffect, useRef, useCallback } from "react";
import type { SignalMsg } from "@/lib/types";

/**
 * Manages the signaling SSE connection (LISTEN/NOTIFY) and exposes
 * helpers to send signals and a hangup beacon on page unload.
 */
export function useSignaling(
  userId: string,
  onMessage: (msg: SignalMsg) => void,
) {
  // Keep callback ref fresh so the SSE effect never re-creates
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  // --- SSE connection (skip until userId is set) ---
  useEffect(() => {
    if (!userId) return;

    const es = new EventSource(
      `/api/signal?userId=${encodeURIComponent(userId)}`,
    );

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as SignalMsg;
        onMessageRef.current(data);
      } catch {
        // Ignore malformed events
      }
    };

    return () => es.close();
  }, [userId]);

  // --- Send a signaling message via POST → NOTIFY ---
  const sendSignal = useCallback(async (msg: SignalMsg) => {
    await fetch("/api/signal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(msg),
    });
  }, []);

  // --- Fire-and-forget hangup on page unload ---
  const sendHangupBeacon = useCallback(
    (callId: string) => {
      navigator.sendBeacon(
        "/api/signal",
        new Blob(
          [JSON.stringify({ type: "hangup", callId, fromId: userId })],
          { type: "application/json" },
        ),
      );
    },
    [userId],
  );

  return { sendSignal, sendHangupBeacon };
}
