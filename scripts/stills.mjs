// Render one still per scene, ~1.4s before its eraser wipe. Usage: node scripts/stills.mjs [filter]
import {bundle} from '@remotion/bundler';
import {getCompositions, renderStill} from '@remotion/renderer';
import path from 'node:path';

const filter = process.argv[2] ?? '';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const comps = (await getCompositions(serveUrl)).filter((c) => c.id.includes('-') && c.id.startsWith('Ep') && c.id.split('-').length > 2 && c.id.includes(filter));
for (const c of comps) {
  const frame = Math.max(0, c.durationInFrames - Math.round(c.fps * 1.15));
  const output = path.resolve('out/stills', `${c.id}.png`);
  await renderStill({composition: c, serveUrl, output, frame});
  console.log('still', c.id, frame);
}
