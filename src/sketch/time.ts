import {createContext, useContext} from 'react';
import {Easing, useCurrentFrame, useVideoConfig} from 'remotion';

/** Default ease for pen strokes: quick start, gentle landing. */
export const penEase = Easing.bezier(0.42, 0, 0.3, 1);
export const linear = (x: number) => x;

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * A time warp: ascending [actualSeconds, sceneSeconds] pairs. Lets a scene's
 * drawing follow a real voice recording (stretching or squeezing between
 * anchors) without touching the scene's code.
 */
export type Warp = [number, number][];

/** Map real (playback) time to scene time through a warp. Linear between points, slope 1 outside. */
export const warpTime = (w: Warp, t: number): number => {
  if (w.length === 0) return t;
  if (t <= w[0][0]) return w[0][1] + (t - w[0][0]);
  for (let i = 1; i < w.length; i++) {
    const [a0, v0] = w[i - 1];
    const [a1, v1] = w[i];
    if (t <= a1) return a1 === a0 ? v1 : v0 + ((t - a0) / (a1 - a0)) * (v1 - v0);
  }
  const [aL, vL] = w[w.length - 1];
  return vL + (t - aL);
};
/** Inverse of warpTime: scene time -> real time. */
export const unwarpTime = (w: Warp, v: number): number => warpTime(w.map(([a, b]) => [b, a]), v);

const ClockContext = createContext<Warp | null>(null);
/** Provider used by <Lesson> to retime a scene. */
export const SceneClock = ClockContext.Provider;

/** Current time in seconds, relative to the enclosing <Sequence> (and warped to fit a voiceover, if any). */
export const useTime = (): number => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const warp = useContext(ClockContext);
  const t = frame / fps;
  return warp ? warpTime(warp, t) : t;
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

/** A narration line, timed in scene seconds. */
export type Cue = {at: number; text: string; dur: number};

/**
 * Rough speaking time for a line of narration: ~150 words per minute, plus
 * short pauses at commas and longer ones at full stops.
 */
export const speakTime = (text: string, wordsPerSec = 2.5): number => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const stops = (text.match(/[.?!](\s|$)/g) ?? []).length;
  const commas = (text.match(/[,:;\u2014](\s|$)/g) ?? []).length;
  return words / wordsPerSec + stops * 0.3 + commas * 0.15;
};

/**
 * A tiny cursor for scripting scenes. Each call reserves time and returns the
 * start, so a scene's beats (and its total length) come from its content:
 *
 *   const T = timeline();
 *   T.say('Here is the model.');              // narration cue; drawing follows the voice
 *   const tBox = T.then(1.2);                  // draws while the line is spoken
 *   T.sync();                                  // wait for the line to finish
 *   export const dur = T.end(2);               // + 2s hold + exit pan
 *
 * Narration cues are collected with `T.cues()` and become the voiceover script.
 */
export const timeline = (start = 0.4) => {
  let cursor = start;
  let speechEnd = 0;
  const cues: Cue[] = [];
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
    /**
     * Add a narration line starting now (or as soon as the previous line ends).
     * Doesn't block the drawing; call sync() to wait for the line to finish.
     */
    say(text: string, wordsPerSec?: number) {
      const at = Math.max(cursor, cues.length ? speechEnd + 0.25 : cursor);
      const dur = speakTime(text, wordsPerSec);
      cues.push({at, text, dur});
      speechEnd = at + dur;
      cursor = at;
      return at;
    },
    /** Wait until both the drawing and the current narration line have finished. */
    sync(gap = 0.15) {
      cursor = Math.max(cursor, speechEnd + gap);
      return cursor;
    },
    /** Pause before the next beat. */
    wait(s: number) {
      cursor += s;
      return cursor;
    },
    now: () => cursor,
    cues: () => cues.slice(),
    /** Scene length: content (drawing or speech, whichever is longer) + hold time + exit transition. */
    end(hold = 2.5, exit = 0.9) {
      return Math.ceil((Math.max(cursor, speechEnd) + hold + exit) * 10) / 10;
    },
  };
};
