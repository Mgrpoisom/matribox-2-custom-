const fs = require('fs');
const path = require('path');

const dir = 'F:/a-projetos/matribox 2 custom/ui_simulator/assets';
const files = fs.readdirSync(dir);

console.log('Total extracted assets:', files.length);
// Check which ones have "font" or are numbers
files.filter(f => f.includes('16x22') || f.includes('24x20') || f.includes('22x20') || f.includes('22x22')).forEach(f => {
  const stat = fs.statSync(path.join(dir, f));
  console.log(`  ${f}: ${stat.size} bytes`);
});
