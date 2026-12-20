import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CARD_SHADOW, COLORS, FONT_FAMILY} from '../theme';
import {Captions} from '../components/Captions';
import {SAME_DAY_WALKIN, STRATIFIED_BUCKETS, UNSTRATIFIED_SMS} from '../data';

export const Scene2Paradox: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // Phase A (0–250): Unstratified SMS trap
  // Phase B (250–690): Reveal Simpson's Paradox (slide out 0-day walk-ins + 3 multi-day buckets)
  const revealSpring = spring({frame: frame - 245, fps, config: {damping: 18, stiffness: 90}});

  // Unstratified bar animations
  const bar0Spring = spring({frame: frame - 18, fps, config: {damping: 16, stiffness: 95}});
  const bar1Spring = spring({frame: frame - 36, fps, config: {damping: 16, stiffness: 95}});
  const badgeSpring = spring({frame: frame - 95, fps, config: {damping: 12, stiffness: 150}});

  // Phase B animations
  const walkInSlide = spring({frame: frame - 295, fps, config: {damping: 16, stiffness: 95}});
  const bucketsSpring = spring({frame: frame - 355, fps, config: {damping: 16, stiffness: 90}});
  const smsDropProgress = interpolate(frame, [420, 520], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pillSpring = spring({frame: frame - 555, fps, config: {damping: 14, stiffness: 120}});

  const exitOpacity = interpolate(frame, [675, 690], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const phaseAOpacity = interpolate(revealSpring, [0, 0.7], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const phaseBOpacity = interpolate(revealSpring, [0.2, 1], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        fontFamily: FONT_FAMILY,
        padding: '60px 96px 120px',
        opacity: exitOpacity,
      }}
    >
      {/* Header */}
      <div style={{marginBottom: 34}}>
        <div
          style={{
            display: 'inline-block',
            fontSize: 19,
            fontWeight: 700,
            color: revealSpring > 0.3 ? COLORS.blue : COLORS.red,
            backgroundColor: revealSpring > 0.3 ? COLORS.blueSoft : COLORS.redSoft,
            padding: '7px 18px',
            borderRadius: 999,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            marginBottom: 12,
          }}
        >
          {revealSpring > 0.3 ? "Simpson's Paradox Revealed" : 'The Naive Trap'}
        </div>
        <h2
          style={{
            margin: 0,
            fontSize: 50,
            fontWeight: 800,
            color: COLORS.text,
            letterSpacing: '-0.03em',
          }}
        >
          {revealSpring > 0.3
            ? 'Condition on Lead Time: SMS Helps Every Multi-Day Bucket'
            : 'Do SMS Reminders Actually Reduce No-Shows?'}
        </h2>
      </div>

      {/* Phase A: Unstratified Bar Chart */}
      {phaseAOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            top: 215,
            left: 96,
            right: 96,
            bottom: 130,
            opacity: phaseAOpacity,
            transform: `translateX(${interpolate(revealSpring, [0, 1], [0, -120])}px)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: '100%',
              backgroundColor: COLORS.card,
              border: `1.5px solid ${COLORS.border}`,
              borderRadius: 28,
              padding: '48px 68px',
              boxShadow: CARD_SHADOW,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 60,
            }}
          >
            {/* Bars */}
            <div style={{flex: 1, display: 'flex', alignItems: 'flex-end', gap: 72, height: 420}}>
              {UNSTRATIFIED_SMS.map((item, idx) => {
                const s = idx === 0 ? bar0Spring : bar1Spring;
                const barH = (item.pct / 35) * 330 * s;
                const isSms = idx === 1;
                return (
                  <div
                    key={item.label}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      height: '100%',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 48,
                        fontWeight: 800,
                        color: isSms ? COLORS.red : COLORS.text,
                        marginBottom: 12,
                        opacity: s,
                      }}
                    >
                      {(item.pct * s).toFixed(1)}%
                    </div>
                    <div
                      style={{
                        width: 190,
                        height: barH,
                        backgroundColor: isSms ? COLORS.red : COLORS.slateBar,
                        borderRadius: '18px 18px 6px 6px',
                        boxShadow: isSms ? '0 12px 30px rgba(239,68,68,0.28)' : 'none',
                      }}
                    />
                    <div style={{fontSize: 26, fontWeight: 700, color: COLORS.text, marginTop: 18}}>
                      {item.label}
                    </div>
                    <div style={{fontSize: 19, color: COLORS.textLight, marginTop: 4}}>
                      n = {item.n}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sharp Red Callout Badge */}
            <div
              style={{
                flex: '0 0 430px',
                transform: `scale(${interpolate(badgeSpring, [0, 1], [0.75, 1])}) rotate(${interpolate(badgeSpring, [0, 1], [-4, -1.5])}deg)`,
                opacity: badgeSpring,
                backgroundColor: COLORS.redSoft,
                border: `3px solid ${COLORS.red}`,
                borderRadius: 24,
                padding: '32px 34px',
                boxShadow: '0 18px 40px rgba(239, 68, 68, 0.16)',
              }}
            >
              <div style={{fontSize: 42, fontWeight: 900, color: COLORS.red, lineHeight: 1.15}}>
                SMS makes it WORSE?!
              </div>
              <div style={{fontSize: 22, fontWeight: 600, color: COLORS.text, marginTop: 14, lineHeight: 1.4}}>
                At first glance, no-shows jump from <strong>16.7%</strong> to <strong>27.6%</strong>.
                Wait—something is hidden in the data.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Phase B: Simpson's Paradox Reveal */}
      {phaseBOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            top: 215,
            left: 96,
            right: 96,
            bottom: 130,
            opacity: phaseBOpacity,
            display: 'flex',
            flexDirection: 'column',
            gap: 28,
          }}
        >
          <div style={{display: 'flex', gap: 36, flex: 1, alignItems: 'stretch'}}>
            {/* Left: Slide-out 0-day Walk-Ins */}
            <div
              style={{
                flex: '0 0 420px',
                backgroundColor: COLORS.card,
                border: `2px dashed ${COLORS.borderStrong}`,
                borderRadius: 26,
                padding: '36px 32px',
                boxShadow: CARD_SHADOW,
                transform: `translateX(${interpolate(walkInSlide, [0, 1], [140, 0])}px)`,
                opacity: walkInSlide,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 800,
                  color: COLORS.amber,
                  backgroundColor: COLORS.amberSoft,
                  padding: '6px 14px',
                  borderRadius: 999,
                  alignSelf: 'flex-start',
                  marginBottom: 16,
                }}
              >
                CONFOUNDING GROUP
              </div>
              <div style={{fontSize: 34, fontWeight: 800, color: COLORS.text, lineHeight: 1.2}}>
                {SAME_DAY_WALKIN.label}
              </div>
              <div style={{fontSize: 64, fontWeight: 900, color: COLORS.emerald, marginTop: 12}}>
                {SAME_DAY_WALKIN.noShowPct}%
              </div>
              <div style={{fontSize: 22, fontWeight: 600, color: COLORS.textMuted}}>no-show rate</div>

              <div
                style={{
                  marginTop: 24,
                  paddingTop: 20,
                  borderTop: `1.5px solid ${COLORS.border}`,
                  fontSize: 21,
                  color: COLORS.text,
                  lineHeight: 1.45,
                }}
              >
                <div>
                  • <strong>{SAME_DAY_WALKIN.sharePct}%</strong> of all visits (n = {SAME_DAY_WALKIN.n})
                </div>
                <div style={{marginTop: 8}}>
                  • <strong style={{color: COLORS.red}}>{SAME_DAY_WALKIN.smsRatePct}% received SMS</strong>
                </div>
              </div>
            </div>

            {/* Right: 3 Multi-day Buckets */}
            <div
              style={{
                flex: 1,
                backgroundColor: COLORS.card,
                border: `1.5px solid ${COLORS.border}`,
                borderRadius: 26,
                padding: '32px 44px',
                boxShadow: CARD_SHADOW,
                opacity: bucketsSpring,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 18,
                }}
              >
                <div style={{fontSize: 24, fontWeight: 700, color: COLORS.text}}>
                  Multi-Day Bookings (Conditioned on Lead Time)
                </div>
                <div style={{display: 'flex', gap: 20, fontSize: 18, fontWeight: 700}}>
                  <span style={{color: COLORS.slateBar}}>■ No SMS</span>
                  <span style={{color: COLORS.blue}}>■ Received SMS</span>
                </div>
              </div>

              <div style={{flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', paddingBottom: 12}}>
                {STRATIFIED_BUCKETS.map((b, i) => {
                  const s = spring({
                    frame: frame - (365 + i * 18),
                    fps,
                    config: {damping: 16, stiffness: 95},
                  });
                  const noSmsH = (b.noSmsPct / 42) * 320 * s;
                  // Animate SMS bar starting at noSms height, then dropping cleanly to actual lower smsPct
                  const animatedSmsPct = interpolate(smsDropProgress, [0, 1], [b.noSmsPct, b.smsPct]);
                  const smsH = (animatedSmsPct / 42) * 320 * s;

                  return (
                    <div
                      key={b.bucket}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        height: '100%',
                      }}
                    >
                      {/* Delta badge */}
                      <div
                        style={{
                          fontSize: 19,
                          fontWeight: 800,
                          color: COLORS.emerald,
                          backgroundColor: COLORS.emeraldSoft,
                          padding: '4px 12px',
                          borderRadius: 999,
                          marginBottom: 14,
                          opacity: smsDropProgress,
                        }}
                      >
                        {b.diff}
                      </div>

                      <div style={{display: 'flex', alignItems: 'flex-end', gap: 18}}>
                        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                          <div style={{fontSize: 22, fontWeight: 700, color: COLORS.slateBar, marginBottom: 6}}>
                            {b.noSmsPct.toFixed(1)}%
                          </div>
                          <div
                            style={{
                              width: 82,
                              height: noSmsH,
                              backgroundColor: COLORS.slateBar,
                              borderRadius: '12px 12px 4px 4px',
                            }}
                          />
                        </div>
                        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                          <div style={{fontSize: 22, fontWeight: 800, color: COLORS.blue, marginBottom: 6}}>
                            {animatedSmsPct.toFixed(1)}%
                          </div>
                          <div
                            style={{
                              width: 82,
                              height: smsH,
                              backgroundColor: COLORS.blue,
                              borderRadius: '12px 12px 4px 4px',
                              boxShadow: '0 8px 20px rgba(37, 99, 235, 0.25)',
                            }}
                          />
                        </div>
                      </div>

                      <div style={{fontSize: 24, fontWeight: 800, color: COLORS.text, marginTop: 14}}>
                        {b.bucket}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Pill Badge */}
          <div style={{display: 'flex', justifyContent: 'center'}}>
            <div
              style={{
                opacity: pillSpring,
                transform: `translateY(${interpolate(pillSpring, [0, 1], [18, 0])}px)`,
                backgroundColor: COLORS.text,
                color: '#FFFFFF',
                padding: '14px 34px',
                borderRadius: 999,
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: '-0.01em',
                boxShadow: CARD_SHADOW,
              }}
            >
              Beta-Binomial Model &rarr; Binomial Overbooking Simulator
            </div>
          </div>
        </div>
      )}

      <Captions
        cues={[
          {start: 0, end: 240, text: 'At first, SMS reminders looked harmful—27.6% no-shows vs. 16.7% without SMS.'},
          {start: 240, end: 420, text: 'That’s Simpson’s Paradox: 0-day walk-ins rarely miss (4.7%) and never receive SMS.'},
          {start: 420, end: 690, text: 'Inside every multi-day bucket, SMS lowers no-shows—cutting 8+ day waits by 6–7 points.'},
        ]}
      />
    </AbsoluteFill>
  );
};
