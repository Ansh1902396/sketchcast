import React from 'react';
import {Highlighter, HandText, HandTitle, InkColor, measureText, SketchUnderline, writeTime} from '../../sketch';

export const SERIES = 'Agent Harness Anatomy';

/** Scene heading, then a highlighter swipe across it. */
export const Heading: React.FC<{text: string; at?: number; x?: number; y?: number; size?: number; marker?: InkColor}> = ({
  text,
  at = 0.3,
  x = 110,
  y = 90,
  size = 64,
  marker = 'yellowBg',
}) => {
  const w = measureText(text, size, 'title');
  return (
    <>
      <Highlighter x={x - 8} y={y + size * 0.78} w={w + 16} thickness={size * 0.42} color={marker} at={at + writeTime(text, 16)} dur={0.4} />
      <HandTitle text={text} x={x} y={y} size={size} at={at} speed={16} />
    </>
  );
};
export const headingTime = (text: string) => writeTime(text, 16) + 0.5;

/** Bullet: a small filled dot, then the line of text. */
export const Bullet: React.FC<{
  text: string;
  x: number;
  y: number;
  at: number;
  size?: number;
  color?: InkColor;
  dot?: InkColor;
  accent?: InkColor;
  width?: number;
  speed?: number;
}> = ({text, x, y, at, size = 40, color = 'ink', dot = 'blue', accent = 'blue', width, speed = 22}) => (
  <>
    <HandText text="•" x={x} y={y} size={size} color={dot} at={at} speed={30} />
    <HandText text={text} x={x + 34} y={y} at={at + 0.1} size={size} color={color} accent={accent} width={width} speed={speed} />
  </>
);

/** Opening card for an episode. */
export const TitleCard: React.FC<{num: string; title: string; subtitle: string}> = ({num, title, subtitle}) => {
  const tNum = 0.3;
  const tTitle = tNum + writeTime(num, 8) + 0.1;
  const tSub = tTitle + writeTime(title, 14) + 0.4;
  const tw = measureText(title, 104, 'title');
  return (
    <>
      <HandText text={SERIES.toUpperCase()} x={960} y={250} align="center" size={32} color="dim" letterSpacing={6} at={0.2} speed={40} font="note" />
      <HandTitle text={num} x={960} y={300} align="center" size={150} color="blue" at={tNum} speed={8} />
      <Highlighter x={960 - tw / 2 - 10} y={590} w={tw + 20} thickness={44} color="yellowBg" at={tTitle + writeTime(title, 14)} dur={0.5} />
      <HandTitle text={title} x={960} y={500} align="center" size={104} at={tTitle} speed={14} />
      <SketchUnderline x={960 - 260} y={660} w={520} at={tSub - 0.2} dur={0.4} color="faint" width={3} />
      <HandText text={subtitle} x={960} y={690} align="center" size={44} color="dim" at={tSub} speed={26} />
    </>
  );
};
export const titleCardDur = (num: string, title: string, subtitle: string) =>
  Math.ceil((0.3 + writeTime(num, 8) + 0.1 + writeTime(title, 14) + 0.4 + writeTime(subtitle, 26) + 2.2 + 0.9) * 10) / 10;

/** "Up next" teaser at the bottom-right of an episode's last scene. */
export const UpNext: React.FC<{text: string; at: number}> = ({text, at}) => (
  <HandText text={`Up next  →  **${text}**`} x={1830} y={960} align="right" size={40} color="dim" accent="blue" at={at} speed={26} />
);
