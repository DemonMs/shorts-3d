const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const outputDir = path.join(root, 'output');
const logDir = path.join(outputDir, 'logs');
const validators = [
  ['canvas', 'output/xitos-3d-demo.mp4', 'output/canvas-validation.json'],
  ['puppeteer-webgl', 'output/xitos-3d-demo-puppeteer.mp4', 'output/puppeteer-validation.json'],
  ['remotion', 'output/journey-preview.mp4', 'output/remotion-validation.json']
];

fs.mkdirSync(logDir, { recursive: true });
let failed = false;
for (const [renderer, relativeFile, relativeReport] of validators) {
  const args = [
    path.join(__dirname, 'validate-output.js'),
    `--file=${path.join(root, relativeFile)}`,
    `--renderer=${renderer}`,
    '--duration=36',
    `--report=${path.join(root, relativeReport)}`
  ];
  const result = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  const log = `${result.stdout || ''}${result.stderr || ''}`;
  fs.writeFileSync(path.join(logDir, `${renderer}-validation.log`), log);
  process.stdout.write(log);
  if (result.error || result.status !== 0) failed = true;
}

const comparisonArgs = [path.join(__dirname, 'compare-renderers.js')];
const comparison = spawnSync(process.execPath, comparisonArgs, {
  cwd: root,
  encoding: 'utf8',
  env: process.env
});
const comparisonLog = `${comparison.stdout || ''}${comparison.stderr || ''}`;
fs.writeFileSync(path.join(logDir, 'renderer-comparison.log'), comparisonLog);
process.stdout.write(comparisonLog);
if (comparison.error || comparison.status !== 0) failed = true;

if (failed) {
  console.error('Final artifact gate failed: one or more renderer outputs are missing or failed independent validation.');
  process.exitCode = 1;
}
