const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const puppeteer = require('puppeteer');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { createTimelineMix } = require('../src/audio/mix');
const { getVisualEvents } = require('../src/timeline/cues');

const run = promisify(execFile);
const root = path.resolve(__dirname, '..');
const config = require('../src/timeline/demo.json');
const outputDir = path.join(root, 'output');
const framesDir = path.join(outputDir, 'frames', 'browser');
const stillsDir = path.join(outputDir, 'stills');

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
  for (const candidate of [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

async function launchBrowser(chrome) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      return await puppeteer.launch({
        headless: true,
        executablePath: chrome,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--use-gl=swiftshader',
          '--enable-webgl',
          '--ignore-gpu-blocklist'
        ]
      });
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 500 * attempt));
    }
  }
  throw lastError;
}

async function main() {
  const start = performance.now();
  const chrome = await findChrome();
  if (!chrome) {
    throw new Error(
      'Chrome/Chromium was not found. Set CHROME_BIN or install it with "npx puppeteer browsers install chrome". ' +
      'The Android ARM64 host is not supported for Puppeteer downloads; use Ubuntu x64.'
    );
  }

  const finalVideo = path.join(outputDir, 'xitos-3d-demo-puppeteer.mp4');
  if (fs.existsSync(finalVideo)) {
    throw new Error(`Refusing to overwrite existing Puppeteer render: ${finalVideo}`);
  }
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(stillsDir, { recursive: true });
  for (const file of fs.readdirSync(framesDir)) {
    if (/^frame-\d{6}\.jpg$/.test(file)) fs.unlinkSync(path.join(framesDir, file));
  }
  for (const file of fs.readdirSync(stillsDir)) {
    if (/^browser-qc-.*\.png$/.test(file)) fs.unlinkSync(path.join(stillsDir, file));
  }

  const app = express();
  app.use(express.static(path.join(root, 'public')));
  app.use('/src', express.static(path.join(root, 'src')));
  app.use('/node_modules', express.static(path.join(root, 'node_modules')));
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  let browser;
  const consoleErrors = [];
  const pageErrors = [];
  try {
    browser = await launchBrowser(chrome);
    const page = await browser.newPage();
    await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/render.html`, {
      waitUntil: 'networkidle0',
      timeout: 60000
    });
    await page.waitForFunction(() => window.rendererStatus?.phase === 'ready', { timeout: 30000 });
    const webglStatus = await page.evaluate(() => ({
      status: window.rendererStatus,
      context: document.querySelector('canvas')?.getContext('webgl2') ? 'webgl2' :
        document.querySelector('canvas')?.getContext('webgl') ? 'webgl' : null
    }));
    if (!webglStatus.status.webgl?.available || !webglStatus.context) {
      throw new Error(`WebGL context was not created: ${JSON.stringify(webglStatus)}`);
    }
    if (consoleErrors.length || pageErrors.length) {
      throw new Error(`Browser errors:\nconsole=${consoleErrors.join(' | ')}\npage=${pageErrors.join(' | ')}`);
    }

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
      await page.evaluate(value => window.renderOut(value), time);
      await page.screenshot({ path: path.join(stillsDir, `browser-qc-${time.toFixed(2).replace('.', '-')}.png`) });
    }

    const frameCount = Math.round(config.duration * config.fps);
    for (let frame = 0; frame < frameCount; frame += 1) {
      const time = frame / config.fps;
      await page.evaluate(value => window.renderOut(value), time);
      await page.screenshot({
        path: path.join(framesDir, `frame-${String(frame).padStart(6, '0')}.jpg`),
        type: 'jpeg',
        quality: 82
      });
    }
    const capturedFrames = fs.readdirSync(framesDir).filter(file => /^frame-\d{6}\.jpg$/.test(file)).length;
    if (capturedFrames !== frameCount) {
      throw new Error(`WebGL capture incomplete: expected ${frameCount} frames, got ${capturedFrames}`);
    }
    if (consoleErrors.length || pageErrors.length) {
      throw new Error(`Browser errors during capture:\nconsole=${consoleErrors.join(' | ')}\npage=${pageErrors.join(' | ')}`);
    }

    const videoOnly = path.join(outputDir, 'puppeteer-video-only.mp4');
    await run('ffmpeg', [
      '-y', '-framerate', String(config.fps),
      '-i', path.join(framesDir, 'frame-%06d.jpg'),
      '-vf', `scale=${config.width}:${config.height}:flags=lanczos`,
      '-an', '-c:v', 'libx264', '-preset', process.env.FFMPEG_PRESET || 'ultrafast',
      '-crf', '22', '-pix_fmt', 'yuv420p', '-r', String(config.fps),
      '-movflags', '+faststart', videoOnly
    ], { timeout: 900000, maxBuffer: 2 * 1024 * 1024 });

    const mixFile = path.join(root, 'public', 'audio', 'demo-mix.wav');
    await createTimelineMix(config, root, mixFile);
    await run('ffmpeg', [
      '-y', '-i', videoOnly, '-i', mixFile,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
      '-movflags', '+faststart', finalVideo
    ], { timeout: 300000, maxBuffer: 2 * 1024 * 1024 });
    if (!fs.existsSync(finalVideo) || fs.statSync(finalVideo).size === 0) {
      throw new Error(`Puppeteer render did not produce a non-empty MP4: ${finalVideo}`);
    }

    const contactSheet = path.join(outputDir, 'browser-contact-sheet.jpg');
    await run('ffmpeg', [
      '-y', '-pattern_type', 'glob', '-i', path.join(stillsDir, 'browser-qc-*.png'),
      '-vf', 'scale=180:320,tile=6x10:padding=8:margin=8:color=0x17142f',
      '-frames:v', '1', contactSheet
    ], { timeout: 120000, maxBuffer: 1024 * 1024 });
    if (!fs.existsSync(contactSheet) || fs.statSync(contactSheet).size === 0) {
      throw new Error(`WebGL contact sheet was not created: ${contactSheet}`);
    }

    const elapsedMs = Math.round(performance.now() - start);
    const report = {
      renderer: 'puppeteer-threejs-webgl',
      output: finalVideo,
      contactSheet,
      chrome,
      webglStatus,
      frameCount,
      qcFrameCount: qcTimes.size,
      durationSeconds: config.duration,
      fps: config.fps,
      elapsedMs,
      averageFps: Number((frameCount / (elapsedMs / 1000)).toFixed(2)),
      memoryBytes: process.memoryUsage().rss,
      consoleErrors,
      pageErrors
    };
    const reportFile = path.join(outputDir, 'puppeteer-render-report.json');
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
