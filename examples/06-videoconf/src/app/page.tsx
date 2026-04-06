"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import type { CallState, SignalMsg } from "@/lib/types";
import { VIDEO_WIDTH, VIDEO_HEIGHT } from "@/lib/types";
import { useSignaling } from "@/hooks/use-signaling";
import { useCapture } from "@/hooks/use-capture";
import { usePlayback } from "@/hooks/use-playback";
import { usePresence } from "@/hooks/use-presence";
import { useRingtone } from "@/hooks/use-ringtone";

export default function Home() {
  const [started, setStarted] = useState(false);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    setUserId(crypto.randomUUID().slice(0, 8));
  }, []);

  const [callState, setCallState] = useState<CallState>("idle");
  const [incomingOffer, setIncomingOffer] = useState<SignalMsg | null>(null);
  const [statusText, setStatusText] = useState("");

  const callStateRef = useRef<CallState>("idle");
  const callIdRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const capture = useCapture();
  const playback = usePlayback(userId);
  const { onlineUsers } = usePresence(userId);
  useRingtone(callState === "ringing");

  // Keep callStateRef in sync
  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  // ---------------------------------------------------------------------------
  // Stop everything (local media + capture + playback)
  // ---------------------------------------------------------------------------
  const stopAll = useCallback(() => {
    capture.stop();
    playback.stop();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
  }, [capture, playback]);

  // ---------------------------------------------------------------------------
  // Signaling handler — wired into useSignaling via callback ref
  // ---------------------------------------------------------------------------
  const handleSignal = useCallback(
    (data: SignalMsg) => {
      if (data.type === "offer") {
        if (callStateRef.current === "idle") {
          setIncomingOffer(data);
          setCallState("ringing");
        }
      }

      if (data.type === "accept") {
        if (
          callStateRef.current === "calling" &&
          data.callId === callIdRef.current &&
          !sessionIdRef.current
        ) {
          sessionIdRef.current = data.sessionId;
          capture.start({
            stream: localStreamRef.current!,
            videoEl: localVideoRef.current!,
            sessionId: data.sessionId,
            fromId: userId,
            toId: data.fromId,
          });
          playback.start(data.sessionId);
          setCallState("active");
          setStatusText("In call with " + data.fromId);
        }
      }

      if (data.type === "hangup") {
        if (data.callId === callIdRef.current) {
          stopAll();
          callIdRef.current = null;
          sessionIdRef.current = null;
          setCallState("idle");
          setStatusText("Call ended");
        }
      }
    },
    [userId, capture, playback, stopAll],
  );

  const { sendSignal, sendHangupBeacon } = useSignaling(userId, handleSignal);

  // ---------------------------------------------------------------------------
  // Call actions
  // ---------------------------------------------------------------------------
  const startCall = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const callId = crypto.randomUUID();
      callIdRef.current = callId;

      setCallState("calling");
      setStatusText("Calling... waiting for someone to answer");

      await sendSignal({ type: "offer", callId, fromId: userId });
    } catch (err) {
      console.error("Failed to start call:", err);
      setStatusText("Failed to access camera/mic");
    }
  }, [userId, sendSignal]);

  const acceptCall = useCallback(
    async (offer: SignalMsg) => {
      if (offer.type !== "offer") return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
          audio: true,
        });
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const sessionId = crypto.randomUUID();
        sessionIdRef.current = sessionId;
        callIdRef.current = offer.callId;

        await sendSignal({
          type: "accept",
          callId: offer.callId,
          fromId: userId,
          toId: offer.fromId,
          sessionId,
        });

        capture.start({
          stream,
          videoEl: localVideoRef.current!,
          sessionId,
          fromId: userId,
          toId: offer.fromId,
        });
        playback.start(sessionId);

        setCallState("active");
        setIncomingOffer(null);
        setStatusText("In call with " + offer.fromId);
      } catch (err) {
        console.error("Failed to accept call:", err);
        setStatusText("Failed to access camera/mic");
      }
    },
    [userId, sendSignal, capture, playback],
  );

  const endCall = useCallback(() => {
    if (callIdRef.current) {
      sendSignal({ type: "hangup", callId: callIdRef.current, fromId: userId });
    }
    stopAll();
    callIdRef.current = null;
    sessionIdRef.current = null;
    setCallState("idle");
    setIncomingOffer(null);
    setStatusText("");
  }, [userId, sendSignal, stopAll]);

  const declineCall = useCallback(() => {
    setIncomingOffer(null);
    setCallState("idle");
    setStatusText("");
  }, []);

  // --- beforeunload ---
  useEffect(() => {
    const handleUnload = () => {
      if (callIdRef.current) sendHangupBeacon(callIdRef.current);
    };
    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [sendHangupBeacon]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  if (!started) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-white gap-4">
        <h1 className="text-2xl font-bold">PG Video Call</h1>
        <button
          onClick={() => setStarted(true)}
          className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium text-lg transition-colors"
        >
          Start
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-white p-6 gap-6">
      <div className="text-sm text-zinc-500 font-mono">
        PG Video Call &mdash; you are{" "}
        <span className="text-emerald-400">{userId}</span>
      </div>

      {/* Online users */}
      <div className="flex items-center gap-2 text-sm text-zinc-400">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span>
          {onlineUsers.length === 0
            ? "No one else online"
            : `${onlineUsers.length} other${onlineUsers.length > 1 ? "s" : ""} online`}
        </span>
        {onlineUsers.length > 0 && (
          <span className="text-zinc-500">
            ({onlineUsers.map((u) => u.displayName).join(", ")})
          </span>
        )}
      </div>

      {/* Video panes */}
      <div className="flex gap-4 flex-wrap justify-center">
        <div className="relative w-72 aspect-square">
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="absolute inset-0 w-full h-full bg-zinc-900 rounded-lg object-cover"
          />
          <span className="absolute bottom-2 left-2 text-xs bg-black/60 px-2 py-0.5 rounded">
            You
          </span>
        </div>
        <div className="relative w-72 aspect-square">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={playback.remoteImgRef}
            alt=""
            src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            className="absolute inset-0 w-full h-full bg-zinc-900 rounded-lg object-cover"
          />
          <span className="absolute bottom-2 left-2 text-xs bg-black/60 px-2 py-0.5 rounded">
            Remote
          </span>
        </div>
      </div>

      {statusText && <p className="text-sm text-zinc-400">{statusText}</p>}

      <div className="flex gap-3">
        {callState === "idle" && (
          <button
            onClick={startCall}
            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium transition-colors"
          >
            Start Call
          </button>
        )}
        {callState === "calling" && (
          <button
            onClick={endCall}
            className="px-6 py-2 bg-zinc-700 hover:bg-zinc-600 rounded-lg font-medium transition-colors"
          >
            Cancel
          </button>
        )}
        {callState === "active" && (
          <button
            onClick={endCall}
            className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg font-medium transition-colors"
          >
            End Call
          </button>
        )}
      </div>

      {callState === "ringing" && incomingOffer && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/70 z-50">
          <div className="bg-zinc-800 p-8 rounded-2xl flex flex-col items-center gap-4 shadow-xl">
            <p className="text-lg">
              Incoming call from{" "}
              <span className="text-emerald-400 font-mono">
                {incomingOffer.type === "offer" ? incomingOffer.fromId : "?"}
              </span>
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => acceptCall(incomingOffer)}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-medium transition-colors"
              >
                Accept
              </button>
              <button
                onClick={declineCall}
                className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg font-medium transition-colors"
              >
                Decline
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
