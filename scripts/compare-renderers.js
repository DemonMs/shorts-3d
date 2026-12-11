const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'output');
const config = require('../src/timeline/demo.json');

const rendererNames = {
  canvas: 'canvas-deterministic-threejs-projection',
  'puppeteer-webgl': 'puppeteer-threejs-webgl',
  remotion: 'remotion-threejs'
};

const renderers = [
  {
    id: 'canvas',
    output: 'output/xitos-3d-demo.mp4',
    contactSheet: 'output/demo-contact-sheet.jpg',
    renderReport: 'output/canvas-render-report.json',
    validationReport: 'output/canvas-validation.json',
    jobResult: process.env.CANVAS_JOB_RESULT || 'not-reported'
  },
  {
    id: 'puppeteer-webgl',
    output: 'output/xitos-3d-demo-puppeteer.mp4',
    contactSheet: 'output/browser-contact-sheet.jpg',
    renderReport: 'output/puppeteer-render-report.json',
    validationReport: 'output/puppeteer-validation.json',
    jobResult: process.env.WEBGL_JOB_RESULT || 'not-reported'
  },
  {
    id: 'remotion',
    output: 'output/journey-preview.mp4',
    contactSheet: 'output/remotion-contact-sheet.jpg',
    renderReport: 'output/remotion-render-report.json',
    validationReport: 'output/remotion-validation.json',
    jobResult: process.env.REMOTION_JOB_RESULT || 'not-reported'
  }
];

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

const reports = renderers.map(renderer => {
  const outputPath = path.join(root, renderer.output);
  const sheetPath = path.join(root, renderer.contactSheet);
  const renderReportPath = path.join(root, renderer.renderReport);
  const validationPath = path.join(root, renderer.validationReport);
  const outputExists = fs.existsSync(outputPath) && fs.statSync(outputPath).size > 0;
  const contactSheetExists = fs.existsSync(sheetPath) && fs.statSync(sheetPath).size > 0;
  const renderReport = readJson(renderReportPath);
  const validation = readJson(validationPath);
  const failures = [];

  if (!outputExists) failures.push('expected MP4 missing or empty');
  if (!renderReport) failures.push('renderer execution report missing or invalid');
  if (renderReport && path.resolve(renderReport.output || '') !== outputPath) {
    failures.push(`renderer report output mismatch: ${renderReport.output || 'missing output path'}`);
  }
  if (renderReport && renderReport.renderer !== rendererNames[renderer.id]) {
    failures.push(`renderer report identifies ${renderReport.renderer || 'an unknown renderer'}`);
  }
  if (!validation) failures.push('FFprobe validation report missing or invalid');
  if (validation && validation.passed !== true) failures.push('FFprobe validation did not pass');
  if (validation && path.resolve(validation.file || '') !== outputPath) failures.push('validation report references a different output file');
  if (validation && validation.renderer !== renderer.id) failures.push(`validation report identifies ${validation.renderer || 'an unknown renderer'}`);
  if (!contactSheetExists) failures.push('renderer contact sheet missing or empty');
  if (renderer.jobResult !== 'success') failures.push(`renderer job result: ${renderer.jobResult}`);
  if (renderReport) {
    const frameCount = Number(renderReport.frames ?? renderReport.frameCount);
    if (frameCount !== config.duration * config.fps) failures.push(`unexpected rendered frame count: ${frameCount}`);
  }
  if (renderer.id === 'puppeteer-webgl' && !renderReport?.webglStatus?.status?.webgl?.available) {
    failures.push('renderer report does not prove a live WebGL context');
  }

  return {
    renderer: renderer.id,
    outputFile: renderer.output,
    outputBytes: outputExists ? fs.statSync(outputPath).size : 0,
    outputExists,
    contactSheet: renderer.contactSheet,
    contactSheetExists,
    renderReport: renderer.renderReport,
    renderReportPresent: Boolean(renderReport),
    validationReport: renderer.validationReport,
    validationStatus: validation?.passed === true ? 'passed' : validation ? 'failed' : 'missing',
    validationFailures: validation?.failures || [],
    jobResult: renderer.jobResult,
    renderedFrames: renderReport?.frames ?? renderReport?.frameCount ?? null,
    webgl: renderer.id === 'puppeteer-webgl' ? renderReport?.webglStatus || null : null,
    status: failures.length === 0 ? 'passed' : 'failed',
    failures
  };
});

const report = {
  generatedAt: new Date().toISOString(),
  expected: {
    width: config.width,
    height: config.height,
    fps: config.fps,
    durationSeconds: config.duration,
    requiredRenderers: renderers.map(renderer => renderer.id)
  },
  renderers: reports,
  matchingTimestamps: config.shots.flatMap(shot => [
    { timestamp: shot.start + 0.15, shot: shot.id, note: 'shot opening' },
    { timestamp: (shot.start + shot.end) / 2, shot: shot.id, note: 'shot midpoint' },
    { timestamp: shot.end - 0.15, shot: shot.id, note: 'shot closing' }
  ]),
  visualInspection: {
    status: reports.every(renderer => renderer.contactSheetExists) ? 'review-required' : 'incomplete',
    evaluated: false,
    note: 'Contact sheets are evidence, not an automatic visual pass. Review actual images before recording defects, framing differences, or missing elements.',
    defects: null,
    framingDifferences: null,
    objectDifferences: null,
    missingElements: null
  },
  passed: reports.every(renderer => renderer.status === 'passed')
};

const reportFile = path.join(outputDir, 'renderer-comparison-report.json');
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (!report.passed) process.exitCode = 1;
