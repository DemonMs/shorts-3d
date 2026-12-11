import * as THREE from '/node_modules/three/build/three.module.js';

const config = await fetch('/src/timeline/demo.json').then(response => response.json());
const host = document.querySelector('#frame');
const title = document.querySelector('#title');
const caption = document.querySelector('#caption');
const stationLabels = document.querySelector('#stations');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  const gl = renderer.getContext();
  window.rendererStatus.webgl = {
    available: Boolean(gl),
    version: gl?.getParameter(gl.VERSION) || null,
    vendor: gl?.getParameter(gl.VENDOR) || null,
    renderer: gl?.getParameter(gl.RENDERER) || null
  };
} catch (error) {
  window.rendererStatus.phase = 'failed';
  window.rendererStatus.error = error.message;
  window.rendererStatus.webgl = { available: false };
  throw error;
}
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#17142f');
scene.fog = new THREE.Fog('#17142f', 14, 38);
scene.add(new THREE.AmbientLight('#a9a0ff', 1.45));
const keyLight = new THREE.DirectionalLight('#fff0ce', 2.8);
keyLight.position.set(-5, 10, 8);
keyLight.castShadow = true;
scene.add(keyLight);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
const toon = color => new THREE.MeshToonMaterial({ color, flatShading: true });
const outlined = (geometry, color, outlineColor = '#171327') => {
  const group = new THREE.Group();
  const edge = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: outlineColor, side: THREE.BackSide }));
  edge.scale.setScalar(1.045);
  const mesh = new THREE.Mesh(geometry, toon(color));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(edge, mesh);
  return group;
};

const stations = config.stations.map(item => {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i += 1) {
    const angle = Math.PI / 6 + i * Math.PI / 3;
    const x = Math.cos(angle) * 1.05;
    const y = Math.sin(angle) * 1.05;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const platform = outlined(new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false }), item.color);
  platform.rotation.x = -Math.PI / 2;
  platform.position.set(item.x, 0.1, item.z);
  scene.add(platform);
  return { ...item, platform };
});

const journeyLinePoints = stations.map(item => new THREE.Vector3(item.x, 0.11, item.z));
const journeyLine = new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(journeyLinePoints), 70, 0.035, 6, false),
  new THREE.MeshBasicMaterial({ color: '#ffd166' })
);
scene.add(journeyLine);

const character = new THREE.Group();
const torso = outlined(new THREE.BoxGeometry(0.72, 1.15, 0.48), '#ffb545');
torso.position.y = 1.35;
const head = outlined(new THREE.IcosahedronGeometry(0.39, 1), '#f8c7a4');
head.position.y = 2.2;
const leftLeg = outlined(new THREE.BoxGeometry(0.2, 0.72, 0.2), '#3d3a70');
const rightLeg = outlined(new THREE.BoxGeometry(0.2, 0.72, 0.2), '#3d3a70');
const leftArm = outlined(new THREE.BoxGeometry(0.18, 0.75, 0.18), '#f8c7a4');
const rightArm = outlined(new THREE.BoxGeometry(0.18, 0.75, 0.18), '#f8c7a4');
leftLeg.position.set(-0.23, 0.36, 0);
rightLeg.position.set(0.23, 0.36, 0);
leftArm.position.set(-0.49, 1.45, 0);
rightArm.position.set(0.49, 1.45, 0);
character.add(torso, head, leftLeg, rightLeg, leftArm, rightArm);
scene.add(character);

const objectMap = new Map();
for (const item of stations) {
  const object = item.object.includes('sphere') || item.object.includes('orb')
    ? outlined(new THREE.IcosahedronGeometry(0.52, 1), item.color)
    : item.object.includes('card')
      ? outlined(new THREE.BoxGeometry(1.05, 0.72, 0.16), item.color)
      : outlined(new THREE.BoxGeometry(0.72, 0.72, 0.72), item.color);
  object.position.set(item.x, 1.45, item.z - 0.75);
  object.visible = false;
  scene.add(object);
  objectMap.set(item.object, object);
}

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshToonMaterial({ color: '#211c3c', flatShading: true })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.035;
floor.receiveShadow = true;
scene.add(floor);

const stars = new THREE.Group();
for (let i = 0; i < 90; i += 1) {
  const hash = value => {
    const x = Math.sin(value * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const star = new THREE.Mesh(
    new THREE.SphereGeometry(0.018 + hash(i + 300) * 0.025, 5, 4),
    new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? '#ffd166' : '#ffffff' })
  );
  star.position.set((hash(i + 1) - 0.5) * 18, 3 + hash(i + 21) * 12, -6 - hash(i + 51) * 14);
  stars.add(star);
}
scene.add(stars);

