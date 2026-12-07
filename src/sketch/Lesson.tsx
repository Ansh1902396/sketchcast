import React from 'react';
import {AbsoluteFill, Easing, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {Canvas, CanvasProps} from './Canvas';
import {HandText} from './HandText';
import {clamp01, sec} from './time';

export type SceneDef = {
  /** Unique id, used as the Sequence name in the Studio timeline. */
  id: string;
  /** Total scene length in seconds, including the exit pan. */
  dur: number;
  /** Scene content. Inside it, time 0 is the scene's first frame. */
  Component: React.FC;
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

export const lessonSeconds = (lesson: LessonDef) => lesson.scenes.reduce((a, s) => a + s.dur, 0);
export const lessonFrames = (lesson: LessonDef, fps = 30) => lesson.scenes.reduce((a, s) => a + sec(s.dur, fps), 0);

const panEase = Easing.bezier(0.65, 0, 0.35, 1);

/**
 * One canvas, a sequence of scenes. At the end of each scene the camera pans
 * to fresh space on the infinite canvas, the way you'd scroll in Excalidraw.
 */
export const Lesson: React.FC<{lesson: LessonDef}> = ({lesson}) => {
  const {fps, width} = useVideoConfig();
  const frame = useCurrentFrame();

  // Work out the current pan offset (scene-local), for both content and grid.
  let from = 0;
  const placed = lesson.scenes.map((s) => {
    const frames = sec(s.dur, fps);
    const start = from;
    from += frames;
    const exitDur = s.exitDur ?? 0.9;
    return {s, start, frames, exitDur};
  });
  const offsetFor = (i: number) => {
    const {s, start, frames, exitDur} = placed[i];
    if (s.exit === false) return 0;
    const local = (frame - start) / fps;
    const p = clamp01((local - (frames / fps - exitDur)) / exitDur);
    return -width * panEase(p);
  };
  const current = placed.findIndex((p) => frame >= p.start && frame < p.start + p.frames);
  const panX = current >= 0 ? offsetFor(current) : 0;

  return (
    <Canvas {...lesson.canvas} panX={panX}>
      {placed.map(({s, start, frames}, i) => (
        <Sequence key={s.id} name={s.id} from={start} durationInFrames={frames} layout="none">
          <AbsoluteFill style={{transform: `translateX(${i === current ? panX : 0}px)`}}>
            <s.Component />
          </AbsoluteFill>
        </Sequence>
      ))}
      {lesson.tag ? <HandText text={lesson.tag} x={56} y={36} size={26} font="note" color="dim" at={0.2} speed={40} /> : null}
    </Canvas>
  );
};

/** Several lessons back-to-back, e.g. a full series cut. */
export const LessonPlaylist: React.FC<{lessons: LessonDef[]}> = ({lessons}) => {
  const {fps} = useVideoConfig();
  let from = 0;
  return (
    <AbsoluteFill>
      {lessons.map((l) => {
        const frames = lessonFrames(l, fps);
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
