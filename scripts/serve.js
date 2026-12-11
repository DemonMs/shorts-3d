const express = require('express');
const path = require('node:path');

const app = express();
const root = path.resolve(__dirname, '..');
app.use(express.static(path.join(root, 'public')));
app.use('/output', express.static(path.join(root, 'output')));
app.use('/src', express.static(path.join(root, 'src')));
app.use('/node_modules', express.static(path.join(root, 'node_modules')));

app.listen(Number(process.env.PORT || 4175), '127.0.0.1', () => {
  console.log(JSON.stringify({ ok: true, url: 'http://127.0.0.1:4175' }));
});
