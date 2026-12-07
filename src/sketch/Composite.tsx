import React, {useMemo} from 'react';
import {useVideoConfig} from 'remotion';
import {HandText, Segment, Written, writeTime} from './HandText';
import {SketchRect, StrokeProps} from './Rough';
import {InkColor, pastelOf, resolveColor} from './theme';
import {clamp01, penEase, useTime} from './time';

export type SketchBoxProps = StrokeProps & {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Corner radius; Excalidraw's rounded edges. */
  radius?: number;
  /** Main label, written once the box is drawn. Supports `**accent**`. */
  label?: string;
  /** Smaller second line under the label. */
  sub?: string;
  labelSize?: number;
  labelColor?: InkColor;
  subColor?: InkColor;
  accent?: InkColor;
  /** Shortcut: fill with the pastel partner of `color` (hachure). */
  tint?: boolean;
};

/** Time a SketchBox needs to finish drawing its outline and writing its labels. */
export const boxTime = (label = '', sub = '', dur = 0.7) => dur * 0.75 + writeTime(label, 24) + writeTime(sub, 30);

/** A sketched box with a centred, hand-written label. The workhorse of diagrams. */
export const SketchBox: React.FC<SketchBoxProps> = ({
  x,
  y,
  w,
  h,
  radius = 16,
  label,
  sub,
  labelSize = 40,
  labelColor = 'ink',
  subColor = 'slate',
  accent = 'blue',
  tint = false,
  at = 0,
  dur = 0.7,
  color = 'ink',
  fill,
  hachureGap = 12,
  ...stroke
}) => {
  const labelAt = at + dur * 0.75;
  const subAt = label ? labelAt + writeTime(label, 24) : labelAt;
  const cy = y + h / 2;
  return (
    <>
      <SketchRect x={x} y={y} w={w} h={h} radius={radius} at={at} dur={dur} color={color} fill={fill ?? (tint ? pastelOf(color) : undefined)} hachureGap={hachureGap} {...stroke} />
      {label ? (
        <HandText
          text={label}
          x={x + w / 2}
          y={sub ? cy - labelSize * 0.36 : cy}
          align="center"
          valign="middle"
          size={labelSize}
          color={labelColor}
          accent={accent}
          at={labelAt}
          speed={24}
        />
      ) : null}
      {sub ? (
        <HandText
          text={sub}
          x={x + w / 2}
          y={cy + labelSize * 0.6}
          align="center"
          valign="middle"
          size={labelSize * 0.62}
          color={subColor}
          at={subAt}
          speed={30}
        />
      ) : null}
    </>
  );
};

export type HighlighterProps = {
  /** Left edge, baseline-ish y, and length of the swipe. */
  x: number;
  y: number;
  w: number;
  /** Marker thickness. */
  thickness?: number;
  color?: InkColor;
  at?: number;
  dur?: number;
};

/** A translucent highlighter swipe, like the marker tool on an iPad. Place it behind text. */
export const Highlighter: React.FC<HighlighterProps> = ({x, y, w, thickness = 34, color = 'yellowBg', at = 0, dur = 0.45}) => {
  const t = useTime();
  const {width, height} = useVideoConfig();
  if (t < at) return null;
  const p = penEase(clamp01((t - at) / dur));
  const d = `M${x} ${y + 2} C${x + w * 0.3} ${y - 3}, ${x + w * 0.7} ${y + 4}, ${x + w} ${y - 1}`;
  return (
    <svg width={width} height={height} style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'multiply'}} aria-hidden>
      <path
        d={d}
        fill="none"
        stroke={resolveColor(color)}
        strokeWidth={thickness}
        strokeLinecap="round"
        opacity={0.85}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1 - p}
      />
    </svg>
  );
};

export type StickyNoteProps = {
  x: number;
  y: number;
  w?: number;
  h?: number;
  text: string;
  color?: InkColor;
  rotate?: number;
  at?: number;
  size?: number;
};

