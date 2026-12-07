/**
 * Excalidraw-flavoured palette: strong ink colours for strokes and text, and
 * matching pastels for fills and highlights.
 */
export const palette = {
  ink: '#1e1e1e',
  red: '#e03131',
  green: '#2f9e44',
  blue: '#1971c2',
  orange: '#f08c00',
  violet: '#6741d9',
  pink: '#c2255c',
  teal: '#0c8599',
  slate: '#5c636a',
  dim: '#868e96',
  faint: '#ced4da',
  // pastels (fills / highlighter)
  redBg: '#ffc9c9',
  greenBg: '#b2f2bb',
  blueBg: '#a5d8ff',
  yellowBg: '#ffec99',
  orangeBg: '#ffd8a8',
  violetBg: '#d0bfff',
  pinkBg: '#fcc2d7',
  tealBg: '#96f2d7',
  white: '#ffffff',
} as const;

export type PaletteName = keyof typeof palette;
/** Any palette name or a raw CSS colour. */
export type InkColor = PaletteName | (string & {});

export const resolveColor = (c: InkColor | undefined, fallback: InkColor = 'ink'): string => {
  const key = (c ?? fallback) as string;
  return (palette as Record<string, string>)[key] ?? key;
};

/** Pastel partner of an ink colour, e.g. 'blue' -> 'blueBg'. */
export const pastelOf = (c: InkColor): InkColor => {
  const k = `${c}Bg`;
  return k in palette ? (k as PaletteName) : 'yellowBg';
};

export const paper = {
  surface: '#ffffff',
  dot: '#d9dde1',
  /** Dot-grid spacing. 1920 is a multiple of it, so canvas pans loop seamlessly. */
  grid: 32,
};

export const CANVAS = {width: 1920, height: 1080, fps: 30};
