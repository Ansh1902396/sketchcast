import React, {useMemo} from 'react';
import {fonts, FontRole} from './fonts';
import {InkColor, resolveColor} from './theme';
import {clamp01, useTime} from './time';

export type Segment = {text: string; color?: InkColor};

export type PlacementProps = {
  /** Anchor x in canvas pixels. */
  x: number;
  /** Anchor y in canvas pixels. */
  y: number;
  /** Horizontal anchor: x marks the left edge, centre or right edge of the block. */
  align?: 'left' | 'center' | 'right';
  /** Vertical anchor: y marks the top, middle or bottom of the block. */
  valign?: 'top' | 'middle' | 'bottom';
  /** Optional fixed width; text wraps inside it. */
  width?: number;
  /** Rotation in degrees, for a casual hand-written tilt. */
  rotate?: number;
};

export type WrittenProps = PlacementProps & {
  segments: Segment[];
  /** Start time (seconds, relative to the enclosing Sequence). */
  at?: number;
  /** Writing speed in characters per second. */
  speed?: number;
  size?: number;
  color?: InkColor;
  font?: FontRole;
  lineHeight?: number;
  letterSpacing?: number;
  opacity?: number;
  style?: React.CSSProperties;
};

const isQuick = (ch: string) => ch === ' ' || ch === '\n';

/** How long (seconds) a string takes to write at a given speed. `**` markup is ignored. */
export const writeTime = (text: string, speed = 22): number => {
  let n = 0;
  for (const ch of text.replace(/\*\*/g, '')) n += isQuick(ch) ? 0.25 : 1;
  return n / speed;
};

/** Parse `**accent**` markup into segments. */
export const parseMarkup = (text: string, accent: InkColor): Segment[] =>
  text.split('**').map((part, i) => ({text: part, color: i % 2 === 1 ? accent : undefined}));

type Glyph = {ch: string; color?: InkColor; start: number};

/**
 * Low-level handwriting renderer: reveals glyphs one by one with a soft
 * left-to-right wipe, like a pen tip moving across the page.
 */
export const Written: React.FC<WrittenProps> = ({
  segments,
  x,
  y,
  align = 'left',
  valign = 'top',
  width,
  rotate = 0,
  at = 0,
  speed = 22,
  size = 44,
  color = 'ink',
  font = 'hand',
  lineHeight = 1.25,
  letterSpacing = 0,
  opacity = 1,
  style,
}) => {
  const t = useTime();

  // Lines -> words -> glyphs, each glyph with its own start time.
  const lines = useMemo(() => {
    const out: Glyph[][][] = [[[]]];
    let clock = at;
    for (const seg of segments) {
      for (const ch of seg.text) {
        const line = out[out.length - 1];
        if (ch === '\n') out.push([[]]);
        else if (ch === ' ') {
          line.push([{ch, start: clock}]);
          line.push([]);
        } else line[line.length - 1].push({ch, color: seg.color, start: clock});
        clock += (isQuick(ch) ? 0.25 : 1) / speed;
      }
    }
    return out;
  }, [segments, at, speed]);

  if (t < at) return null;

  const glyphDur = Math.max(2 / speed, 0.05);
  const tx = align === 'left' ? '0%' : align === 'center' ? '-50%' : '-100%';
  const ty = valign === 'top' ? '0%' : valign === 'middle' ? '-50%' : '-100%';

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        transform: `translate(${tx}, ${ty}) rotate(${rotate}deg)`,
        transformOrigin: align === 'left' ? 'left center' : align === 'right' ? 'right center' : 'center',
        textAlign: align,
        fontFamily: fonts[font],
        fontSize: size,
        lineHeight,
        letterSpacing,
        color: resolveColor(color),
        opacity,
        whiteSpace: width ? 'normal' : 'nowrap',
        fontKerning: 'normal',
        ...style,
      }}
    >
      {lines.map((words, li) => (
        <div key={li} style={{minHeight: `${lineHeight}em`}}>
          {words.map((word, wi) =>
            word.length === 0 ? null : word[0].ch === ' ' ? (
              <span key={wi}> </span>
            ) : (
              <span key={wi} style={{display: 'inline-block', whiteSpace: 'nowrap'}}>
                {word.map((g, gi) => {
                  const p = clamp01((t - g.start) / glyphDur);
                  const edge = p * 140 - 40;
                  return (
                    <span
                      key={gi}
                      style={{
                        display: 'inline-block',
                        visibility: p <= 0 ? 'hidden' : undefined,
                        color: g.color ? resolveColor(g.color) : undefined,
                        WebkitMaskImage:
                          p > 0 && p < 1 ? `linear-gradient(100deg, #000 ${edge}%, transparent ${edge + 40}%)` : undefined,
                      }}
                    >
                      {g.ch}
                    </span>
                  );
                })}
              </span>
            ),
          )}
        </div>
      ))}
    </div>
  );
};

export type HandTextProps = Omit<WrittenProps, 'segments'> & {
  /** The text. Use `\n` for line breaks and `**double stars**` to switch to the accent colour. */
  text: string;
  /** Colour for `**accent**` spans. */
  accent?: InkColor;
};

/** Hand-written text that writes itself on, glyph by glyph. */
export const HandText: React.FC<HandTextProps> = ({text, accent = 'blue', ...rest}) => {
  const segments = useMemo(() => parseMarkup(text, accent), [text, accent]);
  return <Written segments={segments} {...rest} />;
};

/** Big title, a preset over HandText. */
export const HandTitle: React.FC<HandTextProps> = (props) => (
  <HandText font="title" size={96} speed={14} lineHeight={1.1} {...props} />
);

let measureCtx: CanvasRenderingContext2D | null = null;
/**
 * Width in px of a single line of text in one of the library fonts. Uses the
 * browser's canvas measurer, so it is exact once fonts have loaded.
 */
export const measureText = (text: string, size: number, font: FontRole = 'hand'): number => {
  const plain = text.replace(/\*\*/g, '');
  if (typeof document === 'undefined') return plain.length * size * 0.5;
  measureCtx = measureCtx ?? document.createElement('canvas').getContext('2d');
  if (!measureCtx) return plain.length * size * 0.5;
  measureCtx.font = `${size}px ${fonts[font]}`;
  return measureCtx.measureText(plain).width;
};