/** A sticky note that pops onto the canvas, then the text is written on it. */
export const StickyNote: React.FC<StickyNoteProps> = ({x, y, w = 300, h = 220, text, color = 'yellowBg', rotate = -2, at = 0, size = 34}) => {
  const t = useTime();
  if (t < at) return null;
  const p = clamp01((t - at) / 0.35);
  const s = 0.85 + 0.15 * penEase(p);
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          background: resolveColor(color),
          borderRadius: 6,
          transform: `rotate(${rotate}deg) scale(${s})`,
          opacity: p,
          boxShadow: '0 10px 18px -10px rgba(0,0,0,0.35)',
        }}
      />
      <HandText text={text} x={x + w / 2} y={y + h / 2} width={w - 40} align="center" valign="middle" size={size} rotate={rotate} at={at + 0.35} speed={28} />
    </>
  );
};

export type SketchCodeProps = {
  /** Source lines. Leading spaces become indentation. */
  code: string;
  x: number;
  y: number;
  at?: number;
  /** Characters per second. */
  speed?: number;
  size?: number;
  keywords?: string[];
  color?: InkColor;
  keywordColor?: InkColor;
  stringColor?: InkColor;
  commentColor?: InkColor;
  lineHeight?: number;
};

const DEFAULT_KEYWORDS = ['while', 'for', 'in', 'if', 'else', 'return', 'break', 'def', 'True', 'False', 'not', 'await', 'const', 'let'];

const tokenize = (line: string, kw: Set<string>, c: Required<Pick<SketchCodeProps, 'color' | 'keywordColor' | 'stringColor' | 'commentColor'>>): Segment[] => {
  const segs: Segment[] = [];
  const hash = line.indexOf('#');
  const body = hash >= 0 ? line.slice(0, hash) : line;
  for (const m of body.match(/("[^"]*"|'[^']*'|[A-Za-z_][A-Za-z0-9_]*|\s+|.)/g) ?? []) {
    if (m.startsWith('"') || m.startsWith("'")) segs.push({text: m, color: c.stringColor});
    else if (kw.has(m)) segs.push({text: m, color: c.keywordColor});
    else segs.push({text: m, color: c.color});
  }
  if (hash >= 0) segs.push({text: line.slice(hash), color: c.commentColor});
  return segs;
};

/** Time SketchCode needs to finish writing. */
export const codeWriteTime = (code: string, speed = 30) =>
  code.split('\n').reduce((acc, l) => acc + writeTime(l.trimStart(), speed) + 0.1, 0);

/** Hand-written code in Excalidraw's monospace, line by line, with light syntax colouring. */
export const SketchCode: React.FC<SketchCodeProps> = ({
  code,
  x,
  y,
  at = 0,
  speed = 30,
  size = 34,
  keywords = DEFAULT_KEYWORDS,
  color = 'ink',
  keywordColor = 'violet',
  stringColor = 'green',
  commentColor = 'dim',
  lineHeight = 1.4,
}) => {
  const t = useTime();
  const lines = useMemo(() => {
    const kw = new Set(keywords);
    let clock = at;
    return code.split('\n').map((raw) => {
      const indent = raw.length - raw.trimStart().length;
      const text = raw.trimStart();
      const start = clock;
      clock += writeTime(text, speed) + 0.1;
      return {indent, segs: tokenize(text, kw, {color, keywordColor, stringColor, commentColor}), start};
    });
  }, [code, at, speed, keywords, color, keywordColor, stringColor, commentColor]);
  if (t < at) return null;
  return (
    <>
      {lines.map((l, i) => (
        <Written key={i} segments={l.segs} x={x + l.indent * size * 0.6} y={y + i * size * lineHeight} at={l.start} speed={speed} size={size} font="code" />
      ))}
    </>
  );
};

/** Fade any content in (for things that shouldn't be "drawn", like screenshots). */
export const FadeIn: React.FC<{at: number; dur?: number; children: React.ReactNode}> = ({at, dur = 0.5, children}) => {
  const t = useTime();
  if (t < at) return null;
  return <div style={{position: 'absolute', inset: 0, opacity: Math.min(1, (t - at) / dur)}}>{children}</div>;
};
