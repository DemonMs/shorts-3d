const { deterministicRandom } = require('../core/random');

function particleBurst(time, start, count = 24, seed = 120) {
  const elapsed = time - start;
  if (elapsed < 0 || elapsed > 1.5) return [];
  return Array.from({ length: count }, (_, index) => {
    const x = deterministicRandom(seed + index * 3) * 2 - 1;
    const y = deterministicRandom(seed + index * 5 + 1);
    const z = deterministicRandom(seed + index * 7 + 2) * 2 - 1;
    return {
      x: x * elapsed * 2.8,
      y: y * elapsed * 3.2 - 4.9 * elapsed * elapsed,
      z: z * elapsed * 2.8,
      alpha: Math.max(0, 1 - elapsed / 1.5),
      colorIndex: index % 5
    };
  });
}

function transitionProgress(time, start, duration = 0.5) {
  return Math.max(0, Math.min(1, (time - start) / duration));
}

module.exports = { particleBurst, transitionProgress };
