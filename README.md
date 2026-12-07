# sketchcast

**Excalidraw-style, hand-drawn explainer videos, written as code.**

sketchcast is a small library of [Remotion](https://www.remotion.dev) components that draw themselves on, like someone sketching on an iPad: rough double-stroked boxes and arrows, hachure fills, highlighter swipes, sticky notes, and handwriting that appears glyph by glyph in Excalidraw's own font. Scenes move across an endless dot-grid canvas.

The first production built with it is **Agent Harness Anatomy**, a series on how AI agent harnesses work.

![Component showcase](docs/showcase.png)

## Episode 1: What is an Agent Harness?

A three-minute explainer, paced for narration, covering what a model can't do on its own, *Model + Harness = Agent*, the six parts of a harness, what agents are used for, and the think → act → observe loop.

| | |
| --- | --- |
| ![](docs/ep1-title.png) | ![](docs/ep1-model-alone.png) |
| ![](docs/ep1-equation.png) | ![](docs/ep1-anatomy.png) |
| ![](docs/ep1-use-cases.png) | ![](docs/ep1-takeaway.png) |

The rendered MP4 is attached to the [latest release](../../releases/latest). To render it yourself:

```bash
npm install
npm run render:ep1        # -> out/Ep1-WhatIsAHarness.mp4 (1080p, 30fps)
```

## Adding your own voiceover

Every scene's narration is written into its timeline (`T.say(...)`), and the drawing waits for the voice. That one source gives you:

```bash
npm run cues                         # voiceover/<episode>/SCRIPT.md, captions.srt, lines.txt
npm run render:ep1:teleprompter      # the video with a read-along teleprompter overlay
```

1. **Record.** Read [`voiceover/Ep1-WhatIsAHarness/SCRIPT.md`](voiceover/Ep1-WhatIsAHarness/SCRIPT.md). The recommended way is one clip per scene (`01-title.wav`, `02-model-alone.wav`, …) at your own pace, with a short natural pause between lines. You can also record one continuous take (`full.wav`) while watching the teleprompter video.
2. **Drop the files** into `public/voice/Ep1-WhatIsAHarness/`. They are detected automatically, and the video length adapts to them.
3. **Align.** `npm run align` finds the pauses in each clip and pins every line's start to its drawing, writing `alignment.json`. Without it, each scene is stretched evenly to fit its clip.
4. **Render.** `npm run render:ep1` produces the video with your voice.

Recordings are git-ignored by default. `captions.srt` uses the script's timings; regenerate it after alignment if you want captions that match your delivery exactly.

## Quick start

```bash
npm install
npm run studio            # live preview with a timeline scrubber
npm run render            # render every episode to out/
npm run stills            # one PNG per scene, for review
```

Each scene is also registered as its own composition under **Scenes/** in the Studio, so you can work on one beat at a time.

## Writing a lesson

A lesson is a list of scenes. Each scene is a React component that uses scene-relative seconds, plus a duration. The `timeline()` helper works out each scene's length from what's in it, so nothing needs hand-tuning:

```tsx
import {HandText, LessonDef, SceneDef, SketchArrow, SketchBox, timeline, writeTime} from './sketch';

const hello: SceneDef = (() => {
  const T = timeline();                    // cursor starts at 0.4s
  const tTitle = T.write('Hello, canvas');  // reserves the time to write it
  const tBox = T.then(1.2);                 // the box draws after the title
  const tArrow = T.then(0.5);

  const Component = () => (
    <>
      <HandText text="Hello, **canvas**" x={110} y={90} size={72} at={tTitle} />
      <SketchBox x={200} y={300} w={360} h={160} label="Model" sub="the brain" color="violet" tint at={tBox} />
      <SketchArrow from={[580, 380]} to={[800, 380]} at={tArrow} />
    </>
  );
  return {id: 'hello', dur: T.end(2.5), Component};   // + 2.5s to read + exit pan
})();

export const myLesson: LessonDef = {id: 'MyLesson', tag: 'My series · Ep 1', scenes: [hello]};
```

Register it in `src/Root.tsx` the same way the agent-harness episodes are registered, and it appears in the Studio.

## Components

Everything lives in [`src/sketch`](src/sketch) and is exported from `src/sketch/index.ts`. Positions are canvas pixels (1920×1080). Every animated component takes `at` (start, in seconds) and most take `dur`.

| Component | What it draws |
| --- | --- |
| `Canvas` | White paper with an optional dot grid; `panX` scrolls the grid |
| `Lesson` / `LessonPlaylist` | Plays scenes in order, panning to fresh canvas between them; plays voice clips and retimes scenes to fit them; optional teleprompter overlay |
| `HandText`, `HandTitle`, `Written` | Handwriting that writes itself on; `**accent**` markup, alignment, wrapping |
| `SketchRect`, `SketchEllipse`, `SketchDiamond`, `SketchLine`, `SketchPolyline`, `SketchPath` | Rough.js shapes with draw-on, double strokes, and hachure/solid/zigzag fills |
| `SketchArrow` | Straight or curved (`bend`) arrows, one or both heads |
| `SketchBox` | Rounded box with a label and sub-label; `tint` fills it with the matching pastel |
| `SketchUnderline`, `SketchCircleMark`, `SketchCheck`, `SketchCross` | Annotation marks |
| `Highlighter` | Translucent marker swipe (multiply blend), for emphasis |
| `StickyNote` | Note that pops onto the canvas, then gets written on |
| `SketchCode` | Hand-written code in Comic Shanns with light syntax colouring |
| `SketchIcon` | 19 hand-drawn icons: `person`, `robot`, `chip`, `terminal`, `file`, `folder`, `gear`, `lock`, `shield`, `globe`, `search`, `database`, `chat`, `plug`, `book`, `clock`, `bolt`, `scissors`, `sparkle` |
| `RoughShape` | The primitive behind every shape: give it a Rough.js `build` function and it animates whatever you draw |

Helpers: `timeline` (with `say` / `sync` for narration), `findLessonVoice`, `lessonTiming`, `speakTime`, `writeTime`, `boxTime`, `codeWriteTime`, `measureText`, `useTime`, `useProgress`, `palette`, `pastelOf`.

**Colours** follow Excalidraw's palette: `ink`, `red`, `green`, `blue`, `orange`, `violet`, `pink`, `teal`, `slate`, `dim`, `faint`, plus pastels for fills (`blueBg`, `yellowBg`, …). Any CSS colour also works.

**Determinism:** every rough shape is seeded, so a frame renders identically every time and across parallel render workers. Change `seed` for a different hand-drawn variation.

## Project layout

```
src/
  sketch/                  reusable library (no episode-specific code)
  series/agent-harness/    the Agent Harness Anatomy episodes
  showcase/                component tour (docs/showcase.png)
  Root.tsx                 composition registry
public/fonts/              Excalifont, Virgil, Comic Shanns (see LICENSE.md there)
scripts/                   render, stills, cue-sheet export, voice alignment
voiceover/                 generated voiceover scripts + captions
public/voice/              your recordings (git-ignored)
```

## Licenses

Code: MIT. The bundled fonts are Excalidraw's and keep their own licenses (OFL 1.1 / MIT); see [`public/fonts/LICENSE.md`](public/fonts/LICENSE.md). Rendering with Remotion is subject to the [Remotion license](https://www.remotion.dev/license): it is free for individuals and small teams, and companies above a certain size need a company license.
