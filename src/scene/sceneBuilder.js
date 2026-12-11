const THREE = require('three');
const { cube, sphere, hexagon, cylinder } = require('../objects/primitives');
const { createLowPolyCharacter } = require('../characters/lowPolyCharacter');

function buildJourney(config) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#17142f');
  scene.add(new THREE.AmbientLight('#a9a0ff', 1.5));
  const key = new THREE.DirectionalLight('#fff0ce', 2.6);
  key.position.set(5, 10, 7);
  key.castShadow = true;
  scene.add(key);

  const stations = [];
  for (const station of config.stations) {
    const platform = hexagon(station.color);
    platform.position.set(station.x, 0, station.z);
    scene.add(platform);
    stations.push(platform);
  }
  const character = createLowPolyCharacter();
  scene.add(character.root);

  const objects = new Map();
  config.stations.forEach(station => {
    let object;
    if (station.object.includes('sphere') || station.object.includes('orb')) object = sphere(station.color, 0.5, 9);
    else if (station.object.includes('card')) object = cube(station.color, [0.9, 0.7, 0.16]);
    else if (station.object.includes('cylinder')) object = cylinder(station.color, 0.45, 0.7, 8);
    else object = cube(station.color, [0.7, 0.7, 0.7]);
    object.position.set(station.x, 1.5, station.z);
    object.visible = false;
    scene.add(object);
    objects.set(station.object, object);
  });
  return { scene, stations, character, objects };
}

module.exports = { buildJourney };
