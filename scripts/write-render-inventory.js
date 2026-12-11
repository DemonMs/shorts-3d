const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'output');
const inventory = path.join(output, 'logs', 'render-inventory.txt');

function visit(directory, entries) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (file === inventory) continue;
    if (entry.isDirectory()) visit(file, entries);
    else entries.push(`${path.relative(root, file)} ${fs.statSync(file).size} bytes`);
  }
}

const entries = [];
if (fs.existsSync(output)) visit(output, entries);
entries.sort();
fs.mkdirSync(path.dirname(inventory), { recursive: true });
fs.writeFileSync(inventory, `${entries.join('\n')}\n`);
console.log(`Inventoried ${entries.length} files after all renderer stages`);
