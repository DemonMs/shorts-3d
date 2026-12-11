import React from 'react';
import { registerRoot, Composition } from 'remotion';
import { Journey3D } from './Journey3D';
import config from '../src/timeline/demo.json';

function Root() {
  return (
    <Composition
      id="Journey3D"
      component={Journey3D}
      durationInFrames={config.duration * config.fps}
      fps={config.fps}
      width={config.width}
      height={config.height}
    />
  );
}

registerRoot(Root);
