const fs = require('fs');
const files = fs.readdirSync('F:/a-projetos/matribox 2 custom/ui_simulator/assets');

const sizes = new Set();
files.forEach(f => {
  const m = f.match(/(\d+)x(\d+)/);
  if (m) sizes.add(`${m[1]}x${m[2]}`);
});

console.log('Unique bitmap asset sizes in Matribox II:');
console.log(Array.from(sizes));
