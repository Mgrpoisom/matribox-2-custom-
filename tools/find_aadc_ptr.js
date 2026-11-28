const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const target1 = 0x8000aadc;
const target2 = 0x8000aadd;
const matches = [];

for (let i = 0; i < p0.length - 4; i += 2) {
  const val = p0.readUInt32LE(i);
  if (val === target1 || val === target2) {
    matches.push({ offset: '0x' + i.toString(16), val: '0x' + val.toString(16) });
  }
}

console.log(`Pointers to 0x00aadc:`, matches);
