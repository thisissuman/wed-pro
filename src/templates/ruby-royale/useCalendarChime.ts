import { useCallback, useEffect, useRef } from "react";

// One soft glass bell. The upper partials decay faster than the body of the sound.
function ring(context: AudioContext, volume: number) {
  const now = context.currentTime;
  for (const [frequency, level, decay] of [
    [880, 0.085, 1.65], [1773, 0.032, 1.1], [2674, 0.014, 0.72], [3820, 0.006, 0.38],
  ]) {
    const tone = context.createOscillator();
    const envelope = context.createGain();
    tone.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(level * volume, now + 0.016);
    envelope.gain.exponentialRampToValueAtTime(0.00001, now + decay);
    tone.connect(envelope).connect(context.destination);
    tone.start(now);
    tone.stop(now + decay);
  }
}

export function useCalendarChime() {
  const source = useRef<{ context: AudioContext; music: HTMLAudioElement } | null>(null);
  const stop = useCallback(function stopChime() {
    const current = source.current;
    if (!current) return;
    source.current = null;
    current.music.removeEventListener("pause", stopChime);
    void current.context.close().catch(() => {});
  }, []);
  useEffect(() => stop, [stop]);

  const prepare = useCallback((music: HTMLAudioElement) => {
    if (!window.AudioContext || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      stop();
      const context = new AudioContext();
      source.current = { context, music };
      music.addEventListener("pause", stop, { once: true });
      void context.resume().catch(() => {});
    } catch {
      // Web Audio can be unavailable even when ordinary media playback works.
    }
  }, [stop]);

  function play() {
    if (!source.current || document.hidden) return;
    const { music, context } = source.current;
    if (context.state !== "running" || !music.isConnected || music.paused || music.ended ||
        music.muted || !music.volume || music.error) return;
    ring(context, music.volume);
  }

  return { prepare, play };
}
