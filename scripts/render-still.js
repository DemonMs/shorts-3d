const fs = require('node:fs');
const path = require('node:path');
const { createCanvas } = require('@napi-rs/canvas');
const demo = require('../src/timeline/demo.json');
const { createRenderEngine } = require('../src/core/renderOut');

const time = Number(process.argv[2] || 35);
const canvas = createCanvas(demo.width, demo.height);
const ctx = canvas.getContext('2d');
const engine = createRenderEngine({ ctx, width: demo.width, height: demo.height, config: demo });
engine.renderOut(time);
const out = path.resolve(process.argv[3] || `output/stills/still-${String(time).replace('.', '-')}.png`);
fs.mkdirSync(path.dirname(out), { recursive: true });
canvas.encode('png').then(bytes => {
  fs.writeFileSync(out, bytes);
  console.log(out);
}).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
