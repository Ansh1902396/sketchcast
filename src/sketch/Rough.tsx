import React, {useMemo} from 'react';
import {useVideoConfig} from 'remotion';
import rough from 'roughjs';
import type {Drawable, Options} from 'roughjs/bin/core';
import type {RoughGenerator} from 'roughjs/bin/generator';
import {InkColor, resolveColor} from './theme';
import {penEase, clamp01, useTime} from './time';

const generator = rough.generator();

export type Point = [number, number];

export type StrokeProps = {
  /** Start time in seconds (relative to the enclosing Sequence). */
  at?: number;
  /** How long the stroke takes to draw, in seconds. */
  dur?: number;
  color?: InkColor;
  /** Stroke width in px. */
  width?: number;
  /** How wobbly the hand is. 0 = ruler straight, 1 = natural, 2+ = sloppy. */
  roughness?: number;
  bowing?: number;
  /** Change to get a different (but stable) hand-drawn variation. */
  seed?: number;
  /** Fill colour. Rendered as Excalidraw-style hachure by default. */
  fill?: InkColor;
  fillStyle?: 'hachure' | 'cross-hatch' | 'zigzag' | 'solid' | 'dots';
  hachureGap?: number;
  hachureAngle?: number;
  opacity?: number;
  /** Draw a second, lighter pass over the stroke, like Excalidraw's double-stroke look. */
  doublePass?: boolean;
  /** Easing for the draw-on. */
  ease?: (x: number) => number;
};

type Segment = {d: string; len: number; kind: 'stroke' | 'hatch' | 'solid'; color: string; width: number};

const NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;

