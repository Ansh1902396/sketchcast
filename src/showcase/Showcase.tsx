import React from 'react';
import {
  Canvas,
  HandText,
  HandTitle,
  Highlighter,
  iconNames,
  measureText,
  SketchArrow,
  SketchBox,
  SketchCircleMark,
  SketchCode,
  SketchDiamond,
  SketchEllipse,
  SketchIcon,
  SketchRect,
  StickyNote,
} from '../sketch';

const COLORS = ['ink', 'violet', 'blue', 'teal', 'green', 'orange', 'red', 'pink'] as const;

/** A tour of every component in the library. Also used for the README preview. */
export const Showcase: React.FC = () => (
  <Canvas>
    <Highlighter x={100} y={175} w={measureText('sketchcast', 104, 'title') + 20} thickness={42} at={1.1} />
    <HandTitle text="sketchcast" x={110} y={80} at={0.2} size={104} />
    <HandText text={'Excalidraw-style, hand-drawn components\nfor explainer videos in **Remotion**'} x={110} y={225} size={40} at={1.5} speed={30} color="dim" accent="blue" />
    <SketchBox x={110} y={400} w={300} h={150} label="SketchBox" sub="label + sub" at={2.2} color="blue" tint />
    <SketchArrow from={[430, 475]} to={[620, 475]} at={3.0} dur={0.5} />
    <SketchDiamond cx={760} cy={475} w={240} h={160} at={3.4} color="violet" fill="violetBg" fillStyle="solid" />
    <HandText text="decide?" x={760} y={475} align="center" valign="middle" size={36} at={4.0} color="violet" />
    <SketchArrow from={[760, 560]} to={[620, 720]} bend={-0.3} at={4.4} dur={0.6} color="red" />
    <SketchRect x={110} y={660} w={480} h={130} radius={20} at={4.6} fill="greenBg" color="green" />
    <HandText text="hachure fill" x={350} y={725} align="center" valign="middle" size={40} at={5.4} color="green" />
    <SketchEllipse cx={800} cy={760} w={260} h={120} at={5.0} color="orange" />
    <HandText text="ellipse" x={800} y={760} align="center" valign="middle" size={36} at={5.6} color="orange" />
    <StickyNote x={160} y={840} w={330} h={150} text="sticky notes too" at={6.0} rotate={-3} />
    <SketchCode code={'while True:\n  resp = model(context)\n  if resp.done: break  # finished\n  run(resp.tool_calls)'} x={1020} y={110} at={2.4} size={32} />
    <SketchCircleMark cx={1260} cy={200} w={420} h={64} at={6.8} color="red" />
    {iconNames.map((name, i) => (
      <SketchIcon key={name} name={name} x={1080 + (i % 6) * 140} y={470 + Math.floor(i / 6) * 150} size={92} at={5.5 + i * 0.12} color={COLORS[i % COLORS.length]} />
    ))}
  </Canvas>
);
