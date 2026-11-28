const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Check clusters of RGB565 colors
for (let i = 0; i < p0.length - 64; i += 2) {
  const slice = p0.slice(i, i + 64);
  let hasGreen = false;
  let hasYellow = false;
  let hasRed = false;
  
  for (let j = 0; j < 64; j += 2) {
    const val = slice.readUInt16LE(j);
    if (val === 0x07e0) hasGreen = true;
    if (val === 0xffe0) hasYellow = true;
    if (val === 0xf800) hasRed = true;
  }
  
  if (hasGreen && (hasYellow || hasRed)) {
    console.log(`Cluster at 0x${i.toString(16)}:`);
    console.log(slice.toString('hex'));
    i += 60; // skip ahead
  }
}

// Also check RGB888 / ARGB8888 colors:
// 0x00FF00 / 0xFF00FF00 (Green)
// 0xFFFF00 / 0xFFFFFF00 (Yellow)
// 0xFF0000 / 0xFFFF0000 (Red)
console.log('\nChecking 32-bit color clusters (ARGB8888):');
for (let i = 0; i < p0.length - 64; i += 4) {
  const slice = p0.slice(i, i + 64);
  let hasG = false, hasY = false, hasR = false;
  for (let j = 0; j < 64; j += 4) {
    const val = slice.readUInt32LE(j);
    if (val === 0x00ff00 || val === 0xff00ff00) hasG = true;
    if (val === 0xffff00 || val === 0xffffff00) hasY = true;
    if (val === 0xff0000 || val === 0xffff0000) hasR = true;
  }
  if ((hasG && hasY) || (hasG && hasR)) {
    console.log(`32-bit Color Cluster at 0x${i.toString(16)}:`);
    console.log(slice.toString('hex'));
    i += 60;
  }
}
