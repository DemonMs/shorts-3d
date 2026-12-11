const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const config = require('../src/timeline/demo.json');
const outputDir = path.join(root, 'output');

const defects = [];
const contactSheets = [
  ['canvas', path.join(outputDir, 'demo-contact-sheet.jpg')],
  ['puppeteer-webgl', path.join(outputDir, 'browser-contact-sheet.jpg')],
  ['remotion', path.join(outputDir, 'remotion-contact-sheet.jpg')]
].filter(([, file]) => fs.existsSync(file));

for (const [renderer, file] of contactSheets) {
  const reportFile = path.join(outputDir,
    renderer === 'canvas' ? 'canvas-render-report.json' :
    renderer === 'puppeteer-webgl' ? 'puppeteer-render-report.json' :
    'remotion-render-report.json');
  if (!fs.existsSync(reportFile)) defects.push(`${renderer}: report missing`);
  if (!fs.existsSync(file) || fs.statSync(file).size < 1000) defects.push(`${renderer}: contact sheet missing or empty`);
}

const matchRows = config.shots.flatMap(shot => [
  { timestamp: shot.start + 0.15, shot: shot.id, note: 'shot opening' },
  { timestamp: (shot.start + shot.end) / 2, shot: shot.id, note: 'shot midpoint' },
  { timestamp: shot.end - 0.15, shot: shot.id, note: 'shot closing' }
]);
const visualReport = {
  generatedAt: new Date().toISOString(),
  matchingTimestamps: matchRows,
  contactSheets: Object.fromEntries(contactSheets),
  shotIdentifiers: config.shots.map(shot => shot.id),
  visualDefects: defects,
  inspectionChecklist: [
    'Character remains visible across all shot transitions',
    'Every station remains visible in the final overview',
    'Objects pop at matching word cues',
    'Captions remain within the lower safe area',
    'Camera does not clip the character or station geometry',
    'The final frame shows PARABÉNS! and JORNADA CONCLUÍDA'
  ]
};
const reportFile = path.join(outputDir, 'renderer-comparison-report.json');
fs.writeFileSync(reportFile, JSON.stringify(visualReport, null, 2));
console.log(JSON.stringify(visualReport, null, 2));
