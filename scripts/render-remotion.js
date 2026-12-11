const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const puppeteer = require('puppeteer');
const config = require('../src/timeline/demo.json');

const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'output');
const finalVideo = path.join(outputDir, 'journey-preview.mp4');
const frameDir = path.join(outputDir, 'frames', 'remotion');
const contactSheet = path.join(outputDir, 'remotion-contact-sheet.jpg');

function run(command, args, timeoutMs = 1800000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    const timeout = setTimeout(() => child.kill('SIGTERM'), timeoutMs);
    child.stdout.on('data', chunk => process.stdout.write(chunk));
    child.stderr.on('data', chunk => process.stderr.write(chunk));
    child.once('error', error => {
      clearTimeout(timeout);
      reject(error);
    });
    child.once('close', (code, signal) => {
      clearTimeout(timeout);
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with ${signal || `code ${code}`}`));
    });
  });
}

async function findChrome() {
  if (process.env.CHROME_BIN) {
    if (!fs.existsSync(process.env.CHROME_BIN)) {
      throw new Error(`CHROME_BIN does not exist: ${process.env.CHROME_BIN}`);
    }
    return process.env.CHROME_BIN;
  }
  try {
    const downloaded = await puppeteer.executablePath();
    if (downloaded && fs.existsSync(downloaded)) return downloaded;
  } catch {}
  for (const candidate of ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function main() {
  const start = performance.now();
  const chrome = await findChrome();
  if (!chrome) throw new Error('Chrome/Chromium is not available for Remotion. Set CHROME_BIN or install the Puppeteer Chrome binary.');
  fs.mkdirSync(outputDir, { recursive: true });
  fs.mkdirSync(frameDir, { recursive: true });
  for (const file of ['journey-preview.mp4', 'remotion-contact-sheet.jpg', 'remotion-render-report.json']) {
    const existing = path.join(outputDir, file);
    if (fs.existsSync(existing)) {
      throw new Error(`Refusing to overwrite existing Remotion output: ${existing}`);
    }
  }
  for (const file of fs.readdirSync(frameDir)) {
    if (/^frame-\d{6}\.jpg$/.test(file)) fs.unlinkSync(path.join(frameDir, file));
  }
  const cli = path.join(root, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  await run('node', [
    cli, 'render', 'remotion/index.jsx', 'Journey3D', finalVideo,
    '--browser-executable=' + chrome,
    '--gl=angle',
    '--concurrency=' + String(process.env.RENDER_CONCURRENT || '2'),
    '--log=verbose'
  ]);
  if (!fs.existsSync(finalVideo) || fs.statSync(finalVideo).size < 100000) {
    throw new Error(`Remotion did not create a complete MP4: ${finalVideo}`);
  }

  for (const file of fs.readdirSync(frameDir)) {
    if (/^frame-\d{6}\.jpg$/.test(file)) fs.unlinkSync(path.join(frameDir, file));
  }
  const qcTimes = new Set([0.15, config.duration - 0.15]);
  for (const shot of config.shots) {
    qcTimes.add(shot.start + 0.15);
    qcTimes.add((shot.start + shot.end) / 2);
    qcTimes.add(shot.end - 0.15);
  }
  for (const sentence of config.sentences) {
    for (const word of sentence.words) {
      for (const cue of word.cues || []) {
        qcTimes.add(word.start);
        qcTimes.add(word.start + 0.15);
      }
    }
  }
  let index = 0;
  for (const time of [...qcTimes].sort((a, b) => a - b)) {
    const frame = path.join(frameDir, `frame-${String(index).padStart(6, '0')}.jpg`);
    await run('ffmpeg', [
      '-y', '-ss', String(time), '-i', finalVideo,
      '-frames:v', '1', '-q:v', '2', frame
    ], 30000);
    index += 1;
  }
  await run('ffmpeg', [
    '-y', '-pattern_type', 'glob', '-i', path.join(frameDir, 'frame-*.jpg'),
    '-vf', 'scale=180:320,tile=6x10:padding=8:margin=8:color=0x17142f',
    '-frames:v', '1', contactSheet
  ], 120000);
  if (!fs.existsSync(contactSheet) || fs.statSync(contactSheet).size === 0) {
    throw new Error(`Remotion contact sheet was not created: ${contactSheet}`);
  }
  const elapsedMs = Math.round(performance.now() - start);
  const report = {
    renderer: 'remotion-threejs',
    output: finalVideo,
    contactSheet,
    chrome,
    frameCount: config.duration * config.fps,
    qcFrameCount: qcTimes.size,
    durationSeconds: config.duration,
    fps: config.fps,
    elapsedMs,
    averageFps: Number(((config.duration * config.fps) / (elapsedMs / 1000)).toFixed(2)),
    memoryBytes: process.memoryUsage().rss
  };
  fs.writeFileSync(path.join(outputDir, 'remotion-render-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