const pointsOf = (d: string): Point[] => {
  const nums = (d.match(NUM) ?? []).map(Number);
  const pts: Point[] = [];
  for (let i = 0; i + 1 < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  return pts;
};

const polyLen = (pts: Point[]) => {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
};

/** Split a drawable into individually animatable sub-paths with approximate lengths. */
const toSegments = (gen: RoughGenerator, drawables: Drawable[]): Segment[] => {
  const segs: Segment[] = [];
  for (const dr of drawables) {
    for (const set of dr.sets) {
      const d = gen.opsToPath(set, 2);
      const kind: Segment['kind'] = set.type === 'path' ? 'stroke' : set.type === 'fillSketch' ? 'hatch' : 'solid';
      const color = kind === 'stroke' ? dr.options.stroke : dr.options.fill ?? dr.options.stroke;
      const width = kind === 'hatch' ? dr.options.fillWeight ?? dr.options.strokeWidth / 2 : dr.options.strokeWidth;
      if (kind === 'solid') {
        segs.push({d, len: 0, kind, color, width});
        continue;
      }
      for (const sub of d.split(/(?=M)/)) {
        const s = sub.trim();
        if (!s) continue;
        segs.push({d: s, len: Math.max(polyLen(pointsOf(s)), 1), kind, color, width});
      }
    }
  }
  return segs;
};

export type RoughShapeProps = StrokeProps & {
  /** Build one or more roughjs drawables from the generator and resolved options. */
  build: (gen: RoughGenerator, o: Options) => Drawable | Drawable[];
};

const SegPath: React.FC<{seg: Segment; p: number; extra?: React.SVGProps<SVGPathElement>}> = ({seg, p, extra}) => {
  if (p <= 0) return null;
  if (seg.kind === 'solid') {
    return <path d={seg.d} fill={seg.color} opacity={p * 0.85} {...extra} />;
  }
  return (
    <path
      d={seg.d}
      fill="none"
      stroke={seg.color}
      strokeWidth={seg.width}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray={p < 1 ? '1 1' : undefined}
      strokeDashoffset={p < 1 ? 1 - p : undefined}
      {...extra}
    />
  );
};

/** Lay segments out on a shared timeline proportional to their lengths. */
const schedule = (segs: Segment[]) => {
  const strokeTotal = segs.filter((s) => s.kind === 'stroke').reduce((a, s) => a + s.len, 0);
  const hatchTotal = segs.filter((s) => s.kind === 'hatch').reduce((a, s) => a + s.len, 0);
  const hasFill = segs.some((s) => s.kind !== 'stroke');
  const strokeEnd = hasFill ? (strokeTotal > 0 ? 0.62 : 0) : 1;
  let sAcc = 0;
  let hAcc = 0;
  return segs.map((s) => {
    if (s.kind === 'stroke') {
      const a = strokeEnd * (sAcc / (strokeTotal || 1));
      sAcc += s.len;
      return [a, strokeEnd * (sAcc / (strokeTotal || 1))] as const;
    }
    if (s.kind === 'hatch') {
      const a = strokeEnd + (1 - strokeEnd) * (hAcc / (hatchTotal || 1));
      hAcc += s.len;
      return [a, strokeEnd + (1 - strokeEnd) * (hAcc / (hatchTotal || 1))] as const;
    }
    return [strokeEnd, 1] as const;
  });
};

/**
 * Generic hand-drawn shape that draws itself on. Every other shape component is a
 * thin preset over this one, so it's the place to start for custom drawings.
 */
export const RoughShape: React.FC<RoughShapeProps> = ({
  build,
  at = 0,
  dur = 0.8,
  color = 'ink',
  width = 3.2,
  roughness = 1.1,
  bowing = 1.1,
  seed = 1,
  fill,
  fillStyle = 'hachure',
  hachureGap = 9,
  hachureAngle = -41,
  opacity = 1,
  doublePass = true,
  ease = penEase,
}) => {
  const t = useTime();
  const {width: W, height: H} = useVideoConfig();

  const {main, ghost} = useMemo(() => {
    const o: Options = {
      stroke: resolveColor(color),
      strokeWidth: width,
      roughness,
      bowing,
      seed,
      fill: fill ? resolveColor(fill) : undefined,
      fillStyle,
      fillWeight: Math.max(1.5, width * 0.6),
      hachureGap,
      hachureAngle,
      disableMultiStroke: true,
      disableMultiStrokeFill: true,
      preserveVertices: false,
    };
    const asList = (d: Drawable | Drawable[]) => (Array.isArray(d) ? d : [d]);
    const main = toSegments(generator, asList(build(generator, o)));
    const ghost = doublePass
      ? toSegments(
          generator,
          asList(build(generator, {...o, seed: seed + 97, strokeWidth: width * 0.8, fill: undefined})),
        ).filter((s) => s.kind === 'stroke')
      : [];
    return {main, ghost};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [build, color, width, roughness, bowing, seed, fill, fillStyle, hachureGap, hachureAngle, doublePass]);

  const mainTimes = useMemo(() => schedule(main), [main]);
  const ghostTimes = useMemo(() => schedule(ghost), [ghost]);

  if (t < at) return null;
  const p = dur <= 0 ? 1 : ease(clamp01((t - at) / dur));
  // The second pass trails the first slightly.
  const pg = dur <= 0 ? 1 : ease(clamp01((t - at - dur * 0.1) / dur));
  const local = (p0: number, [a, b]: readonly [number, number]) => (b <= a ? (p0 >= b ? 1 : 0) : clamp01((p0 - a) / (b - a)));

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none', opacity}}
      aria-hidden
    >
      <g>
        {ghost.map((s, i) => (
          <SegPath key={`g${i}`} seg={s} p={local(pg, ghostTimes[i])} />
        ))}
        {main.map((s, i) => (
          <SegPath key={`m${i}`} seg={s} p={local(p, mainTimes[i])} />
        ))}
      </g>
    </svg>
  );
};

/* ------------------------------------------------------------------------ */
/* Presets                                                                   */
/* ------------------------------------------------------------------------ */

/** SVG path for a rounded rectangle (Excalidraw's "round" edges). */
export const roundedRectPath = (x: number, y: number, w: number, h: number, r: number) => {
  const k = Math.min(r, w / 2, h / 2);
  return `M${x + k} ${y} L${x + w - k} ${y} Q${x + w} ${y} ${x + w} ${y + k} L${x + w} ${y + h - k} Q${x + w} ${y + h} ${x + w - k} ${y + h} L${x + k} ${y + h} Q${x} ${y + h} ${x} ${y + h - k} L${x} ${y + k} Q${x} ${y} ${x + k} ${y}`;
};

export const SketchRect: React.FC<StrokeProps & {x: number; y: number; w: number; h: number; radius?: number}> = ({
  x,
  y,
  w,
  h,
  radius = 0,
  ...rest
}) => {
  const build = useMemo(
    () => (g: RoughGenerator, o: Options) =>
      radius > 0 ? g.path(roundedRectPath(x, y, w, h, radius), o) : g.rectangle(x, y, w, h, o),
    [x, y, w, h, radius],
  );
  return <RoughShape build={build} {...rest} />;
};

export const SketchEllipse: React.FC<StrokeProps & {cx: number; cy: number; w: number; h: number}> = ({cx, cy, w, h, ...rest}) => {
  const build = useMemo(() => (g: RoughGenerator, o: Options) => g.ellipse(cx, cy, w, h, o), [cx, cy, w, h]);
  return <RoughShape build={build} {...rest} />;
};

export const SketchLine: React.FC<StrokeProps & {from: Point; to: Point}> = ({from, to, ...rest}) => {
  const build = useMemo(
    () => (g: RoughGenerator, o: Options) => g.line(from[0], from[1], to[0], to[1], o),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [from[0], from[1], to[0], to[1]],
  );
  return <RoughShape build={build} {...rest} />;
};

export const SketchPolyline: React.FC<StrokeProps & {points: Point[]; closed?: boolean}> = ({points, closed, ...rest}) => {
  const key = JSON.stringify(points);
  const build = useMemo(
    () => (g: RoughGenerator, o: Options) => (closed ? g.polygon(points, o) : g.linearPath(points, o)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, closed],
  );
  return <RoughShape build={build} {...rest} />;
};

/** Any SVG path, sketched. */
export const SketchPath: React.FC<StrokeProps & {d: string}> = ({d, ...rest}) => {
  const build = useMemo(() => (g: RoughGenerator, o: Options) => g.path(d, o), [d]);
  return <RoughShape build={build} {...rest} />;
};

/** Diamond (decision node). */
export const SketchDiamond: React.FC<StrokeProps & {cx: number; cy: number; w: number; h: number}> = ({cx, cy, w, h, ...rest}) => (
  <SketchPolyline
    closed
    points={[
      [cx, cy - h / 2],
      [cx + w / 2, cy],
      [cx, cy + h / 2],
      [cx - w / 2, cy],
    ]}
    {...rest}
  />
);

const quad = (a: Point, c: Point, b: Point, t: number): Point => [
  (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
  (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
];

export type ArrowProps = StrokeProps & {
  from: Point;
  to: Point;
  /** Curvature: 0 = straight; positive bends to the left of the direction of travel. */
  bend?: number;
  /** Arrowhead size in px. */
  head?: number;
  /** Draw a head at the start too. */
  both?: boolean;
};

const arrowHead = (tip: Point, prev: Point, size: number): Point[] => {
  const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
  const spread = 0.5;
  return [
    [tip[0] - size * Math.cos(ang - spread), tip[1] - size * Math.sin(ang - spread)],
    tip,
    [tip[0] - size * Math.cos(ang + spread), tip[1] - size * Math.sin(ang + spread)],
  ];
};

/** Hand-drawn arrow, optionally curved. The shaft draws first, then the head. */
export const SketchArrow: React.FC<ArrowProps> = ({from, to, bend = 0, head = 22, both = false, ...rest}) => {
  const key = [from, to, bend, head, both].join(',');
  const build = useMemo(() => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const c: Point = [(from[0] + to[0]) / 2 - dy * bend, (from[1] + to[1]) / 2 + dx * bend];
    const pts = Array.from({length: 9}, (_, i) => quad(from, c, to, i / 8));
    return (g: RoughGenerator, o: Options) => {
      const out: Drawable[] = [];
      if (both) out.push(g.linearPath(arrowHead(from, quad(from, c, to, 0.06), head), {...o, roughness: 0.6}));
      out.push(bend === 0 ? g.line(from[0], from[1], to[0], to[1], o) : g.curve(pts, o));
      out.push(g.linearPath(arrowHead(to, quad(from, c, to, 0.94), head), {...o, roughness: 0.6}));
      return out;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return <RoughShape build={build} {...rest} />;
};

/** Loose underline, slightly wavy, for emphasis under text. */
export const SketchUnderline: React.FC<StrokeProps & {x: number; y: number; w: number; wave?: number}> = ({
  x,
  y,
  w,
  wave = 4,
  ...rest
}) => {
  const build = useMemo(
    () => (g: RoughGenerator, o: Options) =>
      g.curve(
        [
          [x, y + wave * 0.4],
          [x + w * 0.3, y - wave * 0.3],
          [x + w * 0.65, y + wave * 0.5],
          [x + w, y - wave * 0.6],
        ],
        o,
      ),
    [x, y, w, wave],
  );
  return <RoughShape roughness={0.8} {...rest} build={build} />;
};

/** A loop drawn around something, the "circle the important bit" gesture. */
export const SketchCircleMark: React.FC<StrokeProps & {cx: number; cy: number; w: number; h: number}> = ({cx, cy, w, h, ...rest}) => {
  const build = useMemo(
    () => (g: RoughGenerator, o: Options) => {
      const pts: Point[] = [];
      const turns = 1.12;
      for (let i = 0; i <= 28; i++) {
        const a = -Math.PI * 0.75 + (i / 28) * Math.PI * 2 * turns;
        const wob = 1 + 0.04 * Math.sin(i * 1.7);
        pts.push([cx + (w / 2) * Math.cos(a) * wob, cy + (h / 2) * Math.sin(a) * wob + i * 0.6]);
      }
      return g.curve(pts, o);
    },
    [cx, cy, w, h],
  );
  return <RoughShape doublePass={false} {...rest} build={build} />;
};

/** Tick mark. */
export const SketchCheck: React.FC<StrokeProps & {x: number; y: number; size?: number}> = ({x, y, size = 40, ...rest}) => (
  <SketchPolyline
    points={[
      [x, y + size * 0.5],
      [x + size * 0.35, y + size * 0.85],
      [x + size, y],
    ]}
    width={4.5}
    {...rest}
  />
);

/** Cross mark. */
export const SketchCross: React.FC<StrokeProps & {x: number; y: number; size?: number}> = ({x, y, size = 40, ...rest}) => {
  const build = useMemo(
    () => (g: RoughGenerator, o: Options) => [g.line(x, y, x + size, y + size, o), g.line(x + size, y, x, y + size, o)],
    [x, y, size],
  );
  return <RoughShape width={4.5} {...rest} build={build} />;
};
