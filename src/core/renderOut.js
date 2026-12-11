const THREE = require('three');
const { captionAtTime } = require('../overlay/captions');
const { particleBurst } = require('../effects');
const { deterministicRandom } = require('./random');
const { getAllVisualEvents, getVisualEvents } = require('../timeline/cues');
const { cameraShake } = require('../animation/cameraShake');
const { getCharacterPathPosition } = require('../characters/path');

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function spring(t) {
  const x = clamp(t);
  return 1 - Math.cos(x * Math.PI * 2.5) * Math.exp(-5.5 * x);
}

function projectPoint(point, camera, width, height) {
  const copy = point.clone();
  camera.updateMatrixWorld();
  copy.project(camera);
  return {
    x: (copy.x * 0.5 + 0.5) * width,
    y: (-copy.y * 0.5 + 0.5) * height,
    z: copy.z
  };
}

function setCamera(camera, t, width, height, config) {
  const duration = config.duration || 36;
  const sceneProgress = clamp((t - (duration * 0.72)) / (duration * 0.28));
  const shot = config.shots.find(item => t >= item.start && t < item.end) || config.shots.at(-1);
  const pathPosition = getCharacterPathPosition(config, t);
  const characterX = pathPosition.x;
  const finalOverview = t >= duration * 0.72;
  camera.aspect = width / height;
  camera.fov = finalOverview ? 52 : 42;
  camera.near = 0.1;
  camera.far = 100;
  const start = shot.camera.start;
  const end = shot.camera.end;
  const localProgress = smoothstep((t - shot.start) / (shot.end - shot.start));
  camera.position.set(
    lerp(start[0], end[0], localProgress),
    lerp(start[1], end[1], localProgress),
    lerp(start[2], end[2], localProgress)
  );
  if (shot.trackCharacter && !finalOverview) {
    camera.position.x = lerp(camera.position.x, characterX, 0.65);
  }
  camera.position.x += cameraShake(t, shot.shakeAt ?? -1, shot.shakeAmplitude ?? 0, shot.shakeDuration ?? 0);
  for (const cue of getVisualEvents(config).filter(item => item.type === 'camera-orbit')) {
    const elapsed = t - cue.at;
    if (elapsed >= 0 && elapsed <= 1.5) {
      camera.position.x += Math.sin(elapsed * Math.PI) * 0.42;
      camera.position.z += Math.sin(elapsed * Math.PI * 0.5) * 0.24;
    }
  }
  if (finalOverview) {
    camera.position.set(
      lerp(camera.position.x, 0, sceneProgress),
      lerp(camera.position.y, 12, sceneProgress),
      lerp(camera.position.z, 25, sceneProgress)
    );
  }
  const target = shot.cameraTarget;
  camera.lookAt(
    finalOverview ? lerp(target[0], 0, sceneProgress) : shot.trackCharacter ? characterX : target[0],
    finalOverview ? lerp(target[1], 0.6, sceneProgress) : target[1],
    finalOverview ? lerp(target[2], 0, sceneProgress) : target[2]
  );
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return { finalOverview };
}

