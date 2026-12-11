const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');

const run = promisify(execFile);

function inspectPng(file) {
  const image = PNG.sync.read(fs.readFileSync(file));
  const unique = new Set();
  let brightPixels = 0;
  for (let y = 0; y < image.height; y += 12) {
    for (let x = 0; x < image.width; x += 12) {
      const offset = (image.width * y + x) * 4;
      const r = image.data[offset];
      const g = image.data[offset + 1];
      const b = image.data[offset + 2];
      unique.add(`${r >> 3}:${g >> 3}:${b >> 3}`);
      if (r > 185 && g > 155 && b > 115) brightPixels += 1;
    }
  }
  if (unique.size < 40) throw new Error(`Likely blank frame: ${file}`);
  return { file, width: image.width, height: image.height, sampledColors: unique.size, brightPixels };
}

async function createContactSheet(stillsDir, outputFile) {
  const pattern = path.join(stillsDir, 'qc-*.png');
  await run('ffmpeg', [
    '-y', '-pattern_type', 'glob', '-i', pattern,
    '-vf', 'scale=180:320,tile=6x10:padding=8:margin=8:color=0x17142f',
    '-frames:v', '1', outputFile
  ], { timeout: 120000, maxBuffer: 1024 * 1024 });
}

module.exports = { inspectPng, createContactSheet };