function clamp(value, min = 0, max = 1) { return Math.max(min, Math.min(max, value)); }
function ease(value) { const t = clamp(value); return t * t * (3 - 2 * t); }
function lerp(a, b, t) { return a + (b - a) * t; }
function spring(value) {
  const t = clamp(value);
  return 1 - Math.cos(t * Math.PI * 2.5) * Math.exp(-5.5 * t);
}

function pathPosition(time) {
  const route = config.characterPath?.length ? config.characterPath : stations.map((station, index) => ({
    at: config.shots[1].start + (config.shots.at(-2).end - config.shots[1].start) * index / (stations.length - 1),
    station: station.object
  }));
  const points = route.map(point => ({
    at: point.at,
    station: stations.find(item => item.object === point.station)
  })).filter(point => point.station);
  const segment = Math.min(points.length - 2, Math.max(0, points.findIndex((point, index) =>
    index < points.length - 1 && time < points[index + 1].at
  )));
  const start = points[segment];
  const end = points[segment + 1];
  const progress = clamp((time - start.at) / (end.at - start.at));
  return {
    x: lerp(start.station.x, end.station.x, progress),
    z: lerp(start.station.z, end.station.z, progress)
  };
}

function renderOut(t) {
  const time = clamp(t, 0, config.duration);
  const shot = config.shots.find(item => time >= item.start && time < item.end) || config.shots.at(-1);
  const progress = ease((time - shot.start) / (shot.end - shot.start));
  const finalView = time >= config.shots.at(-1).start;
  const routePosition = pathPosition(time);
  const travelX = routePosition.x;
  const cameraStart = shot.camera.start;
  const cameraEnd = shot.camera.end;
  const visualEvents = config.sentences.flatMap(sentence =>
    sentence.words.flatMap(word => (word.cues || []).map(cue => ({ ...cue, at: word.start })))
  );
  camera.position.set(
    lerp(cameraStart[0], cameraEnd[0], progress),
    lerp(cameraStart[1], cameraEnd[1], progress),
    lerp(cameraStart[2], cameraEnd[2], progress)
  );
  if (shot.trackCharacter && !finalView) camera.position.x = lerp(camera.position.x, travelX, 0.65);
  const orbitCue = visualEvents.find(event => event.type === 'camera-orbit' && time >= event.at && time <= event.at + 1.5);
  if (orbitCue) {
    const elapsed = time - orbitCue.at;
    camera.position.x += Math.sin(elapsed * Math.PI) * 0.42;
    camera.position.z += Math.sin(elapsed * Math.PI * 0.5) * 0.24;
  }
  camera.lookAt(...shot.cameraTarget);
  if (finalView) {
    const finalProgress = ease((time - shot.start) / (shot.end - shot.start));
    camera.position.lerp(new THREE.Vector3(0, 12, 25), finalProgress);
    camera.lookAt(0, lerp(shot.cameraTarget[1], 0.6, finalProgress), 0);
  }
  camera.updateProjectionMatrix();

  character.position.set(
    finalView ? (stations[1].x + stations[2].x) / 2 : travelX,
    Math.abs(Math.sin(time * 8)) * 0.1,
    finalView ? (stations[1].z + stations[2].z) / 2 + 0.65 : routePosition.z + 0.65
  );
  character.rotation.y = Math.sin(time * 1.4) * 0.08;
  leftLeg.rotation.x = Math.sin(time * 8) * (time > 8 && time < 26 ? 0.35 : 0.04);
  rightLeg.rotation.x = -leftLeg.rotation.x;
  leftArm.rotation.x = -leftLeg.rotation.x * 0.6;
  rightArm.rotation.x = -rightLeg.rotation.x * 0.6;

  for (const event of visualEvents.filter(item => item.type === 'object-pop')) {
    const object = objectMap.get(event.target);
    if (!object) continue;
    const scale = time < event.at ? 0 : spring((time - event.at) / 1.1);
    object.visible = scale > 0;
    object.scale.setScalar(scale || 0.001);
  }

  const overview = time >= config.shots.at(-1).start;
  title.textContent = overview ? 'PARABÉNS!' : shot.caption;
  title.style.color = overview ? '#ffd166' : '#ffffff';
  caption.textContent = config.sentences.find(item => time >= item.start && time <= item.end)?.words
    .filter(word => word.start <= time).map(word => word.text).join(' ') || '';
  stationLabels.textContent = overview
    ? `${config.finalMessage}  •  ${stations.map(item => item.label).join('   •   ')}`
    : '';
  renderer.render(scene, camera);
  return { timestamp: time, shot: shot.id, cameraPosition: camera.position.toArray() };
}

window.renderOut = renderOut;
window.rendererStatus.frames = { duration: config.duration, fps: config.fps, count: Math.round(config.duration * config.fps) };
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});
renderOut(0);
window.rendererReady = true;
window.rendererStatus.phase = 'ready';
