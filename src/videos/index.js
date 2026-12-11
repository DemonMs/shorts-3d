function shotAtTime(config, time) {
  return config.shots.find(shot => time >= shot.start && time < shot.end) || config.shots.at(-1);
}

function validateVideoConfig(config) {
  const errors = [];
  if (!Number.isInteger(config.width) || !Number.isInteger(config.height)) errors.push('width and height must be integers');
  if (config.width / config.height !== 9 / 16) errors.push('video aspect ratio must be 9:16');
  if (!Number.isFinite(config.duration) || config.duration <= 0) errors.push('duration must be positive');
  if (!Array.isArray(config.shots) || !config.shots.length) errors.push('at least one shot is required');
  let end = 0;
  for (const shot of config.shots || []) {
    if (shot.start !== end || shot.end <= shot.start) errors.push(`Shot ${shot.id} is not contiguous or has invalid duration`);
    end = shot.end;
    if (!shot.camera?.start || !shot.camera?.end || !shot.cameraTarget) errors.push(`Shot ${shot.id} is missing camera data`);
  }
  if (end !== config.duration) errors.push('shots must cover the full duration');
  for (const sentence of config.sentences || []) {
    for (const error of require('../overlay/captions').validateWordTimings(sentence)) errors.push(error);
  }
  if (config.characterPath !== undefined) {
    if (!Array.isArray(config.characterPath) || config.characterPath.length < 2) {
      errors.push('characterPath must contain at least two waypoints');
    } else {
      let previousTime = -1;
      for (const point of config.characterPath) {
        if (!Number.isFinite(point.at) || point.at <= previousTime || point.at < 0 || point.at > config.duration) {
          errors.push('characterPath waypoint times must be increasing and within the video');
          break;
        }
        if (!config.stations.some(station => station.object === point.station)) {
          errors.push(`characterPath references unknown station: ${point.station}`);
        }
        previousTime = point.at;
      }
    }
  }
  errors.push(...require('../timeline/cues').validateCues(config));
  return errors;
}

module.exports = { shotAtTime, validateVideoConfig };
