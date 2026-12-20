import React from 'react';
import {Composition, Still} from 'remotion';
import {FPS, TOTAL_FRAMES} from './data';
import {MainVideo} from './MainVideo';
import {Thumbnail} from './Thumbnail';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ClinicVideo"
        component={MainVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Still id="Thumbnail" component={Thumbnail} width={1920} height={1080} />
    </>
  );
};
