// Export the voiceover script + captions for every lesson, straight from the scene timelines.
// Usage: npm run cues   ->  voiceover/<lessonId>/SCRIPT.md, captions.srt, lines.txt
import fs from 'node:fs';
import path from 'node:path';
import {LessonDef, lessonTiming, voiceStem} from '../src/sketch';
import {agentHarnessSeries} from '../src/series/agent-harness';

const FPS = 30;

const clock = (s: number) => {
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`;
};
const srtTime = (s: number) => {
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(h)}:${p(m)}:${p(sec)},${p(r, 3)}`;
};
const words = (t: string) => t.trim().split(/\s+/).length;

const exportLesson = (lesson: LessonDef) => {
  const timing = lessonTiming(lesson, undefined, FPS);
  const total = timing.reduce((a, s) => a + s.frames, 0) / FPS;
  const allCues = timing.flatMap((s) => s.cues.map((c) => ({...c, abs: s.start / FPS + c.at})));
  const totalWords = allCues.reduce((a, c) => a + words(c.text), 0);
  const dir = path.resolve('voiceover', lesson.id);
  fs.mkdirSync(dir, {recursive: true});

  const md: string[] = [];
  md.push(`# Voiceover script: ${lesson.id}`, '');
  md.push(
    `Video length **${clock(total)}** · ${allCues.length} lines · ${totalWords} words · paced at ~150 words/min.`,
    '',
    '## How to record',
    '',
    '**Option A: one clip per scene (recommended).** Record each scene below as its own file, named exactly as shown',
    `(e.g. \`${voiceStem(lesson, 0)}.wav\`). Read at your natural pace; you don't need to hit the timestamps. The video`,
    'stretches each scene to your clip, and re-takes only touch one file.',
    '',
    `**Option B: one continuous take.** Play \`${lesson.id}-Teleprompter.mp4\` and read along with the yellow line.`,
    'Start each line when the GO badge turns green. Save it as `full.wav`.',
    '',
    'Either way: a quiet room, 48 kHz WAV (or high-bitrate MP3/M4A), about half a second of silence at the start and end',
    'of each clip, and no music. Send the files and they go in `public/voice/' + lesson.id + '/`.',
    '',
    '---',
    '',
  );
  timing.forEach((s, i) => {
    const start = s.start / FPS;
    const len = s.frames / FPS;
    const sceneWords = s.cues.reduce((a, c) => a + words(c.text), 0);
    md.push(`## Scene ${i + 1} · \`${voiceStem(lesson, i)}.wav\``, '');
    md.push(`In the video: **${clock(start)} – ${clock(start + len)}** (${len.toFixed(1)}s, ${sceneWords} words)`, '');
    md.push('| scene time | video time | line |', '| --: | --: | --- |');
    for (const c of s.cues) md.push(`| ${c.at.toFixed(1)}s | ${clock(start + c.at)} | ${c.text} |`);
    md.push('');
  });
  md.push('---', '', '## Read-through (everything in order)', '');
  timing.forEach((s, i) => {
    md.push(`**[${voiceStem(lesson, i)}]**`, '');
    md.push(s.cues.map((c) => c.text).join(' '), '');
  });
  fs.writeFileSync(path.join(dir, 'SCRIPT.md'), md.join('\n'));

  const srt = allCues.map((c, i) => `${i + 1}\n${srtTime(c.abs)} --> ${srtTime(c.abs + c.dur)}\n${c.text}\n`).join('\n');
  fs.writeFileSync(path.join(dir, 'captions.srt'), srt);

  const lines = timing.map((s, i) => `[${voiceStem(lesson, i)}]\n${s.cues.map((c) => c.text).join('\n')}\n`).join('\n');
  fs.writeFileSync(path.join(dir, 'lines.txt'), lines);

  console.log(`${lesson.id}: ${clock(total)}, ${allCues.length} lines, ${totalWords} words -> ${path.relative(process.cwd(), dir)}/`);
};

agentHarnessSeries.forEach(exportLesson);
