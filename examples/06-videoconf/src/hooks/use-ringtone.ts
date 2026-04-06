import { useRef, useEffect } from "react";

/**
 * Plays /ringtone.mp3 in a loop while `active` is true.
 * Stops and resets when `active` becomes false.
 */
export function useRingtone(active: boolean) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!active) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      return;
    }

    const audio = new Audio("/ringtone.mp3");
    audio.loop = true;
    audioRef.current = audio;
    audio.play().catch((err) => {
      console.error("Ringtone playback failed:", err);
    });

    return () => {
      audio.pause();
      audio.currentTime = 0;
      audioRef.current = null;
    };
  }, [active]);
}
