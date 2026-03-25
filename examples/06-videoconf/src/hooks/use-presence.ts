import { useEffect, useRef, useState } from "react";

export interface OnlineUser {
  userId: string;
  displayName: string;
  connectedAt?: string;
}

type PresenceMsg =
  | { type: "snapshot"; users: OnlineUser[] }
  | { type: "join"; userId: string; displayName: string }
  | { type: "leave"; userId: string; displayName: string };

export function usePresence(userId: string, displayName?: string) {
  const [onlineUsers, setOnlineUsers] = useState<Map<string, OnlineUser>>(
    new Map(),
  );
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // --- SSE connection for presence notifications ---
  useEffect(() => {
    if (!userId) return;

    const es = new EventSource(
      `/api/presence?userId=${encodeURIComponent(userId)}`,
    );

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as PresenceMsg;

        if (data.type === "snapshot") {
          const map = new Map<string, OnlineUser>();
          for (const u of data.users) {
            if (u.userId !== userId) {
              map.set(u.userId, u);
            }
          }
          setOnlineUsers(map);
        }

        if (data.type === "join") {
          setOnlineUsers((prev) => {
            const next = new Map(prev);
            next.set(data.userId, {
              userId: data.userId,
              displayName: data.displayName,
            });
            return next;
          });
        }

        if (data.type === "leave") {
          setOnlineUsers((prev) => {
            const next = new Map(prev);
            next.delete(data.userId);
            return next;
          });
        }
      } catch {
        // Ignore malformed events
      }
    };

    return () => es.close();
  }, [userId]);

  // --- Join on mount, heartbeat interval ---
  useEffect(() => {
    if (!userId) return;

    const name = displayName || userId;

    fetch("/api/presence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "join", userId, displayName: name }),
    });

    heartbeatRef.current = setInterval(() => {
      fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "heartbeat",
          userId,
          displayName: name,
        }),
      });
    }, 10_000);

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, [userId, displayName]);

  // --- Beacon for browser close ---
  useEffect(() => {
    if (!userId) return;

    const handleUnload = () => {
      navigator.sendBeacon(
        "/api/presence",
        new Blob([JSON.stringify({ action: "leave", userId })], {
          type: "application/json",
        }),
      );
    };

    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [userId]);

  return { onlineUsers: Array.from(onlineUsers.values()) };
}
