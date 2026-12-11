const path = require('node:path');
const config = require('../src/timeline/demo.json');
const { createTimelineMix } = require('../src/audio/mix');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'public', 'audio', 'demo-mix.wav');
createTimelineMix(config, root, output)
  .then(() => console.log(`Prepared Remotion audio: ${output}`))
  .catch(error => {
    console.error(error.stack || error.message);
    process.exit(1);
  });
