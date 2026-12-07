import React, {useMemo} from 'react';
import type {Drawable, Options} from 'roughjs/bin/core';
import type {RoughGenerator} from 'roughjs/bin/generator';
import {Point, RoughShape, StrokeProps} from './Rough';

type Draw = (g: RoughGenerator, o: Options, P: (u: number, v: number) => Point, s: (n: number) => number) => Drawable[];

const gearPoints = (P: (u: number, v: number) => Point): Point[] => {
  const pts: Point[] = [];
  const teeth = 8;
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2;
    const r = i % 4 < 2 ? 40 : 30;
    pts.push(P(50 + r * Math.cos(a), 50 + r * Math.sin(a)));
  }
  return pts;
};

/**
 * Icon drawings on a 100x100 grid. `P(u, v)` maps grid units to canvas pixels
 * and `s(n)` scales a length, so every icon can be drawn at any size.
 */
const ICONS = {
  person: (g, o, P, s) => [
    g.circle(...P(50, 28), s(30), o),
    g.curve([P(18, 92), P(22, 64), P(50, 52), P(78, 64), P(82, 92)], o),
  ],
  robot: (g, o, P, s) => [
    g.rectangle(...P(20, 32), s(60), s(48), o),
    g.line(...P(50, 32), ...P(50, 16), o),
    g.circle(...P(50, 12), s(9), o),
    g.circle(...P(37, 52), s(12), o),
    g.circle(...P(63, 52), s(12), o),
    g.line(...P(38, 68), ...P(62, 68), o),
    g.line(...P(12, 48), ...P(12, 64), o),
    g.line(...P(88, 48), ...P(88, 64), o),
  ],
  chip: (g, o, P, s) => {
    const out: Drawable[] = [g.rectangle(...P(24, 24), s(52), s(52), o), g.rectangle(...P(38, 38), s(24), s(24), o)];
    for (const k of [34, 50, 66]) {
      out.push(g.line(...P(k, 24), ...P(k, 10), o), g.line(...P(k, 76), ...P(k, 90), o));
      out.push(g.line(...P(24, k), ...P(10, k), o), g.line(...P(76, k), ...P(90, k), o));
    }
    return out;
  },
  terminal: (g, o, P, s) => [
    g.rectangle(...P(6, 14), s(88), s(72), o),
    g.line(...P(6, 28), ...P(94, 28), o),
    g.linearPath([P(20, 44), P(33, 55), P(20, 66)], o),
    g.line(...P(40, 67), ...P(60, 67), o),
  ],
  file: (g, o, P) => [
    g.linearPath([P(62, 8), P(22, 8), P(22, 92), P(80, 92), P(80, 26), P(62, 8), P(62, 26), P(80, 26)], o),
    g.line(...P(32, 46), ...P(70, 46), o),
    g.line(...P(32, 60), ...P(70, 60), o),
    g.line(...P(32, 74), ...P(58, 74), o),
  ],
  folder: (g, o, P) => [g.polygon([P(6, 22), P(38, 22), P(46, 32), P(94, 32), P(94, 84), P(6, 84)], o)],
  gear: (g, o, P, s) => [g.polygon(gearPoints(P), o), g.circle(...P(50, 50), s(24), o)],
  lock: (g, o, P, s) => [
    g.rectangle(...P(22, 44), s(56), s(44), o),
    g.curve([P(32, 44), P(32, 24), P(50, 12), P(68, 24), P(68, 44)], o),
    g.circle(...P(50, 62), s(10), o),
    g.line(...P(50, 66), ...P(50, 76), o),
  ],
  shield: (g, o, P) => [
    g.curve([P(50, 8), P(70, 18), P(86, 20), P(84, 52), P(68, 78), P(50, 92)], o),
    g.curve([P(50, 8), P(30, 18), P(14, 20), P(16, 52), P(32, 78), P(50, 92)], o),
    g.linearPath([P(34, 50), P(46, 62), P(68, 38)], o),
  ],
  globe: (g, o, P, s) => [
    g.circle(...P(50, 50), s(80), o),
    g.ellipse(...P(50, 50), s(36), s(80), o),
    g.line(...P(10, 50), ...P(90, 50), o),
    g.curve([P(18, 30), P(50, 36), P(82, 30)], o),
    g.curve([P(18, 70), P(50, 64), P(82, 70)], o),
  ],
  search: (g, o, P, s) => [g.circle(...P(42, 42), s(48), o), g.line(...P(60, 60), ...P(88, 88), {...o, strokeWidth: (o.strokeWidth ?? 4) * 1.5})],
  database: (g, o, P, s) => [
    g.ellipse(...P(50, 20), s(70), s(20), o),
    g.line(...P(15, 20), ...P(15, 80), o),
    g.line(...P(85, 20), ...P(85, 80), o),
    g.arc(...P(50, 50), s(70), s(20), 0, Math.PI, false, o),
    g.arc(...P(50, 80), s(70), s(20), 0, Math.PI, false, o),
  ],
  chat: (g, o, P) => [
    g.polygon([P(8, 14), P(92, 14), P(92, 66), P(46, 66), P(28, 86), P(30, 66), P(8, 66)], o),
    g.line(...P(22, 32), ...P(78, 32), o),
    g.line(...P(22, 48), ...P(62, 48), o),
  ],
  plug: (g, o, P, s) => [
    g.rectangle(...P(28, 30), s(44), s(34), o),
    g.line(...P(40, 30), ...P(40, 12), o),
    g.line(...P(60, 30), ...P(60, 12), o),
    g.curve([P(50, 64), P(50, 78), P(36, 86), P(22, 92)], o),
  ],
  book: (g, o, P) => [
    g.polygon([P(50, 22), P(50, 88), P(10, 80), P(10, 14)], o),
    g.polygon([P(50, 22), P(50, 88), P(90, 80), P(90, 14)], o),
    g.line(...P(20, 34), ...P(40, 38), o),
    g.line(...P(60, 38), ...P(80, 34), o),
    g.line(...P(20, 50), ...P(40, 54), o),
  ],
  clock: (g, o, P, s) => [g.circle(...P(50, 50), s(80), o), g.linearPath([P(50, 24), P(50, 50), P(68, 60)], o)],
  bolt: (g, o, P) => [g.polygon([P(58, 6), P(24, 56), P(48, 56), P(40, 94), P(78, 40), P(54, 40)], o)],
  scissors: (g, o, P, s) => [
    g.circle(...P(26, 74), s(24), o),
    g.circle(...P(74, 74), s(24), o),
    g.line(...P(34, 64), ...P(76, 10), o),
    g.line(...P(66, 64), ...P(24, 10), o),
  ],
  sparkle: (g, o, P) => [
    g.curve([P(50, 6), P(56, 42), P(94, 50)], o),
    g.curve([P(94, 50), P(56, 58), P(50, 94)], o),
    g.curve([P(50, 94), P(44, 58), P(6, 50)], o),
    g.curve([P(6, 50), P(44, 42), P(50, 6)], o),
  ],
} satisfies Record<string, Draw>;

export type IconName = keyof typeof ICONS;
export const iconNames = Object.keys(ICONS) as IconName[];

export type SketchIconProps = StrokeProps & {
  name: IconName;
  /** Centre of the icon. */
  x: number;
  y: number;
  size?: number;
};

/** Hand-drawn icon from the built-in set. Draws on like any other stroke. */
export const SketchIcon: React.FC<SketchIconProps> = ({name, x, y, size = 90, width, ...rest}) => {
  const build = useMemo(() => {
    const k = size / 100;
    const P = (u: number, v: number): Point => [x - size / 2 + u * k, y - size / 2 + v * k];
    const s = (n: number) => n * k;
    return (g: RoughGenerator, o: Options) => ICONS[name](g, o, P, s);
  }, [name, x, y, size]);
  return <RoughShape build={build} width={width ?? Math.max(2.2, size / 32)} roughness={1} dur={1} {...rest} />;
};