function drawPolygon(ctx, points, fill, stroke = null, lineWidth = 2) {
  if (points.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function projectBox(ctx, camera, center, size, color, stroke = '#161126', width, height) {
  const [sx, sy, sz] = size;
  const half = new THREE.Vector3(sx / 2, sy / 2, sz / 2);
  const vertices = [
    new THREE.Vector3(-half.x, -half.y, -half.z),
    new THREE.Vector3(half.x, -half.y, -half.z),
    new THREE.Vector3(half.x, half.y, -half.z),
    new THREE.Vector3(-half.x, half.y, -half.z),
    new THREE.Vector3(-half.x, -half.y, half.z),
    new THREE.Vector3(half.x, -half.y, half.z),
    new THREE.Vector3(half.x, half.y, half.z),
    new THREE.Vector3(-half.x, half.y, half.z)
  ].map(point => point.add(center));
  const projected = vertices.map(point => projectPoint(point, camera, width, height));
  const faces = [
    [0, 1, 2, 3],
    [4, 7, 6, 5],
    [0, 4, 5, 1],
    [3, 2, 6, 7],
    [1, 5, 6, 2],
    [0, 3, 7, 4]
  ];
  const shades = [0.82, 1, 0.72, 0.94, 0.88, 0.68];
  faces.forEach((face, index) => {
    const points = face.map(vertex => projected[vertex]);
    const normalColor = new THREE.Color(color).multiplyScalar(shades[index]);
    drawPolygon(ctx, points, `#${normalColor.getHexString()}`, stroke, Math.max(1, width / 540));
  });
}

function projectSphere(ctx, camera, center, radius, color, width, height) {
  const projected = projectPoint(center, camera, width, height);
  const scalePoint = projectPoint(center.clone().add(new THREE.Vector3(radius, 0, 0)), camera, width, height);
  const r = Math.max(3, Math.abs(scalePoint.x - projected.x));
  const gradient = ctx.createRadialGradient(projected.x - r * 0.35, projected.y - r * 0.35, r * 0.05, projected.x, projected.y, r);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.18, color);
  gradient.addColorStop(1, '#33244d');
  ctx.beginPath();
  ctx.arc(projected.x, projected.y, r, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.strokeStyle = '#161126';
  ctx.lineWidth = Math.max(1, width / 540);
  ctx.stroke();
}

function drawHexagon(ctx, camera, center, radius, height, color, width, canvasHeight) {
  const yTop = center.y + height / 2;
  const yBottom = center.y - height / 2;
  const top = [];
  const bottom = [];
  for (let i = 0; i < 6; i += 1) {
    const angle = Math.PI / 6 + i * Math.PI / 3;
    top.push(projectPoint(new THREE.Vector3(center.x + Math.cos(angle) * radius, yTop, center.z + Math.sin(angle) * radius), camera, width, canvasHeight));
    bottom.push(projectPoint(new THREE.Vector3(center.x + Math.cos(angle) * radius, yBottom, center.z + Math.sin(angle) * radius), camera, width, canvasHeight));
  }
  drawPolygon(ctx, top, color, '#161126', Math.max(1, width / 540));
  for (let i = 0; i < 6; i += 1) {
    drawPolygon(ctx, [bottom[i], bottom[(i + 1) % 6], top[(i + 1) % 6], top[i]], i % 2 ? '#6e5ab7' : '#8571c9', '#161126', Math.max(1, width / 540));
  }
}

function drawText(ctx, text, x, y, size, color = '#ffffff', align = 'center', outline = '#161126') {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size * 0.12);
  ctx.strokeStyle = outline;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawWordCaption(ctx, sentence, time, width, height) {
  if (!sentence) return;
  const words = sentence.words.filter(word => word.start <= time);
  if (!words.length) return;
  const fontSize = width * 0.036;
  ctx.save();
  ctx.font = `900 ${fontSize}px sans-serif`;
  const gap = fontSize * 0.28;
  const widths = words.map(word => ctx.measureText(word.text).width);
  const total = widths.reduce((sum, value) => sum + value, 0) + gap * (words.length - 1);
  let x = (width - total) / 2;
  const y = height * 0.89;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${fontSize}px sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, fontSize * 0.12);
  words.forEach((word, index) => {
    ctx.strokeStyle = '#161126';
    ctx.strokeText(word.text, x, y);
    ctx.fillStyle = time >= word.start && time <= word.end ? '#ffd166' : '#ffffff';
    ctx.fillText(word.text, x, y);
    x += widths[index] + gap;
  });
  ctx.restore();
}

function renderFrame(ctx, t, width, height, config) {
  t = Math.max(0, Math.min(config.duration, Number(t) || 0));
  const activeShot = config.shots.find(item => t >= item.start && t < item.end) || config.shots.at(-1);
  const cartoon = config.visualPreset === 'cartoon-outline';
  ctx.fillStyle = t < config.duration * 0.34 ? '#17142f' : t < config.duration * 0.66 ? '#25184a' : '#102342';
  ctx.fillRect(0, 0, width, height);

  const horizon = height * 0.38;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, t < config.duration * 0.66 ? '#17142f' : '#09233c');
  sky.addColorStop(1, t < config.duration * 0.66 ? '#3b2a69' : '#1f6b74');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon);

  for (let i = 0; i < 44; i += 1) {
    const x = deterministicRandom(i + 81) * width;
    const y = deterministicRandom(i + 391) * horizon * 0.72;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = i % 3 ? '#ffffff' : '#ffc857';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, width * 0.002), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const camera = new THREE.PerspectiveCamera();
  const cameraState = setCamera(camera, t, width, height, config);
  const finalOverview = cameraState.finalOverview;

  const beam = ctx.createLinearGradient(0, horizon, 0, height);
  beam.addColorStop(0, 'rgba(91,76,143,0.12)');
  beam.addColorStop(1, 'rgba(9,7,26,0.95)');
  ctx.fillStyle = beam;
  ctx.fillRect(0, horizon, width, height - horizon);

  const stations = config.stations;
  stations.forEach(station => {
    drawHexagon(ctx, camera, new THREE.Vector3(station.x, 0, station.z), 1.05, 0.22, station.color, width, height);
  });

  const pathPosition = getCharacterPathPosition(config, t);
  const stationIndex = Math.min(stations.length - 1, pathPosition.segment);
  const characterX = finalOverview
    ? lerp(stations[1].x, stations[2].x, 0.5)
    : pathPosition.x;
  const characterZ = finalOverview
    ? lerp(stations[1].z, stations[2].z, 0.5) + 0.65
    : pathPosition.z + 0.65;
  const walkPhase = t * 8;
  const bob = Math.abs(Math.sin(walkPhase)) * 0.12;
  const outline = cartoon ? '#100d18' : '#161126';
  const shirtColor = cartoon ? '#f27f52' : '#ffb545';

  projectBox(ctx, camera, new THREE.Vector3(characterX, 1.05 + bob, characterZ), [0.75, 1.25, 0.55], shirtColor, outline, width, height);
  projectSphere(ctx, camera, new THREE.Vector3(characterX, 2.08 + bob, characterZ), 0.42, '#f8c7a4', width, height);
  const legSwing = Math.sin(walkPhase) * (t > 8 && t < 26 ? 0.18 : 0.04);
  projectBox(ctx, camera, new THREE.Vector3(characterX - 0.28, 0.26 + bob * 0.2, characterZ + legSwing), [0.18, 0.75, 0.18], '#3d3a70', outline, width, height);
  projectBox(ctx, camera, new THREE.Vector3(characterX + 0.28, 0.26 + bob * 0.2, characterZ - legSwing), [0.18, 0.75, 0.18], '#3d3a70', outline, width, height);
  const celebration = finalOverview ? Math.sin(t * 5) * 0.12 : 0;
  projectBox(ctx, camera, new THREE.Vector3(characterX - 0.5, 1.6 + bob + celebration, characterZ), [0.18, 0.78, 0.18], '#f8c7a4', outline, width, height);
  projectBox(ctx, camera, new THREE.Vector3(characterX + 0.5, 1.6 + bob - celebration, characterZ), [0.18, 0.78, 0.18], '#f8c7a4', outline, width, height);

  const objectEvents = getVisualEvents(config).filter(event => event.type === 'object-pop');
  for (const event of objectEvents) {
    if (t < event.at) continue;
    const station = stations.find(item => item.object === event.target);
    if (!station) continue;
    const pop = spring((t - event.at) / 1.1);
    if (event.target.includes('sphere') || event.target.includes('orb')) {
      projectSphere(ctx, camera, new THREE.Vector3(station.x, 1.65, station.z - 0.75), 0.55 * pop, station.color, width, height);
    } else {
      projectBox(ctx, camera, new THREE.Vector3(station.x, 1.35, station.z - 0.75), [1.1 * pop, 0.75 * pop, 0.18 * pop], station.color, outline, width, height);
    }
  }
  for (const event of getAllVisualEvents(config).filter(item => item.type === 'victory-burst')) {
    const palette = ['#ffd166', '#ff6b9d', '#4fd1c5', '#9b72f5', '#ffffff'];
    particleBurst(t, event.at, 28, 901).forEach((particle, index) => {
      if (particle.alpha <= 0) return;
      projectSphere(
        ctx,
        camera,
        new THREE.Vector3(particle.x, 3.2 + particle.y, particle.z),
        0.09 * particle.alpha,
        palette[index % palette.length],
        width,
        height
      );
    });
  }

  if (config.captions && !finalOverview) {
    drawText(ctx, activeShot.caption, width / 2, height * 0.12, width * 0.052);
  } else if (config.captions) {
    drawText(ctx, 'PARABÉNS!', width / 2, height * 0.12, width * 0.105, '#ffd166');
    drawText(ctx, config.finalMessage, width / 2, height * 0.19, width * 0.040);
  }

  if (config.captions && t >= 8 && !finalOverview) {
    const label = stations[Math.max(0, stationIndex)].label;
    drawText(ctx, label, width * 0.5, height * 0.84, width * 0.038, '#ffffff');
  }
  if (config.captions && finalOverview) {
    stations.forEach(station => {
      const labelPoint = projectPoint(new THREE.Vector3(station.x, 0.15, station.z), camera, width, height);
      const x = Math.max(width * 0.08, Math.min(width * 0.92, labelPoint.x));
      const y = Math.max(height * 0.34, Math.min(height * 0.78, labelPoint.y));
      drawText(ctx, station.label, x, y, width * 0.027, '#ffffff');
    });
  }
  if (config.captions) {
    const activeSentence = config.sentences.find(item => t >= item.start && t <= item.end);
    const caption = captionAtTime(config, t);
    if (caption?.text) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${width * 0.036}px sans-serif`;
      const textWidth = ctx.measureText(caption.text).width;
      const boxWidth = Math.min(width * 0.9, textWidth + width * 0.08);
      const centerY = height * 0.89;
      ctx.fillStyle = 'rgba(17, 13, 30, 0.82)';
      ctx.beginPath();
      ctx.roundRect((width - boxWidth) / 2, centerY - height * 0.035, boxWidth, height * 0.07, height * 0.018);
      ctx.fill();
      drawWordCaption(ctx, activeSentence, t, width, height);
      ctx.restore();
    }
  }

  const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.2, width / 2, height / 2, height * 0.72);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(5,3,18,0.72)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  return { timestamp: t, stationIndex, activeShot: activeShot.id, cameraPosition: camera.position.toArray() };
}

function renderOut(ctx, t, width, height, config) {
  return renderFrame(ctx, t, width, height, config);
}

function createRenderEngine({ ctx, width, height, config }) {
  return {
    renderOut(t) {
      return renderFrame(ctx, t, width, height, config);
    }
  };
}

module.exports = {
  THREE,
  clamp,
  smoothstep,
  lerp,
  spring,
  deterministicRandom,
  projectPoint,
  renderOut,
  createRenderEngine
};
