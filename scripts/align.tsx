// Align recorded voice clips to the narration cues, so drawings land on the words.
// Finds pauses in each clip (ffmpeg silencedetect), then picks the split that best matches
// the script's line lengths. Writes public/voice/<lessonId>/alignment.json.
// Usage: npm run align  [-- --noise=-35 --min-pause=0.22]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {LessonDef, speakTime, voiceDir, voiceStem} from '../src/sketch';
import {agentHarnessSeries} from '../src/series/agent-harness';

const arg = (name: string, def: number) => {
  const a = process.argv.find((x) => x.startsWith(`--${name}=`));
  return a ? Number(a.split('=')[1]) : def;
};
const NOISE = arg('noise', -35);
const MIN_PAUSE = arg('min-pause', 0.22);
const AUDIO = ['wav', 'mp3', 'm4a', 'aac', 'ogg', 'flac'];

const duration = (file: string) =>
  Number(execFileSync('npx', ['remotion', 'ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {encoding: 'utf8'}).trim());

/** Speech segments [start, end] in seconds. */
const speechSegments = (file: string): [number, number][] => {
  // silencedetect reports on stderr, so merge it into stdout.
  const log = execFileSync(
    'sh',
    ['-c', 'npx remotion ffmpeg -hide_banner -nostats -i "$0" -af "silencedetect=noise=$1dB:d=$2" -f null - 2>&1', file, String(NOISE), String(MIN_PAUSE)],
    {encoding: 'utf8'},
  );
  const total = duration(file);
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const segs: [number, number][] = [];
  let cur = 0;
  for (let i = 0; i < starts.length; i++) {
    if (starts[i] > cur + 0.05) segs.push([cur, starts[i]]);
    cur = ends[i] ?? total;
  }
  if (total > cur + 0.05) segs.push([cur, total]);
  return segs;
};

/**
 * Group M speech segments into N lines (contiguous), matching each line's share of
 * the clip to its share of the script. Returns each line's start time.
 */
const assign = (segs: [number, number][], expected: number[]): number[] | null => {
  const M = segs.length;
  const N = expected.length;
  if (M < N) return null;
  const span = segs[M - 1][1] - segs[0][0];
  const expTotal = expected.reduce((a, b) => a + b, 0);
  const share = expected.map((e) => e / expTotal);
  // cost of lines i covering segments a..b (inclusive)
  const cost = (i: number, a: number, b: number) => {
    const len = (segs[b][1] - segs[a][0]) / span;
    return (len - share[i]) ** 2;
  };
  const INF = Number.POSITIVE_INFINITY;
  const dp = Array.from({length: N + 1}, () => new Array<number>(M + 1).fill(INF));
  const back = Array.from({length: N + 1}, () => new Array<number>(M + 1).fill(-1));
  dp[0][0] = 0;
  for (let i = 1; i <= N; i++) {
    for (let j = i; j <= M - (N - i); j++) {
      for (let k = i - 1; k < j; k++) {
        if (dp[i - 1][k] === INF) continue;
        const c = dp[i - 1][k] + cost(i - 1, k, j - 1);
        if (c < dp[i][j]) {
          dp[i][j] = c;
          back[i][j] = k;
        }
      }
    }
  }
  const startsIdx: number[] = [];
  let j = M;
  for (let i = N; i >= 1; i--) {
    const k = back[i][j];
    startsIdx.unshift(k);
    j = k;
  }
  return startsIdx.map((k) => segs[k][0]);
};

const alignLesson = (lesson: LessonDef) => {
  const dir = path.resolve('public', voiceDir(lesson));
  if (!fs.existsSync(dir)) return console.log(`${lesson.id}: no recordings in ${path.relative(process.cwd(), dir)}/`);
  const out: Record<string, [number, number][]> = {};
  lesson.scenes.forEach((scene, i) => {
    const stem = voiceStem(lesson, i);
    const ext = AUDIO.find((e) => fs.existsSync(path.join(dir, `${stem}.${e}`)));
    if (!ext || !scene.narration?.length) return;
    const file = path.join(dir, `${stem}.${ext}`);
    const segs = speechSegments(file);
    const starts = assign(segs, scene.narration.map((c) => speakTime(c.text)));
    if (!starts) {
      console.log(`  ${stem}: found ${segs.length} pauses-separated chunks for ${scene.narration.length} lines; leave a short pause between lines (or lower --min-pause). Using even stretch.`);
      return;
    }
    out[scene.id] = scene.narration.map((c, k) => [Number(c.at.toFixed(3)), Number(starts[k].toFixed(3))]);
    console.log(`  ${stem}: ${scene.narration.length} lines aligned (${segs.length} speech chunks)`);
  });
  fs.writeFileSync(path.join(dir, 'alignment.json'), JSON.stringify({scenes: out}, null, 2) + '\n');
  console.log(`${lesson.id}: wrote ${path.relative(process.cwd(), path.join(dir, 'alignment.json'))}`);
};

agentHarnessSeries.forEach(alignLesson);
