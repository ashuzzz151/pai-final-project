import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {COLORS, FONT_FAMILY} from '../theme';

export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

interface CaptionsProps {
  cues: CaptionCue[];
}

export const Captions: React.FC<CaptionsProps> = ({cues}) => {
  const frame = useCurrentFrame();
  const active = cues.find((c) => frame >= c.start && frame < c.end);
  if (!active) return null;

  const fadeIn = interpolate(frame, [active.start, active.start + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut = interpolate(frame, [active.end - 10, active.end], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacity = Math.min(fadeIn, fadeOut);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 44,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        opacity,
      }}
    >
      <div
        style={{
          fontFamily: FONT_FAMILY,
          fontSize: 28,
          fontWeight: 600,
          color: COLORS.text,
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          border: `1.5px solid ${COLORS.border}`,
          borderRadius: 999,
          padding: '12px 30px',
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
          letterSpacing: '-0.01em',
          maxWidth: 1500,
          textAlign: 'center',
        }}
      >
        {active.text}
      </div>
    </div>
  );
};
