import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CARD_SHADOW, COLORS, FONT_FAMILY} from '../theme';
import {Captions} from '../components/Captions';
import {CALIBRATION_BINS} from '../data';

export const Scene4Calibration: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const headerSpring = spring({frame, fps, config: {damping: 16, stiffness: 100}});
  const cardSpring = spring({frame: frame - 12, fps, config: {damping: 16, stiffness: 95}});
  const stat1Spring = spring({frame: frame - 42, fps, config: {damping: 14, stiffness: 120}});
  const stat2Spring = spring({frame: frame - 64, fps, config: {damping: 14, stiffness: 120}});
  const caveatSpring = spring({frame: frame - 125, fps, config: {damping: 16, stiffness: 100}});

  // SVG plot geometry
  const size = 540;
  const padL = 78;
  const padR = 30;
  const padT = 30;
  const padB = 64;
  const plotW = size - padL - padR;
  const plotH = size - padT - padB;
  const xOf = (v: number) => padL + (v / 42) * plotW;
  const yOf = (v: number) => padT + plotH - (v / 42) * plotH;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        fontFamily: FONT_FAMILY,
        padding: '60px 96px 120px',
      }}
    >
      {/* Header */}
      <div style={{opacity: headerSpring, transform: `translateY(${interpolate(headerSpring, [0, 1], [-24, 0])}px)`, marginBottom: 32}}>
        <div
          style={{
            display: 'inline-block',
            fontSize: 19,
            fontWeight: 700,
            color: COLORS.blue,
            backgroundColor: COLORS.blueSoft,
            padding: '7px 18px',
            borderRadius: 999,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            marginBottom: 12,
          }}
        >
          Opened Once at the End
        </div>
        <h2 style={{margin: 0, fontSize: 50, fontWeight: 800, color: COLORS.text, letterSpacing: '-0.03em'}}>
          Locked Test Set Calibration &amp; Honest Limits
        </h2>
      </div>

      {/* Main Content */}
      <div style={{display: 'flex', gap: 46, flex: 1, alignItems: 'center'}}>
        {/* Left: Reliability Calibration Plot */}
        <div
          style={{
            flex: '0 0 640px',
            backgroundColor: COLORS.card,
            border: `1.5px solid ${COLORS.border}`,
            borderRadius: 28,
            padding: '28px 32px',
            boxShadow: CARD_SHADOW,
            opacity: cardSpring,
            transform: `scale(${interpolate(cardSpring, [0, 1], [0.94, 1])})`,
          }}
        >
          <div style={{fontSize: 23, fontWeight: 700, color: COLORS.text, marginBottom: 6}}>
            Reliability Calibration (Predicted vs. Observed)
          </div>
          <svg width="100%" viewBox={`0 0 ${size} ${size}`}>
            {[0, 10, 20, 30, 40].map((v) => (
              <g key={v}>
                <line x1={padL} x2={size - padR} y1={yOf(v)} y2={yOf(v)} stroke={COLORS.border} strokeWidth={1.5} />
                <line x1={xOf(v)} x2={xOf(v)} y1={padT} y2={size - padB} stroke={COLORS.border} strokeWidth={1.5} />
                <text x={padL - 12} y={yOf(v) + 6} textAnchor="end" fontSize={17} fill={COLORS.textLight} fontWeight={600}>
                  {v}%
                </text>
                <text x={xOf(v)} y={size - padB + 26} textAnchor="middle" fontSize={17} fill={COLORS.textLight} fontWeight={600}>
                  {v}%
                </text>
              </g>
            ))}

            {/* 45° perfect calibration line */}
            <line
              x1={xOf(0)}
              y1={yOf(0)}
              x2={xOf(42)}
              y2={yOf(42)}
              stroke={COLORS.emerald}
              strokeWidth={4}
              strokeDasharray="10 8"
            />
            <text
              x={xOf(14)}
              y={yOf(17)}
              transform={`rotate(-45 ${xOf(14)} ${yOf(17)})`}
              fontSize={16}
              fontWeight={700}
              fill={COLORS.emerald}
            >
              Perfect Calibration (y = x)
            </text>

            {/* Axis Titles */}
            <text x={padL + plotW / 2} y={size - 12} textAnchor="middle" fontSize={19} fontWeight={700} fill={COLORS.textMuted}>
              Predicted No-Show (%)
            </text>
            <text
              x={22}
              y={padT + plotH / 2}
              textAnchor="middle"
              fontSize={19}
              fontWeight={700}
              fill={COLORS.textMuted}
              transform={`rotate(-90 22 ${padT + plotH / 2})`}
            >
              Observed No-Show (%)
            </text>

            {/* Animated calibration dots popping onto diagonal */}
            {CALIBRATION_BINS.map((bin, i) => {
              const s = spring({frame: frame - (30 + i * 16), fps, config: {damping: 11, stiffness: 160}});
              return (
                <g key={bin.label} transform={`translate(${xOf(bin.predicted)}, ${yOf(bin.observed)}) scale(${s})`}>
                  <circle r={16} fill={COLORS.blue} opacity={0.18} />
                  <circle r={9.5} fill={COLORS.blue} stroke="#FFFFFF" strokeWidth={3} />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Stat Cards + Honest Caveat */}
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: 26}}>
          <div
            style={{
              backgroundColor: COLORS.card,
              border: `1.5px solid ${COLORS.border}`,
              borderRadius: 24,
              padding: '34px 38px',
              boxShadow: CARD_SHADOW,
              opacity: stat1Spring,
              transform: `translateY(${interpolate(stat1Spring, [0, 1], [24, 0])}px)`,
            }}
          >
            <div style={{fontSize: 20, fontWeight: 700, color: COLORS.textLight, textTransform: 'uppercase'}}>
              Held-Out Evaluation
            </div>
            <div style={{fontSize: 72, fontWeight: 900, color: COLORS.text, letterSpacing: '-0.03em', marginTop: 4}}>
              22,105
            </div>
            <div style={{fontSize: 26, fontWeight: 700, color: COLORS.blue}}>Locked Test Rows</div>
          </div>

          <div
            style={{
              backgroundColor: COLORS.card,
              border: `2px solid ${COLORS.emerald}`,
              borderRadius: 24,
              padding: '34px 38px',
              boxShadow: CARD_SHADOW,
              opacity: stat2Spring,
              transform: `translateY(${interpolate(stat2Spring, [0, 1], [24, 0])}px)`,
            }}
          >
            <div style={{fontSize: 20, fontWeight: 700, color: COLORS.emerald, textTransform: 'uppercase'}}>
              Calibrated Model (Brier 0.14678)
            </div>
            <div style={{fontSize: 72, fontWeight: 900, color: COLORS.emerald, letterSpacing: '-0.03em', marginTop: 4}}>
              0.01%
            </div>
            <div style={{fontSize: 26, fontWeight: 700, color: COLORS.text}}>Avg Calibration Gap</div>
          </div>

          {/* Honest Caveat */}
          <div
            style={{
              backgroundColor: COLORS.amberSoft,
              border: `2px solid ${COLORS.amber}`,
              borderRadius: 20,
              padding: '22px 28px',
              opacity: caveatSpring,
              transform: `translateY(${interpolate(caveatSpring, [0, 1], [16, 0])}px)`,
              fontSize: 23,
              fontWeight: 700,
              color: '#92400E',
              lineHeight: 1.35,
            }}
          >
            ⚠ Caveat: Weather or transit shocks can break independence.
          </div>
        </div>
      </div>

      <Captions
        cues={[
          {start: 0, end: 145, text: 'On 22,105 locked test rows, every subgroup lands right on the calibration line (0.01% avg gap).'},
          {start: 145, end: 291, text: 'Real-world caveat: weather or transit shocks can break our independent-arrival assumption.'},
        ]}
      />
    </AbsoluteFill>
  );
};
