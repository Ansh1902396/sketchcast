import React from 'react';
import {AbsoluteFill} from 'remotion';
import {paper} from './theme';

export type CanvasProps = {
  children?: React.ReactNode;
  /** Show the dot grid (like Excalidraw's grid or an iPad notes app). */
  grid?: boolean;
  /** Horizontal camera offset in px. Moves the grid, so pans between scenes feel like an infinite canvas. */
  panX?: number;
  surface?: string;
  dot?: string;
};

/** The drawing surface: white paper with an optional dot grid. Put every sketch component inside it. */
export const Canvas: React.FC<CanvasProps> = ({children, grid = true, panX = 0, surface = paper.surface, dot = paper.dot}) => {
  const g = paper.grid;
  return (
    <AbsoluteFill style={{backgroundColor: surface, overflow: 'hidden'}}>
      {grid ? (
        <AbsoluteFill
          style={{
            backgroundImage: `radial-gradient(circle, ${dot} 1.6px, transparent 1.8px)`,
            backgroundSize: `${g}px ${g}px`,
            backgroundPosition: `${(((panX % g) + g) % g) + g / 2}px ${g / 2}px`,
          }}
        />
      ) : null}
      <AbsoluteFill>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
