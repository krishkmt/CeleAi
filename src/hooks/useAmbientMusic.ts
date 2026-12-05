import { useCallback, useEffect, useRef } from "react";

const AMBIENT_MUSIC_URL = "/assets/aistudio/celeai-ambient__1__572f22c2.mp3";

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export function useAmbientMusic(enabled: boolean, volume: number) {
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const fadeIntervalRef = useRef<number | null>(null);
  const readyRef = useRef(false);
  const initializingRef = useRef(false);
  const enabledRef = useRef(enabled);
  const volumeRef = useRef(volume);

  enabledRef.current = enabled;
  volumeRef.current = volume;

  const fadeTo = useCallback((targetVol: number) => {
    const clamped = Math.min(1, Math.max(0, targetVol));

    if (gainRef.current && ctxRef.current) {
      try {
        gainRef.current.gain.setTargetAtTime(clamped, ctxRef.current.currentTime, 0.6);
      } catch {
        // Ignore AudioParam scheduling edge cases
      }
      return;
    }

    const el = audioElRef.current;
    if (!el) return;

    if (fadeIntervalRef.current) {
      window.clearInterval(fadeIntervalRef.current);
      fadeIntervalRef.current = null;
    }

    if (clamped > 0 && el.paused) {
      el.play().catch(() => {
        // Autoplay may still require user interaction
      });
    }

    fadeIntervalRef.current = window.setInterval(() => {
      const diff = clamped - el.volume;
      if (Math.abs(diff) < 0.02) {
        el.volume = clamped;
        if (fadeIntervalRef.current) {
          window.clearInterval(fadeIntervalRef.current);
          fadeIntervalRef.current = null;
        }
        if (clamped === 0) {
          el.pause();
        }
      } else {
        el.volume = Math.min(1, Math.max(0, el.volume + diff * 0.15));
      }
    }, 50);
  }, []);

  const initAudio = useCallback(async () => {
    if (readyRef.current || initializingRef.current || typeof window === "undefined") return;
    initializingRef.current = true;

    try {
      const AudioCtx = window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
      if (AudioCtx) {
        try {
          const ctx = new AudioCtx();
          const gain = ctx.createGain();
          gain.gain.value = 0;
          gain.connect(ctx.destination);

          const res = await fetch(AMBIENT_MUSIC_URL);
          if (!res.ok) throw new Error("Failed to fetch ambient track");
          const arrBuf = await res.arrayBuffer();
          const audioBuf = await ctx.decodeAudioData(arrBuf);

          const src = ctx.createBufferSource();
          src.buffer = audioBuf;
          src.loop = true;
          src.connect(gain);
          src.start(0);

          ctxRef.current = ctx;
          gainRef.current = gain;
          readyRef.current = true;
          initializingRef.current = false;
          return;
        } catch {
          // Fall back to HTMLAudioElement below
          ctxRef.current = null;
          gainRef.current = null;
        }
      }

      const el = new Audio(AMBIENT_MUSIC_URL);
      el.loop = true;
      el.volume = 0;
      audioElRef.current = el;
      readyRef.current = true;
      if (enabledRef.current) {
        await el.play().catch(() => {
          // Wait for gesture
        });
      }
    } catch {
      readyRef.current = false;
    } finally {
      initializingRef.current = false;
    }
  }, []);

  const syncPlayback = useCallback(async () => {
    if (enabledRef.current) {
      await initAudio();
      if (ctxRef.current && ctxRef.current.state === "suspended") {
        await ctxRef.current.resume().catch(() => {});
      }
    }
    if (readyRef.current) {
      fadeTo(enabledRef.current ? volumeRef.current : 0);
    }
  }, [fadeTo, initAudio]);

  // Start on first user interaction when Music is enabled
  useEffect(() => {
    const onFirstGesture = () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      void syncPlayback();
    };

    window.addEventListener("pointerdown", onFirstGesture, { passive: true });
    window.addEventListener("keydown", onFirstGesture);

    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
  }, [syncPlayback]);

  // Sync whenever enabled or volume changes
  useEffect(() => {
    if (enabled) {
      void syncPlayback();
    } else if (readyRef.current) {
      fadeTo(0);
    }
  }, [enabled, volume, fadeTo, syncPlayback]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (fadeIntervalRef.current) {
        window.clearInterval(fadeIntervalRef.current);
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
        ctxRef.current = null;
      }
    };
  }, []);
}
