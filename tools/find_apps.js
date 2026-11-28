const fs = require('fs');
const path = require('path');

const userDesktop = 'C:/Users/kalle/Desktop';
if (fs.existsSync(userDesktop)) {
  console.log('Desktop items:', fs.readdirSync(userDesktop).filter(f => /matri|sonic|updater/i.test(f)));
}

const progFiles = ['C:/Program Files', 'C:/Program Files (x86)'];
for (const p of progFiles) {
  if (fs.existsSync(p)) {
    console.log(p, 'items:', fs.readdirSync(p).filter(f => /sonic|matri/i.test(f)));
  }
}
