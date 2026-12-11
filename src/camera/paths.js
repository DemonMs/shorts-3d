const THREE = require('three');
const { interpolateVector, cameraShake } = require('../animation');

function cameraAtTime(shot, time) {
  const duration = Math.max(0.001, shot.end - shot.start);
  const progress = Math.max(0, Math.min(1, (time - shot.start) / duration));
  const position = interpolateVector(shot.camera.start, shot.camera.end, progress);
  position[0] += cameraShake(time, shot.shakeAt ?? -1, shot.shakeAmplitude ?? 0, shot.shakeDuration ?? 0);
  return {
    position: new THREE.Vector3(...position),
    target: new THREE.Vector3(...shot.cameraTarget)
  };
}

module.exports = { cameraAtTime };
