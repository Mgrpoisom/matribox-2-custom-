const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In Matribox II, the LCD resolution is 320x240 or 480x320 or 480x272
// Let's search for common screen dimensions in P0:
// 320, 240, 480, 272, 800, 480
// And search for RGB565 / RGB888 colors:
// Green: 0x07E0 (RGB565) or 0x00FF00
// Yellow: 0xFFE0 (RGB565) or 0xFFFF00
// Red: 0xF800 (RGB565) or 0xFF0000

function findWord(buf, val) {
  const matches = [];
  for (let i = 0; i < buf.length - 2; i += 2) {
    if (buf.readUInt16LE(i) === val) {
      matches.push('0x' + i.toString(16));
    }
  }
  return matches;
}

console.log('Finding RGB565 colors in P0:');
const green565 = findWord(p0, 0x07E0);
const red565 = findWord(p0, 0xF800);
const yellow565 = findWord(p0, 0xFFE0);

console.log(`Green (0x07E0): ${green565.length} occurrences`);
console.log(`Red (0xF800): ${red565.length} occurrences`);
console.log(`Yellow (0xFFE0): ${yellow565.length} occurrences`);
