import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CARD_SHADOW_LG, COLORS, FONT_FAMILY} from '../theme';
import {Captions} from '../components/Captions';
import {OVERBOOKING_CURVE} from '../data';

export const Scene3Simulator: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const browserSpring = spring({frame, fps, config: {damping: 16, stiffness: 100}});

  // Curve draw-in progress
  const drawProgress = interpolate(frame, [20, 110], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Animated cursor moves to button and clicks at frame 175
  const cursorMove = spring({frame: frame - 105, fps, config: {damping: 18, stiffness: 80}});
  const isClicked = frame >= 175;
  const clickRipple = spring({frame: frame - 175, fps, config: {damping: 14, stiffness: 120}});
  const snapSpring = spring({frame: frame - 178, fps, config: {damping: 14, stiffness: 130}});

  // Button press scale
  const buttonPress =
    frame >= 170 && frame <= 186
      ? interpolate(frame, [170, 176, 186], [1, 0.94, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : 1;

  // Interpolate highlighted k from 4 -> 3 smoothly after click
  const activeKFloat = interpolate(snapSpring, [0, 1], [4, 3]);
  const activeOverloadPct = interpolate(snapSpring, [0, 1], [6.66, 2.53]);
  const activeEmptySlots = interpolate(snapSpring, [0, 1], [2.96, 3.69]);
  const isSafe = isClicked && snapSpring > 0.35;

  // Exit fade
  const exitOpacity = interpolate(frame, [316, 330], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // SVG chart dimensions
  const chartW = 1040;
  const chartH = 440;
  const padL = 78;
  const padR = 36;
  const padT = 34;
  const padB = 56;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xOf = (k: number) => padL + (k / 16) * plotW;
  const yOf = (pct: number) => padT + plotH - (pct / 100) * plotH;

  const fullPath = OVERBOOKING_CURVE.map(
    (pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.k).toFixed(1)} ${yOf(pt.overloadPct).toFixed(1)}`,
  ).join(' ');

  const dotX = xOf(activeKFloat);
  const dotY = yOf(activeOverloadPct);

  // Cursor path (start bottom-right, travel to the "Set k to Safe Sweet Spot (+3 slots)" button)
  const cursorX = interpolate(cursorMove, [0, 1], [1100, 290]);
  const cursorY = interpolate(cursorMove, [0, 1], [460, 232]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        fontFamily: FONT_FAMILY,
        padding: '54px 86px 120px',
        opacity: exitOpacity,
      }}
    >
      {/* Top Heading */}
      <div style={{marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end'}}>
        <div>
          <div
            style={{
              display: 'inline-block',
              fontSize: 18,
              fontWeight: 700,
              color: COLORS.emerald,
              backgroundColor: COLORS.emeraldSoft,
              padding: '6px 16px',
              borderRadius: 999,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              marginBottom: 10,
            }}
          >
            Interactive Overbooking Simulator
          </div>
          <h2 style={{margin: 0, fontSize: 46, fontWeight: 800, color: COLORS.text, letterSpacing: '-0.03em'}}>
            Finding the &lt;5% Overload Sweet Spot
          </h2>
        </div>
        <div style={{fontSize: 22, fontWeight: 600, color: COLORS.textMuted}}>
          Capacity N = 30 · No-Show p = 20.2%
        </div>
      </div>

      {/* Browser Mockup */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          backgroundColor: COLORS.card,
          border: `1.5px solid ${COLORS.border}`,
          borderRadius: 24,
          boxShadow: CARD_SHADOW_LG,
          overflow: 'hidden',
          transform: `scale(${interpolate(browserSpring, [0, 1], [0.95, 1])})`,
          opacity: browserSpring,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Browser Chrome Bar */}
        <div
          style={{
            height: 52,
            backgroundColor: COLORS.cardAlt,
            borderBottom: `1.5px solid ${COLORS.border}`,
            display: 'flex',
            alignItems: 'center',
            padding: '0 22px',
            gap: 10,
          }}
        >
          <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#F87171'}} />
          <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FBBF24'}} />
          <span style={{width: 14, height: 14, borderRadius: '50%', backgroundColor: '#34D399'}} />
          <div
            style={{
              marginLeft: 20,
              backgroundColor: '#FFFFFF',
              border: `1px solid ${COLORS.border}`,
              borderRadius: 999,
              padding: '5px 20px',
              fontSize: 16,
              color: COLORS.textLight,
              fontWeight: 500,
            }}
          >
            clinic-overbooking-simulator.local
          </div>
        </div>

        {/* Browser Body */}
        <div style={{flex: 1, display: 'flex', padding: '30px 38px', gap: 36}}>
          {/* Left Controls Column */}
          <div style={{flex: '0 0 470px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between'}}>
            <div>
              {/* Button to click */}
              <div style={{position: 'relative'}}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '100%',
                    padding: '18px 24px',
                    borderRadius: 16,
                    backgroundColor: isSafe ? COLORS.emerald : COLORS.blue,
                    color: '#FFFFFF',
                    fontSize: 22,
                    fontWeight: 800,
                    transform: `scale(${buttonPress})`,
                    boxShadow: isSafe
                      ? '0 10px 26px rgba(16, 185, 129, 0.30)'
                      : '0 10px 26px rgba(37, 99, 235, 0.25)',
                  }}
                >
                  Set k to Safe Sweet Spot (+3 slots)
                </div>

                {/* Click Ripple */}
                {isClicked && clickRipple < 0.99 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      width: 240 * clickRipple,
                      height: 240 * clickRipple,
                      marginLeft: -120 * clickRipple,
                      marginTop: -120 * clickRipple,
                      borderRadius: '50%',
                      border: `4px solid ${COLORS.emerald}`,
                      opacity: 1 - clickRipple,
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </div>

              {/* Status Badge */}
              <div
                style={{
                  marginTop: 22,
                  padding: '16px 20px',
                  borderRadius: 14,
                  backgroundColor: isSafe ? COLORS.emeraldSoft : COLORS.redSoft,
                  border: `2px solid ${isSafe ? COLORS.emerald : COLORS.red}`,
                  color: isSafe ? COLORS.emerald : COLORS.red,
                  fontSize: 22,
                  fontWeight: 800,
                  textAlign: 'center',
                }}
              >
                {isSafe
                  ? '✓ SAFE ZONE: 2.53% (< 5% limit)'
                  : '⚠ WARNING: 6.66% Overload Risk (≥ 5%)'}
              </div>
            </div>

            {/* KPI Cards */}
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16}}>
              <div
                style={{
                  backgroundColor: COLORS.bg,
                  border: `1.5px solid ${COLORS.border}`,
                  borderRadius: 16,
                  padding: '18px 20px',
                }}
              >
                <div style={{fontSize: 16, fontWeight: 700, color: COLORS.textLight}}>EXTRA SLOTS (k)</div>
                <div style={{fontSize: 44, fontWeight: 800, color: isSafe ? COLORS.emerald : COLORS.red, marginTop: 4}}>
                  +{Math.round(activeKFloat)}
                </div>
                <div style={{fontSize: 16, color: COLORS.textMuted}}>Book {30 + Math.round(activeKFloat)} total</div>
              </div>
              <div
                style={{
                  backgroundColor: COLORS.bg,
                  border: `1.5px solid ${COLORS.border}`,
                  borderRadius: 16,
                  padding: '18px 20px',
                }}
              >
                <div style={{fontSize: 16, fontWeight: 700, color: COLORS.textLight}}>OVERLOAD RISK</div>
                <div style={{fontSize: 44, fontWeight: 800, color: isSafe ? COLORS.emerald : COLORS.red, marginTop: 4}}>
                  {activeOverloadPct.toFixed(2)}%
                </div>
                <div style={{fontSize: 16, color: COLORS.textMuted}}>P(arrivals &gt; 30)</div>
              </div>
              <div
                style={{
                  gridColumn: '1 / -1',
                  backgroundColor: COLORS.bg,
                  border: `1.5px solid ${COLORS.border}`,
                  borderRadius: 16,
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{fontSize: 18, fontWeight: 700, color: COLORS.textMuted}}>Expected Empty Slots</span>
                <span style={{fontSize: 30, fontWeight: 800, color: COLORS.blue}}>
                  {activeEmptySlots.toFixed(2)} slots/session
                </span>
              </div>
            </div>
          </div>

          {/* Right: Binomial Overload Risk Curve */}
          <div
            style={{
              flex: 1,
              backgroundColor: COLORS.bg,
              border: `1.5px solid ${COLORS.border}`,
              borderRadius: 20,
              padding: '16px 16px 8px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{fontSize: 20, fontWeight: 700, color: COLORS.text, marginLeft: 16, marginBottom: 4}}>
              Binomial Overload Risk Curve (k = 0 to 16)
            </div>
            <svg width="100%" viewBox={`0 0 ${chartW} ${chartH}`} style={{flex: 1}}>
              {/* Grid lines */}
              {[0, 25, 50, 75, 100].map((v) => (
                <g key={v}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={yOf(v)}
                    y2={yOf(v)}
                    stroke={COLORS.border}
                    strokeWidth={1.5}
                  />
                  <text
                    x={padL - 12}
                    y={yOf(v) + 6}
                    textAnchor="end"
                    fontSize={18}
                    fontWeight={600}
                    fill={COLORS.textLight}
                  >
                    {v}%
                  </text>
                </g>
              ))}

              {/* Safe zone shading below 5% */}
              <rect
                x={padL}
                y={yOf(5)}
                width={plotW}
                height={yOf(0) - yOf(5)}
                fill={COLORS.emeraldSoft}
                opacity={0.75}
              />

              {/* 5% dashed red threshold line */}
              <line
                x1={padL}
                x2={chartW - padR}
                y1={yOf(5)}
                y2={yOf(5)}
                stroke={COLORS.red}
                strokeWidth={3}
                strokeDasharray="10 8"
              />
              <text
                x={chartW - padR - 6}
                y={yOf(5) - 10}
                textAnchor="end"
                fontSize={19}
                fontWeight={800}
                fill={COLORS.red}
              >
                5% Safety Limit
              </text>

              {/* X-axis ticks */}
              {[0, 2, 3, 4, 6, 8, 10, 12, 14, 16].map((k) => (
                <text
                  key={k}
                  x={xOf(k)}
                  y={chartH - 18}
                  textAnchor="middle"
                  fontSize={18}
                  fontWeight={k === 3 ? 800 : 600}
                  fill={k === 3 ? COLORS.emerald : COLORS.textLight}
                >
                  {k}
                </text>
              ))}

              {/* Overload Risk Curve */}
              <path
                d={fullPath}
                fill="none"
                stroke={COLORS.red}
                strokeWidth={5}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                strokeDasharray={`${drawProgress * 100} 100`}
              />

              {/* Highlighted Dot snapping k=4 -> k=3 */}
              {drawProgress > 0.3 && (
                <g>
                  <line
                    x1={dotX}
                    x2={dotX}
                    y1={yOf(0)}
                    y2={dotY}
                    stroke={isSafe ? COLORS.emerald : COLORS.red}
                    strokeWidth={2.5}
                    strokeDasharray="6 5"
                  />
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r={18}
                    fill={isSafe ? COLORS.emerald : COLORS.red}
                    opacity={0.22}
                  />
                  <circle
                    cx={dotX}
                    cy={dotY}
                    r={10}
                    fill={isSafe ? COLORS.emerald : COLORS.red}
                    stroke="#FFFFFF"
                    strokeWidth={4}
                  />
                  {/* Floating Callout Label */}
                  <g transform={`translate(${dotX + 20}, ${dotY - 56})`}>
                    <rect
                      x={0}
                      y={0}
                      width={235}
                      height={54}
                      rx={12}
                      fill={isSafe ? COLORS.emerald : COLORS.red}
                    />
                    <text x={117} y={35} textAnchor="middle" fontSize={21} fontWeight={800} fill="#FFFFFF">
                      k={Math.round(activeKFloat)} → {activeOverloadPct.toFixed(2)}%
                    </text>
                  </g>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* Animated Cursor */}
        {frame >= 100 && frame <= 260 && (
          <svg
            width={40}
            height={40}
            viewBox="0 0 24 24"
            style={{
              position: 'absolute',
              left: cursorX,
              top: cursorY,
              pointerEvents: 'none',
              filter: 'drop-shadow(0 4px 8px rgba(15,23,42,0.28))',
              transform: `scale(${frame >= 172 && frame <= 182 ? 0.85 : 1})`,
            }}
          >
            <path
              d="M4 2 L20 12 L12.5 13.5 L9.5 21 Z"
              fill={COLORS.text}
              stroke="#FFFFFF"
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>

      <Captions
        cues={[
          {start: 0, end: 170, text: 'At +4 extra slots, overload risk jumps to 6.66%—above our 5% safety limit.'},
          {start: 170, end: 330, text: 'Snapping to +3 extra slots keeps overload risk at just 2.53% (safe sweet spot).'},
        ]}
      />
    </AbsoluteFill>
  );
};
