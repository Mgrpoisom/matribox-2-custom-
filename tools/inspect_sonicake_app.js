const fs = require('fs');
const path = require('path');

const base = 'C:/Program Files/Sonicake';
if (fs.existsSync(base)) {
  console.log(fs.readdirSync(base));
  for (const sub of fs.readdirSync(base)) {
    const p = path.join(base, sub);
    if (fs.statSync(p).isDirectory()) {
      console.log(sub, fs.readdirSync(p));
    }
  }
}
