function cameraShake(time, start, amplitude = 0.1, duration = 0.2) {
  const delta = time - start;
  if (delta < 0 || delta > duration) return 0;
  return Math.sin(delta * 38) * amplitude * (1 - delta / duration);
}

module.exports = { cameraShake };
