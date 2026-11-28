const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const target = 0x202589b4;
const refs = [];

for (let i = 0; i < 0x80000; i += 2) {
  if (p0.readUInt32LE(i) === target || p0.readUInt32LE(i) === target + 4) {
    refs.push({ offset: '0x' + i.toString(16), pointsTo: '0x' + p0.readUInt32LE(i).toString(16) });
  }
}

console.log(`References to UI meter state (0x202589b4): ${refs.length}`, refs);
