// Render every episode (or the ones matching a filter) to out/<id>.mp4.
// Usage: node scripts/render-all.mjs [filter]
import {bundle} from '@remotion/bundler';
import {getCompositions, renderMedia} from '@remotion/renderer';
import path from 'node:path';

const filter = process.argv[2] ?? '';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const episodes = (await getCompositions(serveUrl)).filter((c) => /^Ep\d+-[A-Za-z]+$/.test(c.id) && c.id.includes(filter));

for (const composition of episodes) {
  const outputLocation = path.resolve('out', `${composition.id}.mp4`);
  console.log(`Rendering ${composition.id} (${(composition.durationInFrames / composition.fps).toFixed(1)}s)...`);
  await renderMedia({composition, serveUrl, codec: 'h264', crf: 18, outputLocation, concurrency: 8});
  console.log(`  -> ${outputLocation}`);
}
