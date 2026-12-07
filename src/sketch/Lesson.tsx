import React from 'react';
import {AbsoluteFill, Audio, Easing, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Canvas, CanvasProps} from './Canvas';
import {fonts} from './fonts';
import {HandText} from './HandText';
import {clamp01, Cue, SceneClock, unwarpTime, Warp} from './time';

export type SceneDef = {
  /** Unique id, used for the Sequence name and for voice file names. */
  id: string;
  /** Total scene length in seconds, including the exit pan. */
  dur: number;
  /** Scene content. Inside it, time 0 is the scene's first frame. */
  Component: React.FC;
  /** Voiceover lines, in scene seconds (from timeline().cues()). */
  narration?: Cue[];
  /** Pan the canvas away at the end of the scene (default true). */
  exit?: boolean;
  /** Length of the exit pan in seconds. */
  exitDur?: number;
};

export type LessonDef = {
  id: string;
  /** Small tag in the top-left corner, e.g. "Agent Harness Anatomy · Ep 2". */
  tag?: string;
  scenes: SceneDef[];
  canvas?: Omit<CanvasProps, 'children' | 'panX'>;
};

/** A recorded voice clip for one scene. */
export type SceneVoice = {
  /** Path inside public/, e.g. "voice/Ep1-WhatIsAHarness/02-model-alone.wav". */
  src: string;
  /** Clip length in seconds. */
  dur: number;
  /**
   * Optional [sceneSeconds, clipSeconds] pairs, e.g. when each narration cue
   * was actually spoken (from a forced alignment). Without them the scene is
   * stretched evenly to fit the clip.
   */
  anchors?: [number, number][];
};

/** Voiceover for a lesson: either one clip per scene, or one continuous take. */
export type LessonVoice = {
  scenes?: Record<string, SceneVoice>;
  full?: {src: string};
};

/** Silence before a scene's voice clip starts. */
export const VOICE_LEAD = 0.3;
const VOICE_TAIL = 0.7;

export type SceneTiming = {
  scene: SceneDef;
  /** First frame of the scene in the lesson. */
  start: number;
  frames: number;
  exitDur: number;
  /** Real time -> scene time, when retimed to a voice clip. */
  warp: Warp | null;
  voice?: SceneVoice;
  /** Narration cues in real (playback) seconds, relative to the scene start. */
  cues: Cue[];
};

/**
 * Where every scene sits once voice clips are taken into account. Used by the
 * player, the composition registry and the cue-sheet exporter, so all three agree.
 */
export const lessonTiming = (lesson: LessonDef, voice: LessonVoice | undefined = undefined, fps = 30): SceneTiming[] => {
  let start = 0;
  return lesson.scenes.map((scene) => {
    const exitDur = scene.exit === false ? 0 : scene.exitDur ?? 0.9;
    const base = scene.dur - exitDur;
    const v = voice?.full ? undefined : voice?.scenes?.[scene.id];
    let warp: Warp | null = null;
    let real = base;
    if (v) {
      const anchors = (v.anchors ?? [])
        .map(([sv, clip]) => [clip + VOICE_LEAD, sv] as [number, number])
        .filter(([a, s]) => a > 0 && s > 0 && s < base)
        .sort((x, y) => x[0] - y[0]);
      if (anchors.length) {
        const [lastA, lastV] = anchors[anchors.length - 1];
        real = Math.max(VOICE_LEAD + v.dur + VOICE_TAIL, lastA + (base - lastV));
        warp = [[0, 0], ...anchors, [real, base]];
      } else {
        real = Math.max(base * 0.8, VOICE_LEAD + v.dur + VOICE_TAIL);
        warp = [
          [0, 0],
          [real, base],
        ];
      }
    }
    const frames = Math.round((real + exitDur) * fps);
    const cues = (scene.narration ?? []).map((c) => {
      if (!warp) return c;
      const at = unwarpTime(warp, c.at);
      return {...c, at, dur: unwarpTime(warp, c.at + c.dur) - at};
    });
    const t: SceneTiming = {scene, start, frames, exitDur, warp, voice: v, cues};
    start += frames;
    return t;
  });
};

export const lessonFrames = (lesson: LessonDef, voice?: LessonVoice, fps = 30) =>
  lessonTiming(lesson, voice, fps).reduce((a, s) => a + s.frames, 0);
export const lessonSeconds = (lesson: LessonDef, voice?: LessonVoice, fps = 30) => lessonFrames(lesson, voice, fps) / fps;

const panEase = Easing.bezier(0.65, 0, 0.35, 1);

export type LessonProps = {
  lesson: LessonDef;
  /** Recorded voiceover to play and sync to. */
  voice?: LessonVoice;
  /** Overlay the narration script as a teleprompter, for recording a voiceover. */
  teleprompter?: boolean;
};

/**
 * One canvas, a sequence of scenes. At the end of each scene the camera pans
 * to fresh space on the infinite canvas, the way you'd scroll in Excalidraw.
 */
