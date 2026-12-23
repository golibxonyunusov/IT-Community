const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'www');
const dest = path.join(__dirname, 'site');
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, {
  recursive: true,
  filter: (p) => !['package.json', 'package-lock.json', 'node_modules'].includes(path.basename(p))
});
console.log('site copied');
