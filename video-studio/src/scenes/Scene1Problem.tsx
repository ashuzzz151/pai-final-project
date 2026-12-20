import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CARD_SHADOW, COLORS, FONT_FAMILY} from '../theme';
import {Captions} from '../components/Captions';

const NO_SHOW_INDICES = new Set([4, 9, 13, 18, 22, 27]);

export const Scene1Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Header entrance
  const headerSpring = spring({frame, fps, config: {damping: 18, stiffness: 110}});
  const headerY = interpolate(headerSpring, [0, 1], [-30, 0]);

  // Counter rolling up to 20.2%
  const counterProgress = interpolate(frame, [18, 120], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const easedCounter = 1 - Math.pow(1 - counterProgress, 3);
  const displayPct = (easedCounter * 20.2).toFixed(1);

  // Subtle entrance for cards
  const leftCardSpring = spring({frame: frame - 8, fps, config: {damping: 16, stiffness: 100}});
  const rightCardSpring = spring({frame: frame - 18, fps, config: {damping: 16, stiffness: 100}});

  // Fade out 6 no-show slots between frames 135 and 220
  const noShowReveal = interpolate(frame, [135, 200], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Extra overbooked slots pop in starting at frame 245
  const extraPop1 = spring({frame: frame - 245, fps, config: {damping: 12, stiffness: 150}});
  const extraPop2 = spring({frame: frame - 260, fps, config: {damping: 12, stiffness: 150}});
  const extraPop3 = spring({frame: frame - 275, fps, config: {damping: 12, stiffness: 150}});
  const extraPop4 = spring({frame: frame - 290, fps, config: {damping: 12, stiffness: 150}});

  // Pulse coral red after extra bookings appear (frame 300+)
  const pulseActive = frame >= 295;
  const pulseWave = pulseActive ? 0.5 + 0.5 * Math.sin((frame - 295) * 0.25) : 0;

  // Transition header banner at end of Scene 1 (frames 340–450)
  const bannerSpring = spring({frame: frame - 340, fps, config: {damping: 16, stiffness: 110}});

  // Fade out whole scene slightly in last 12 frames
  const exitOpacity = interpolate(frame, [436, 450], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        fontFamily: FONT_FAMILY,
        padding: '64px 96px 120px',
        opacity: exitOpacity,
      }}
    >
      {/* Top Eyebrow & Title */}
      <div
        style={{
          transform: `translateY(${headerY}px)`,
          opacity: headerSpring,
          marginBottom: 42,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            fontSize: 20,
            fontWeight: 700,
            color: COLORS.blue,
            backgroundColor: COLORS.blueSoft,
            padding: '8px 18px',
            borderRadius: 999,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            marginBottom: 14,
          }}
        >
          Stanford Probability for AI · Final Project
        </div>
        <h1
          style={{
            margin: 0,
            fontSize: 54,
            fontWeight: 800,
            color: COLORS.text,
            letterSpacing: '-0.03em',
            lineHeight: 1.1,
          }}
        >
          Missed Appointments &amp; Safe Clinic Overbooking
        </h1>
        <div style={{fontSize: 24, color: COLORS.textMuted, marginTop: 8, fontWeight: 500}}>
          Ashutosh Kumar · 110,522 Real Medical Appointments
        </div>
      </div>

      {/* Main Two-Column Content */}
      <div style={{display: 'flex', gap: 40, flex: 1, alignItems: 'center'}}>
        {/* Left: Giant 20.2% Counter Card */}
        <div
          style={{
            flex: '0 0 560px',
            backgroundColor: COLORS.card,
            border: `1.5px solid ${COLORS.border}`,
            borderRadius: 28,
            padding: '54px 48px',
            boxShadow: CARD_SHADOW,
            transform: `scale(${interpolate(leftCardSpring, [0, 1], [0.92, 1])})`,
            opacity: leftCardSpring,
          }}
        >
          <div style={{fontSize: 22, fontWeight: 600, color: COLORS.textLight, marginBottom: 12}}>
            OVERALL NO-SHOW RATE
          </div>
          <div
            style={{
              fontSize: 138,
              fontWeight: 800,
              color: COLORS.text,
              letterSpacing: '-0.04em',
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {displayPct}
            <span style={{color: COLORS.blue}}>%</span>
          </div>
          <div
            style={{
              marginTop: 22,
              fontSize: 28,
              fontWeight: 600,
              color: COLORS.textMuted,
              lineHeight: 1.35,
            }}
          >
            1 in 5 appointments end in a no-show.
          </div>

          <div
            style={{
              marginTop: 32,
              padding: '16px 20px',
              borderRadius: 16,
              backgroundColor: pulseActive ? COLORS.redSoft : COLORS.cardAlt,
              border: `1.5px solid ${pulseActive ? COLORS.red : COLORS.border}`,
              fontSize: 21,
              fontWeight: 600,
              color: pulseActive ? COLORS.red : COLORS.textMuted,
            }}
          >
            {pulseActive
              ? 'Overbook too aggressively → waiting-room overload!'
              : 'Empty slots waste doctors’ time—so clinics overbook.'}
          </div>
        </div>

        {/* Right: 30-Slot Clinic Grid Card */}
        <div
          style={{
            flex: 1,
            backgroundColor: COLORS.card,
            border: `1.5px solid ${pulseActive ? COLORS.red : COLORS.border}`,
            borderRadius: 28,
            padding: '40px 44px',
            boxShadow: pulseActive
              ? `0 20px 50px rgba(239, 68, 68, ${0.12 + pulseWave * 0.14})`
              : CARD_SHADOW,
            transform: `scale(${interpolate(rightCardSpring, [0, 1], [0.92, 1])})`,
            opacity: rightCardSpring,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 24,
            }}
          >
            <div style={{fontSize: 24, fontWeight: 700, color: COLORS.text}}>
              Clinic Capacity: 30 Slots
            </div>
            <div
              style={{
                fontSize: 19,
                fontWeight: 700,
                padding: '6px 14px',
                borderRadius: 999,
                backgroundColor: pulseActive ? COLORS.redSoft : COLORS.emeraldSoft,
                color: pulseActive ? COLORS.red : COLORS.emerald,
              }}
            >
              {pulseActive ? '34 Booked (+4 Overload!)' : noShowReveal > 0.4 ? '6 No-Shows (Gray)' : '30 Scheduled'}
            </div>
          </div>

          {/* 6x5 grid = 30 slots */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              gap: 14,
            }}
          >
            {Array.from({length: 30}, (_, i) => {
              const isNoShow = NO_SHOW_INDICES.has(i);
              const bg = isNoShow && noShowReveal > 0.05 ? '#E2E8F0' : COLORS.blueSoft;
              const border = isNoShow && noShowReveal > 0.05 ? '#CBD5E1' : '#93C5FD';
              const textColor = isNoShow && noShowReveal > 0.05 ? '#94A3B8' : COLORS.blue;
              const slotOpacity = isNoShow ? interpolate(noShowReveal, [0, 1], [1, 0.48]) : 1;

              return (
                <div
                  key={i}
                  style={{
                    height: 62,
                    borderRadius: 12,
                    backgroundColor: bg,
                    border: `2px solid ${border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 19,
                    fontWeight: 700,
                    color: textColor,
                    opacity: slotOpacity,
                    textDecoration: isNoShow && noShowReveal > 0.5 ? 'line-through' : 'none',
                  }}
                >
                  {isNoShow && noShowReveal > 0.5 ? 'MISS' : `#${i + 1}`}
                </div>
              );
            })}
          </div>

          {/* Extra Overbooked Slots Row */}
          <div
            style={{
              marginTop: 22,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              minHeight: 62,
            }}
          >
            <div style={{fontSize: 18, fontWeight: 700, color: COLORS.textLight, marginRight: 6}}>
              EXTRA:
            </div>
            {[
              {label: '+1', s: extraPop1},
              {label: '+2', s: extraPop2},
              {label: '+3', s: extraPop3},
              {label: '+4', s: extraPop4},
            ].map((item, idx) => {
              const scale = interpolate(item.s, [0, 1], [0.2, 1]);
              const isOverload = idx === 3;
              return (
                <div
                  key={item.label}
                  style={{
                    width: 112,
                    height: 58,
                    borderRadius: 12,
                    backgroundColor: isOverload ? COLORS.red : COLORS.redSoft,
                    border: `2px solid ${COLORS.red}`,
                    color: isOverload ? '#FFFFFF' : COLORS.red,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                    fontWeight: 800,
                    opacity: item.s,
                    transform: `scale(${scale * (pulseActive && isOverload ? 1 + pulseWave * 0.08 : 1)})`,
                    boxShadow:
                      pulseActive && isOverload
                        ? `0 0 ${12 + pulseWave * 18}px rgba(239, 68, 68, 0.55)`
                        : 'none',
                  }}
                >
                  {item.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Smooth Transition Banner at bottom of content */}
      {frame >= 335 && (
        <div
          style={{
            position: 'absolute',
            top: 40,
            right: 96,
            opacity: bannerSpring,
            transform: `translateX(${interpolate(bannerSpring, [0, 1], [40, 0])}px)`,
            backgroundColor: COLORS.text,
            color: '#FFFFFF',
            padding: '12px 24px',
            borderRadius: 999,
            fontSize: 19,
            fontWeight: 700,
          }}
        >
          How many extra slots are actually safe? &rarr;
        </div>
      )}

      <Captions
        cues={[
          {start: 0, end: 150, text: '1 in 5 medical appointments—20.2%—end in a no-show.'},
          {start: 150, end: 300, text: 'Clinics overbook to fill empty slots… but too many extra bookings overload the waiting room.'},
          {start: 300, end: 450, text: 'Missed Appointments & Safe Clinic Overbooking — Ashutosh Kumar.'},
        ]}
      />
    </AbsoluteFill>
  );
};