export const Lesson: React.FC<LessonProps> = ({lesson, voice, teleprompter = false}) => {
  const {fps, width} = useVideoConfig();
  const frame = useCurrentFrame();
  const timing = lessonTiming(lesson, voice, fps);

  const current = timing.findIndex((p) => frame >= p.start && frame < p.start + p.frames);
  let panX = 0;
  if (current >= 0) {
    const {start, frames, exitDur} = timing[current];
    if (exitDur > 0) {
      const local = (frame - start) / fps;
      panX = -width * panEase(clamp01((local - (frames / fps - exitDur)) / exitDur));
    }
  }

  return (
    <Canvas {...lesson.canvas} panX={panX}>
      {timing.map(({scene, start, frames, warp, voice: v}, i) => (
        <Sequence key={scene.id} name={scene.id} from={start} durationInFrames={frames} layout="none">
          <AbsoluteFill style={{transform: `translateX(${i === current ? panX : 0}px)`}}>
            <SceneClock value={warp}>
              <scene.Component />
            </SceneClock>
          </AbsoluteFill>
          {v ? (
            <Sequence from={Math.round(VOICE_LEAD * fps)} layout="none">
              <Audio src={staticFile(v.src)} />
            </Sequence>
          ) : null}
        </Sequence>
      ))}
      {voice?.full ? <Audio src={staticFile(voice.full.src)} /> : null}
      {lesson.tag ? <HandText text={lesson.tag} x={56} y={36} size={26} font="note" color="dim" at={0.2} speed={40} /> : null}
      {teleprompter && current >= 0 ? <Teleprompter timing={timing} index={current} /> : null}
    </Canvas>
  );
};

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${m}:${r.toFixed(1).padStart(4, '0')}`;
};

/** Read-along overlay: current line, next line, and a countdown to it. */
const Teleprompter: React.FC<{timing: SceneTiming[]; index: number}> = ({timing, index}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tm = timing[index];
  const t = (frame - tm.start) / fps;
  // Flatten cues across scenes so "next" can look into the following scene.
  const all = timing.flatMap((s, si) => s.cues.map((c) => ({...c, abs: s.start / fps + c.at, si})));
  const now = frame / fps;
  let ci = -1;
  all.forEach((c, i) => {
    if (c.abs <= now) ci = i;
  });
  const cur = ci >= 0 ? all[ci] : undefined;
  const speaking = cur && now < cur.abs + cur.dur + 0.2;
  const next = all[ci + 1];
  const untilNext = next ? next.abs - now : Infinity;
  const fileName = `${String(index + 1).padStart(2, '0')}-${tm.scene.id}`;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          top: 22,
          right: 28,
          padding: '8px 16px',
          borderRadius: 10,
          background: 'rgba(20,20,20,0.82)',
          color: '#fff',
          fontFamily: fonts.code,
          fontSize: 24,
        }}
      >
        <span style={{color: '#ff6b6b'}}>●</span> {fmt(now)} · scene {fileName} · {t.toFixed(1)}s
      </div>
      <div
        style={{
          position: 'absolute',
          left: 80,
          right: 80,
          bottom: 30,
          padding: '20px 32px 22px',
          borderRadius: 18,
          background: 'rgba(20,20,20,0.86)',
          color: '#fff',
          fontFamily: 'Inter, system-ui, sans-serif',
          boxShadow: '0 10px 30px rgba(0,0,0,0.25)',
        }}
      >
        <div style={{fontSize: 40, lineHeight: 1.25, fontWeight: 600, color: speaking ? '#ffe066' : 'rgba(255,255,255,0.45)', minHeight: 50}}>
          {cur ? cur.text : '…'}
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, fontSize: 28, color: 'rgba(255,255,255,0.6)'}}>
          {next ? (
            <>
              <span
                style={{
                  fontFamily: fonts.code,
                  fontSize: 24,
                  padding: '2px 10px',
                  borderRadius: 8,
                  background: untilNext < 1 ? '#2f9e44' : 'rgba(255,255,255,0.15)',
                  color: '#fff',
                  minWidth: 70,
                  textAlign: 'center',
                }}
              >
                {untilNext < 1 ? 'GO' : `${untilNext.toFixed(1)}s`}
              </span>
              <span>
                {next.si !== index ? <b style={{color: '#74c0fc'}}>[new scene] </b> : null}
                {next.text}
              </span>
            </>
          ) : (
            <span>end of script</span>
          )}
        </div>
      </div>
    </>
  );
};

/** Several lessons back-to-back, e.g. a full series cut. */
export const LessonPlaylist: React.FC<{lessons: LessonDef[]}> = ({lessons}) => {
  const {fps} = useVideoConfig();
  let from = 0;
  return (
    <AbsoluteFill>
      {lessons.map((l) => {
        const frames = lessonFrames(l, undefined, fps);
        const start = from;
        from += frames;
        return (
          <Sequence key={l.id} name={l.id} from={start} durationInFrames={frames}>
            <Lesson lesson={l} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
