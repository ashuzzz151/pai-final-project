import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile} from 'remotion';
import {TOTAL_FRAMES} from './data';
import {COLORS} from './theme';
import {Scene1Problem} from './scenes/Scene1Problem';
import {Scene2Paradox} from './scenes/Scene2Paradox';
import {Scene3Simulator} from './scenes/Scene3Simulator';
import {Scene4Calibration} from './scenes/Scene4Calibration';

export const MainVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg}}>
      {/* Primary narration at full volume */}
      <Audio src={staticFile('voiceover.wav')} volume={1} />

      {/* Background music: fade in 0->0.10 (30f), hold 0.10, fade out 0.10->0 (60f) */}
      <Audio
        src={staticFile('bgm.mp3')}
        loop
        volume={(f) =>
          interpolate(
            f,
            [0, 30, TOTAL_FRAMES - 60, TOTAL_FRAMES],
            [0, 0.1, 0.1, 0],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            },
          )
        }
      />

      {/* Scene 1: 0:00–0:15 (Frames 0–450) */}
      <Sequence from={0} durationInFrames={450}>
        <Scene1Problem />
      </Sequence>

      {/* Scene 2: 0:15–0:38 (Frames 450–1140) */}
      <Sequence from={450} durationInFrames={690}>
        <Scene2Paradox />
      </Sequence>

      {/* Scene 3: 0:38–0:49 (Frames 1140–1470) */}
      <Sequence from={1140} durationInFrames={330}>
        <Scene3Simulator />
      </Sequence>

      {/* Scene 4: 0:49–end (Frames 1470–1761) */}
      <Sequence from={1470} durationInFrames={TOTAL_FRAMES - 1470}>
        <Scene4Calibration />
      </Sequence>
    </AbsoluteFill>
  );
};
