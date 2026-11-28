const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const caves = [];
let inCave = false;
let start = 0;
let caveByte = 0;

for (let i = 0x80; i < 0x2e0000; i++) {
  const b = p0[i];
  if (!inCave) {
    if (b === 0x00 || b === 0xFF) {
      inCave = true;
      start = i;
      caveByte = b;
    }
  } else {
    if (b !== caveByte) {
      const len = i - start;
      if (len >= 64) {
        caves.push({ start: '0x' + start.toString(16), end: '0x' + i.toString(16), len, byte: '0x' + caveByte.toString(16) });
      }
      inCave = false;
    }
  }
}

console.log(`Found ${caves.length} code caves (padding >= 64 B) in P0:`);
console.log(caves.slice(0, 25));
