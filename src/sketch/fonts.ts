import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

/*
 * Excalifont & Virgil (SIL OFL 1.1) and Comic Shanns (MIT) are the fonts used
 * by Excalidraw. They ship in public/fonts; see public/fonts/LICENSE.md.
 */
const load = (family: string, file: string) =>
  loadFont({family, url: staticFile(`fonts/${file}`), weight: '400', format: 'woff2'}).catch((e) => {
    console.error(`Could not load font ${family}`, e);
  });

// Only in the browser: scripts (e.g. the cue-sheet exporter) import the library in Node.
if (typeof document !== 'undefined') {
  load('Excalifont', 'Excalifont-Regular.woff2');
  load('Virgil', 'Virgil-Regular.woff2');
  load('Comic Shanns', 'ComicShanns-Regular.woff2');
}

/** Font families used by the components. */
export const fonts = {
  /** Excalidraw's handwriting face, for body text and labels. */
  hand: '"Excalifont", "Virgil", "Comic Sans MS", cursive',
  /** Same face, used large for titles. */
  title: '"Excalifont", "Virgil", "Comic Sans MS", cursive',
  /** The classic Excalidraw face, a little looser, for asides. */
  note: '"Virgil", "Excalifont", cursive',
  /** Excalidraw's monospace, for code. */
  code: '"Comic Shanns", "Comic Sans MS", monospace',
} as const;

export type FontRole = keyof typeof fonts;
