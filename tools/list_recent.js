const fs = require('fs');
const path = require('path');

const dir = 'F:/a-projetos/matribox 2 custom/tools';
const files = fs.readdirSync(dir)
  .map(f => ({ name: f, time: fs.statSync(path.join(dir, f)).mtimeMs }))
  .sort((a, b) => b.time - a.time);

console.log('Top 20 most recently modified scripts:');
for (const f of files.slice(0, 20)) {
  console.log(`- ${f.name} (${new Date(f.time).toISOString()})`);
}
