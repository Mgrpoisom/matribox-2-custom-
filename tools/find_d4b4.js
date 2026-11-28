const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const target = 0x2025d4b4;
const matches = [];

for (let i = 0; i < 0x80000; i += 2) {
  if (p0.readUInt32LE(i) === target) {
    matches.push('0x' + i.toString(16));
  }
}

console.log(`References to 0x2025d4b4:`, matches);
