function getCharacterPathPosition(config, time) {
  const stations = config.stations;
  const path = config.characterPath?.map(point => ({
    at: point.at,
    station: stations.find(item => item.object === point.station)
  })).filter(point => point.station) || [];
  const points = path.length >= 2
    ? path
    : stations.map((station, index) => ({
      at: config.shots[1].start + (config.shots.at(-2).end - config.shots[1].start) * index / (stations.length - 1),
      station
    }));
  const index = Math.max(0, points.findIndex((point, i) => i < points.length - 1 && time < points[i + 1].at));
  const segment = time >= points.at(-1).at ? points.length - 2 : index;
  const start = points[segment];
  const end = points[segment + 1];
  const progress = Math.max(0, Math.min(1, (time - start.at) / (end.at - start.at)));
  return {
    x: start.station.x + (end.station.x - start.station.x) * progress,
    z: start.station.z + (end.station.z - start.station.z) * progress,
    segment,
    progress
  };
}

module.exports = { getCharacterPathPosition };
