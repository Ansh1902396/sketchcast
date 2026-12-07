import {getAudioDurationInSeconds} from '@remotion/media-utils';
import {getStaticFiles, staticFile} from 'remotion';
import type {LessonDef, LessonVoice, SceneVoice} from './Lesson';

const AUDIO = /\.(wav|mp3|m4a|aac|ogg|flac)$/i;

/** File-name stem a scene's recording should use, e.g. "02-model-alone". */
export const voiceStem = (lesson: LessonDef, sceneIndex: number) =>
  `${String(sceneIndex + 1).padStart(2, '0')}-${lesson.scenes[sceneIndex].id}`;

/** Folder (inside public/) where a lesson's recordings live. */
export const voiceDir = (lesson: LessonDef) => `voice/${lesson.id}`;

type Alignment = {scenes?: Record<string, [number, number][]>};

/**
 * Look for recordings in public/voice/<lessonId>/:
 *   01-title.wav, 02-model-alone.wav, ...   one clip per scene (recommended), or
 *   full.wav                                 one continuous take
 * plus an optional alignment.json with per-cue anchors. Missing files are fine.
 */
export const findLessonVoice = async (lesson: LessonDef): Promise<LessonVoice | undefined> => {
  const dir = voiceDir(lesson);
  const files = getStaticFiles()
    .map((f) => f.name)
    .filter((n) => n.startsWith(`${dir}/`));
  if (files.length === 0) return undefined;

  const full = files.find((n) => AUDIO.test(n) && n.slice(dir.length + 1).startsWith('full.'));
  if (full) return {full: {src: full}};

  let alignment: Alignment = {};
  if (files.includes(`${dir}/alignment.json`)) {
    alignment = await fetch(staticFile(`${dir}/alignment.json`)).then((r) => r.json());
  }

  const scenes: Record<string, SceneVoice> = {};
  for (let i = 0; i < lesson.scenes.length; i++) {
    const stem = voiceStem(lesson, i);
    const src = files.find((n) => AUDIO.test(n) && n.slice(dir.length + 1).replace(AUDIO, '') === stem);
    if (!src) continue;
    const dur = await getAudioDurationInSeconds(staticFile(src));
    const id = lesson.scenes[i].id;
    scenes[id] = {src, dur, anchors: alignment.scenes?.[id]};
  }
  return Object.keys(scenes).length ? {scenes} : undefined;
};
