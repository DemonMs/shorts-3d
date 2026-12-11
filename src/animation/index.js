const { lerp, spring, smoothstep } = require('../core/renderOut');
const { cameraShake } = require('./cameraShake');

function interpolateVector(start, end, progress, easing = smoothstep) {
  const t = easing(progress);
  return start.map((value, index) => lerp(value, end[index], t));
}

function walkPose(time, speed = 7) {
  const phase = time * speed;
  return {
    bob: Math.abs(Math.sin(phase)) * 0.12,
    leftLeg: Math.sin(phase) * 0.35,
    rightLeg: -Math.sin(phase) * 0.35,
    leftArm: -Math.sin(phase) * 0.24,
    rightArm: Math.sin(phase) * 0.24
  };
}

function popScale(time, start, duration = 0.8) {
  return spring((time - start) / duration);
}

module.exports = { interpolateVector, walkPose, popScale, cameraShake };
