const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const puppeteer = require('puppeteer');
const { promisify } = require('node:util');
const { execFile } = require('node:child_process');
const { createTimelineMix } = require('../src/audio/mix');
const { getVisualEvents } = require('../src/timeline/cues');

const run = promisify(execFile);
const root = path.resolve(__dirname, '..');
const config = require('../src/timeline/demo.json');
const outputDir = path.join(root, 'output');
const framesDir = path.join(outputDir, 'frames', 'browser');
const stillsDir = path.join(outputDir, 'stills');

async function main() {
  const app = express();
  app.use(express.static(path.join(root, 'public')));
  app.use('/src', express.static(path.join(root, 'src')));
  app.use('/node_modules', express.static(path.join(root, 'node_modules')));
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      executablePath: process.env.CHROME_BIN || undefined,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--use-gl=swiftshader', '--enable-webgl']
    });
    const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 1 });
    page.on('console', message => {
      if (message.type() === 'error') console.error(`Browser: ${message.text()}`);
    });
    page.on('pageerror', error => console.error(`Browser error: ${error.message}`));
    await page.goto(`http://127.0.0.1:${server.address().port}/render.html`, { waitUntil: 'networkidle0' });
    await page.waitForFunction('window.rendererReady === true', { timeout: 30000 });

    fs.mkdirSync(framesDir, { recursive: true });
    fs.mkdirSync(stillsDir, { recursive: true });
    const qcTimes = new Set([0.15, config.duration - 0.15]);
    for (const shot of config.shots) {
      qcTimes.add(shot.start + 0.15);
      qcTimes.add((shot.start + shot.end) / 2);
      qcTimes.add(shot.end - 0.15);
    }
    for (const event of getVisualEvents(config)) {
      for (let offset = 0; offset <= 0.6; offset += 0.15) qcTimes.add(event.at + offset);
    }
    for (const time of [...qcTimes].sort((a, b) => a - b)) {
      await page.evaluate(time => window.renderOut(time), time);
      await page.screenshot({ path: path.join(stillsDir, `browser-qc-${time.toFixed(2).replace('.', '-')}.png`) });
    }
    const frameCount = Math.round(config.duration * config.fps);
    for (let frame = 0; frame < frameCount; frame += 1) {
      const time = frame / config.fps;
      await page.evaluate(time => window.renderOut(time), time);
      const file = path.join(framesDir, `frame-${String(frame).padStart(6, '0')}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
      if (frame % config.fps === 0) console.log(`Rendered frame ${frame}/${frameCount}`);
    }

    const videoOnly = path.join(outputDir, 'puppeteer-video-only.mp4');
    await run('ffmpeg', [
      '-y', '-framerate', String(config.fps),
      '-i', path.join(framesDir, 'frame-%06d.jpg'),
      '-vf', `scale=${config.width}:${config.height}:flags=lanczos`,
      '-c:v', 'libx264', '-preset', process.env.FFMPEG_PRESET || 'ultrafast',
      '-crf', '22', '-pix_fmt', 'yuv420p', '-r', String(config.fps),
      '-movflags', '+faststart',
      videoOnly
    ], { timeout: 900000 });
    const mixFile = path.join(root, 'public', 'audio', 'demo-mix.wav');
    await createTimelineMix(config, root, mixFile);
    const finalVideo = path.join(outputDir, 'xitos-3d-demo-puppeteer.mp4');
    await run('ffmpeg', [
      '-y', '-i', videoOnly, '-i', mixFile,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
      '-movflags', '+faststart', finalVideo
    ], { timeout: 300000 });
    await run('ffmpeg', [
      '-y', '-pattern_type', 'glob', '-i', path.join(stillsDir, 'browser-qc-*.png'),
      '-vf', 'scale=180:320,tile=6x10:padding=8:margin=8:color=0x17142f',
      '-frames:v', '1', path.join(outputDir, 'browser-contact-sheet.jpg')
    ], { timeout: 120000 });
    console.log(JSON.stringify({ output: finalVideo, frameCount, duration: config.duration, fps: config.fps }));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
