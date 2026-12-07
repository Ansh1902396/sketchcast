import {Easing, useCurrentFrame, useVideoConfig} from 'remotion';

/** Default ease for pen strokes: quick start, gentle landing. */
export const penEase = Easing.bezier(0.42, 0, 0.3, 1);
export const linear = (x: number) => x;

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Current time in seconds, relative to the enclosing <Sequence>. */
export const useTime = (): number => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return frame / fps;
};

/** 0..1 progress of an animation that starts at `at` seconds and lasts `dur` seconds. */
export const progressAt = (t: number, at: number, dur: number, ease: (x: number) => number = penEase): number => {
  if (dur <= 0) return t >= at ? 1 : 0;
  return ease(clamp01((t - at) / dur));
};

export const useProgress = (at: number, dur: number, ease?: (x: number) => number): number =>
  progressAt(useTime(), at, dur, ease);

/** Seconds -> frames. */
export const sec = (s: number, fps = 30) => Math.round(s * fps);

/** Deterministic PRNG (mulberry32), so every render of a frame is identical. */
export const seeded = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Stable numeric hash of a string, handy for deriving seeds from labels. */
export const hashSeed = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 100000;
};

/**
 * A tiny cursor for scripting scenes. Each call reserves time and returns the
 * start, so a scene's beats (and its total length) are derived from content:
 *
 *   const T = timeline();
 *   const tTitle = T.write('Hello canvas');   // starts at 0.4s
 *   const tBox = T.then(0.8);                 // after the title is written
 *   export const dur = T.end(3);              // + 3s to read
 */
export const timeline = (start = 0.4) => {
  let cursor = start;
  return {
    /** Reserve `dur` seconds (plus a small gap) and return when it starts. */
    then(dur: number, gap = 0.15) {
      const s = cursor;
      cursor += dur + gap;
      return s;
    },
    /** Reserve the time needed to write `text` at `speed` chars/sec. */
    write(text: string, speed = 22, gap = 0.2) {
      const s = cursor;
      let n = 0;
      for (const ch of text.replace(/\*\*/g, '')) n += ch === ' ' || ch === '\n' ? 0.25 : 1;
      cursor += n / speed + gap;
      return s;
    },
    /** Pause before the next beat. */
    wait(s: number) {
      cursor += s;
      return cursor;
    },
    now: () => cursor,
    /** Scene length: content + hold time + exit transition. */
    end(hold = 2.5, exit = 0.9) {
      return Math.ceil((cursor + hold + exit) * 10) / 10;
    },
  };
};
