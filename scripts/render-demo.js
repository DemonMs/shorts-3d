const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { createCanvas } = require('@napi-rs/canvas');
const { renderOut, createRenderEngine } = require('../src/core/renderOut');
const { createTimelineMix } = require('../src/audio/mix');
const { validateVideoConfig } = require('../src/videos');
const { getVisualEvents } = require('../src/timeline/cues');
const { inspectPng, createContactSheet } = require('./quality-control');

const run = promisify(execFile);
const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'output');
const framesDir = path.join(outputDir, 'frames', 'demo');
const stillsDir = path.join(outputDir, 'stills');
const configPath = path.resolve(process.argv[2] || path.join(root, 'src/timeline/demo.json'));
const demo = JSON.parse(fs.readFileSync(configPath, 'utf8'));

function assertConfig() {
  const errors = validateVideoConfig(demo);
  if (errors.length) throw new Error(`Invalid video configuration:\n- ${errors.join('\n- ')}`);
}

async function save(canvas, file, format = 'png') {
  const bytes = await canvas.encode(format, format === 'jpeg' ? 82 : undefined);
  fs.writeFileSync(file, bytes);
}

function stillTimes(config) {
  const times = new Set([0.15, config.duration - 0.15]);
  for (const shot of config.shots) {
    times.add(shot.start + 0.15);
    times.add((shot.start + shot.end) / 2);
    times.add(shot.end - 0.15);
  }
  for (const event of getVisualEvents(config)) {
    for (let offset = 0; offset <= 0.6; offset += 0.15) {
      times.add(event.at + offset);
    }
  }
  return [...times].filter(time => time >= 0 && time <= config.duration).sort((a, b) => a - b);
}

async function generateQualityStills(canvas, engine) {
  for (const file of fs.readdirSync(stillsDir)) {
    if (/^qc-.*\.png$/.test(file)) fs.unlinkSync(path.join(stillsDir, file));
  }
  for (const time of stillTimes(demo)) {
    engine.renderOut(time);
    const name = `qc-${time.toFixed(2).replace('.', '-')}.png`;
    await save(canvas, path.join(stillsDir, name));
  }
}

async function makeContactSheet() {
  const stills = fs.readdirSync(stillsDir).filter(file => file.startsWith('qc-') && file.endsWith('.png'));
  if (stills.length < demo.shots.length * 3) throw new Error('Insufficient quality-control stills');
  const reports = stills.map(file => inspectPng(path.join(stillsDir, file)));
  const contactSheet = path.join(outputDir, 'demo-contact-sheet.jpg');
  await createContactSheet(stillsDir, contactSheet);
  return { reports, contactSheet };
}

async function main() {
  const start = performance.now();
  assertConfig();
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(stillsDir, { recursive: true });
  fs.mkdirSync(path.join(root, 'public', 'audio'), { recursive: true });
  fs.mkdirSync(path.join(root, 'public', 'sfx'), { recursive: true });

  for (const file of fs.readdirSync(framesDir)) {
    if (/^frame-\d{6}\.jpg$/.test(file)) fs.unlinkSync(path.join(framesDir, file));
  }
  const width = Number(process.env.RENDER_WIDTH || demo.width);
  const height = Math.round(width * 16 / 9);
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const engine = createRenderEngine({ ctx, width, height, config: demo });
  const frameCount = Math.round(demo.duration * demo.fps);

  await generateQualityStills(canvas, engine);

  for (let frame = 0; frame < frameCount; frame += 1) {
    const time = frame / demo.fps;
    engine.renderOut(time);
    await save(canvas, path.join(framesDir, `frame-${String(frame).padStart(6, '0')}.jpg`), 'jpeg');
  }

  const mixFile = path.join(root, 'public', 'audio', 'demo-mix.wav');
  const videoFile = path.join(outputDir, 'demo-video-only.mp4');
  const finalVideo = path.resolve(process.env.OUTPUT_PATH || demo.output || path.join(outputDir, 'xitos-3d-demo.mp4'));
  if (fs.existsSync(finalVideo)) {
    throw new Error(`Refusing to overwrite existing render output: ${finalVideo}`);
  }
  await createTimelineMix(demo, root, mixFile);

  await run('ffmpeg', [
    '-y',
    '-framerate', String(demo.fps),
    '-i', path.join(framesDir, 'frame-%06d.jpg'),
    '-vf', `scale=${demo.width}:${demo.height}:flags=lanczos`,
    '-an',
    '-c:v', 'libx264',
    '-preset', process.env.FFMPEG_PRESET || 'ultrafast',
    '-crf', '22',
    '-pix_fmt', 'yuv420p',
    '-r', String(demo.fps),
    '-movflags', '+faststart',
    videoFile
  ], { timeout: 900000, maxBuffer: 2 * 1024 * 1024 });

  await run('ffmpeg', [
    '-y',
    '-i', videoFile,
    '-i', mixFile,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-movflags', '+faststart',
    finalVideo
  ], { timeout: 300000, maxBuffer: 2 * 1024 * 1024 });
  if (!fs.existsSync(finalVideo) || fs.statSync(finalVideo).size === 0) {
    throw new Error(`Canvas renderer did not produce a non-empty MP4: ${finalVideo}`);
  }

  const visualQc = await makeContactSheet();
  if (!fs.existsSync(visualQc.contactSheet) || fs.statSync(visualQc.contactSheet).size === 0) {
    throw new Error(`Canvas contact sheet was not created: ${visualQc.contactSheet}`);
  }
  const voiceStatus = demo.voice?.temporary
    ? 'Temporary offline speech generated with espeak; replace with approved recording by setting audioFile'
    : 'Configured narration audio';
  const elapsedMs = Math.round(performance.now() - start);
  const report = {
    renderer: 'canvas-deterministic-threejs-projection',
    output: finalVideo,
    durationSeconds: demo.duration,
    fps: demo.fps,
    resolution: `${demo.width}x${demo.height}`,
    frames: frameCount,
    shots: demo.shots.map(shot => shot.id),
    contactSheet: visualQc.contactSheet,
    visualQcFrames: visualQc.reports.length,
    narration: voiceStatus,
    narrationProvider: demo.voice?.provider || 'recorded audio',
    soundEffects: demo.shots.flatMap(shot => shot.audioCues || []).length,
    elapsedMs,
    averageFps: Number((frameCount / (elapsedMs / 1000)).toFixed(2)),
    memoryBytes: process.memoryUsage().rss
  };
  fs.writeFileSync(path.join(outputDir, 'canvas-render-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

main().catch(error => {
  console.error(error.stack || error.message);
  process.exit(1);
});
