const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const target1 = 0x80030020;
const target2 = 0x80030021;
const matches = [];

for (let i = 0; i < p0.length - 4; i += 2) {
  const val = p0.readUInt32LE(i);
  if (val === target1 || val === target2) {
    matches.push({ offset: '0x' + i.toString(16), val: '0x' + val.toString(16) });
  }
}

console.log(`Function pointer references to 0x30020:`, matches);
