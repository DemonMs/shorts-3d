const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const required = [
  ['canvas', 'CANVAS_JOB_RESULT', 'output/xitos-3d-demo.mp4', 'output/canvas-validation.json'],
  ['puppeteer-webgl', 'WEBGL_JOB_RESULT', 'output/xitos-3d-demo-puppeteer.mp4', 'output/puppeteer-validation.json'],
  ['remotion', 'REMOTION_JOB_RESULT', 'output/journey-preview.mp4', 'output/remotion-validation.json']
];
const failures = [];

if (process.env.TESTS_JOB_RESULT !== 'success') {
  failures.push(`Tests job result: ${process.env.TESTS_JOB_RESULT || 'not-reported'}`);
}

for (const [renderer, jobEnv, outputFile, validationFile] of required) {
  const jobResult = process.env[jobEnv] || 'not-reported';
  const outputPath = path.join(root, outputFile);
  const validationPath = path.join(root, validationFile);
  if (jobResult !== 'success') failures.push(`${renderer}: renderer job result was ${jobResult}`);
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size <= 0) {
    failures.push(`${renderer}: required output is missing or empty: ${outputFile}`);
  }
  if (!fs.existsSync(validationPath)) {
    failures.push(`${renderer}: validation report is missing: ${validationFile}`);
    continue;
  }
  try {
    const report = JSON.parse(fs.readFileSync(validationPath, 'utf8'));
    if (report.renderer !== renderer) failures.push(`${renderer}: validation report identifies ${report.renderer || 'no renderer'}`);
    if (report.passed !== true) failures.push(`${renderer}: independent MP4 validation did not pass`);
    if (path.resolve(report.file || '') !== outputPath) failures.push(`${renderer}: validation report points to the wrong MP4`);
  } catch (error) {
    failures.push(`${renderer}: invalid validation JSON: ${error.message}`);
  }
}

const comparisonPath = path.join(root, 'output/renderer-comparison-report.json');
if (!fs.existsSync(comparisonPath)) {
  failures.push('Renderer comparison report is missing');
} else {
  try {
    const report = JSON.parse(fs.readFileSync(comparisonPath, 'utf8'));
    if (report.passed !== true) failures.push('Renderer comparison report did not pass');
    for (const [renderer] of required) {
      if (!report.renderers?.some(item => item.renderer === renderer && item.status === 'passed')) {
        failures.push(`Renderer comparison does not report ${renderer} as passed`);
      }
    }
  } catch (error) {
    failures.push(`Invalid renderer comparison report: ${error.message}`);
  }
}

if (failures.length) {
  console.error(`Final artifact gate failed:\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log('Final artifact gate passed: Canvas, Puppeteer/WebGL, and Remotion MP4s are present and independently validated.');
}
