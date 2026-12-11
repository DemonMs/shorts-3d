const test = require('node:test');
const assert = require('node:assert/strict');
const { createCanvas } = require('@napi-rs/canvas');
const { spring, smoothstep, lerp, deterministicRandom, createRenderEngine } = require('../src/core/renderOut');
const demo = require('../src/timeline/demo.json');
const { validateVideoConfig } = require('../src/videos');
const { validateWordTimings, captionAtTime } = require('../src/overlay/captions');
const { getCharacterPathPosition } = require('../src/characters/path');
const { prerecordedProvider, registerAudioProvider } = require('../src/audio/providers');

test('timestamp helpers are deterministic', () => {
  assert.equal(deterministicRandom(42), deterministicRandom(42));
  assert.equal(lerp(10, 20, 0.5), 15);
  assert.equal(smoothstep(-1), 0);
  assert.equal(smoothstep(2), 1);
});

test('spring returns a finite value', () => {
  assert.equal(Number.isFinite(spring(0)), true);
  assert.equal(Number.isFinite(spring(1)), true);
});

test('video config and word timings are valid', () => {
  assert.deepEqual(validateVideoConfig(demo), []);
  assert.deepEqual(validateWordTimings(demo.sentences[0]), []);
  assert.equal(captionAtTime(demo, 2.2).activeWord, 'ideia');
});

test('character path follows configured station arrival times', () => {
  const arrival = getCharacterPathPosition(demo, 11.2);
  assert.equal(arrival.x, demo.stations[1].x);
  assert.equal(arrival.z, demo.stations[1].z);
  assert.equal(arrival.progress, 0);
  assert.equal(arrival.segment, 2);
  const midpoint = getCharacterPathPosition(demo, 9.6);
  assert.ok(Math.abs(midpoint.x - (demo.stations[0].x + demo.stations[1].x) / 2) < 1e-8);
  assert.equal(midpoint.segment, 1);
});

test('prerecorded audio provider rejects missing approved files', async () => {
  await assert.rejects(
    prerecordedProvider({ id: 'approved', audioFile: 'public/audio/does-not-exist.wav' }, {}, process.cwd()),
    /Approved prerecorded audio missing/
  );
});

test('renderOut(t) is deterministic and exposes shot metadata', () => {
  const canvas = createCanvas(270, 480);
  const ctx = canvas.getContext('2d');
  const engine = createRenderEngine({ ctx, width: canvas.width, height: canvas.height, config: demo });
  const first = engine.renderOut(31.5);
  const firstFrame = Buffer.from(canvas.data());
  const second = engine.renderOut(31.5);
  const secondFrame = Buffer.from(canvas.data());
  assert.deepEqual(first, second);
  assert.deepEqual(firstFrame, secondFrame);
  assert.equal(first.activeShot, 'overview');
});
