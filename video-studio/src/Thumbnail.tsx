import React from 'react';
import {AbsoluteFill} from 'remotion';
import {CARD_SHADOW_LG, COLORS, FONT_FAMILY} from './theme';
import {OVERBOOKING_CURVE} from './data';

export const Thumbnail: React.FC = () => {
  const chartW = 720;
  const chartH = 440;
  const padL = 62;
  const padR = 26;
  const padT = 26;
  const padB = 46;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xOf = (k: number) => padL + (k / 14) * plotW;
  const yOf = (pct: number) => padT + plotH - (pct / 100) * plotH;

  const path = OVERBOOKING_CURVE.slice(0, 15)
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(pt.k).toFixed(1)} ${yOf(pt.overloadPct).toFixed(1)}`)
    .join(' ');

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        fontFamily: FONT_FAMILY,
        padding: '84px 96px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 60,
      }}
    >
      {/* Left Headline Column */}
      <div style={{flex: '1 1 820px', display: 'flex', flexDirection: 'column', gap: 28}}>
        <div
          style={{
            display: 'inline-block',
            alignSelf: 'flex-start',
            fontSize: 22,
            fontWeight: 800,
            color: COLORS.blue,
            backgroundColor: COLORS.blueSoft,
            padding: '10px 24px',
            borderRadius: 999,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}
        >
          Stanford Probability for AI
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: 88,
            fontWeight: 900,
            color: COLORS.text,
            letterSpacing: '-0.04em',
            lineHeight: 1.04,
          }}
        >
          The <span style={{color: COLORS.blue}}>SMS Paradox</span>:
          <br />
          Safe Clinic Overbooking
        </h1>

        <p
          style={{
            margin: 0,
            fontSize: 34,
            fontWeight: 600,
            color: COLORS.textMuted,
            lineHeight: 1.35,
          }}
        >
          Beta-Binomial &amp; Binomial Risk on <strong style={{color: COLORS.text}}>110,522 Appointments</strong>
        </p>

        <div style={{display: 'flex', gap: 20, marginTop: 10}}>
          <div
            style={{
              backgroundColor: COLORS.emeraldSoft,
              border: `2.5px solid ${COLORS.emerald}`,
              color: COLORS.emerald,
              padding: '14px 28px',
              borderRadius: 16,
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            ✓ +3 Slots = 2.53% Risk
          </div>
          <div
            style={{
              backgroundColor: COLORS.card,
              border: `2px solid ${COLORS.border}`,
              color: COLORS.text,
              padding: '14px 28px',
              borderRadius: 16,
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            0.01% Calibration Gap
          </div>
        </div>
      </div>

      {/* Right Visual Card: Overload Risk Curve */}
      <div
        style={{
          flex: '0 0 790px',
          backgroundColor: COLORS.card,
          border: `2px solid ${COLORS.border}`,
          borderRadius: 34,
          padding: '38px 34px 26px',
          boxShadow: CARD_SHADOW_LG,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, padding: '0 12px'}}>
          <div style={{fontSize: 26, fontWeight: 800, color: COLORS.text}}>Overload Risk Curve (N = 30)</div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              color: COLORS.emerald,
              backgroundColor: COLORS.emeraldSoft,
              padding: '6px 16px',
              borderRadius: 999,
            }}
          >
            &lt;5% Sweet Spot
          </div>
        </div>
        <svg width="100%" viewBox={`0 0 ${chartW} ${chartH}`}>
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={padL} x2={chartW - padR} y1={yOf(v)} y2={yOf(v)} stroke={COLORS.border} strokeWidth={1.8} />
              <text x={padL - 10} y={yOf(v) + 6} textAnchor="end" fontSize={18} fontWeight={700} fill={COLORS.textLight}>
                {v}%
              </text>
            </g>
          ))}

          {/* Safe zone band */}
          <rect x={padL} y={yOf(5)} width={plotW} height={yOf(0) - yOf(5)} fill={COLORS.emeraldSoft} opacity={0.85} />
          <line
            x1={padL}
            x2={chartW - padR}
            y1={yOf(5)}
            y2={yOf(5)}
            stroke={COLORS.red}
            strokeWidth={3.5}
            strokeDasharray="10 8"
          />

          <path d={path} fill="none" stroke={COLORS.red} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />

          {/* Sweet spot k=3 dot */}
          <circle cx={xOf(3)} cy={yOf(2.53)} r={24} fill={COLORS.emerald} opacity={0.25} />
          <circle cx={xOf(3)} cy={yOf(2.53)} r={12} fill={COLORS.emerald} stroke="#FFFFFF" strokeWidth={4} />
          <g transform={`translate(${xOf(3) + 22}, ${yOf(2.53) - 68})`}>
            <rect width={220} height={56} rx={14} fill={COLORS.emerald} />
            <text x={110} y={37} textAnchor="middle" fontSize={23} fontWeight={800} fill="#FFFFFF">
              k = 3 → 2.53%
            </text>
          </g>

          {/* Overload k=4 dot */}
          <circle cx={xOf(4)} cy={yOf(6.66)} r={9} fill={COLORS.red} stroke="#FFFFFF" strokeWidth={3} />

          {[0, 3, 6, 9, 12, 14].map((k) => (
            <text
              key={k}
              x={xOf(k)}
              y={chartH - 12}
              textAnchor="middle"
              fontSize={19}
              fontWeight={k === 3 ? 800 : 600}
              fill={k === 3 ? COLORS.emerald : COLORS.textLight}
            >
              +{k}
            </text>
          ))}
        </svg>
      </div>
    </AbsoluteFill>
  );
};
