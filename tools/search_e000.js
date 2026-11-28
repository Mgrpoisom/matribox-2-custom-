const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Check for 0xE000xxxx addresses
const matches = [];
for (let i = 0; i < p0.length - 4; i += 2) {
  const w = p0.readUInt32LE(i);
  if ((w & 0xFFFF0000) === 0xE0000000) {
    matches.push('0x' + i.toString(16) + ' -> 0x' + w.toString(16));
  }
}
console.log(`0xE000xxxx references found: ${matches.length}`, matches.slice(0, 20));
