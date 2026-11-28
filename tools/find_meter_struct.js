const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const target = 0x20259200;

console.log('Searching for references to 0x20259200 (Meter State Struct):');

const refs = [];

for (let i = 0; i < 0x80000; i += 2) {
  const val = p0.readUInt32LE(i);
  if (val >= 0x20259200 && val <= 0x20259240) {
    refs.push({ offset: '0x' + i.toString(16), pointsTo: '0x' + val.toString(16) });
  }
}

console.log(`Found ${refs.length} references:`);
console.log(refs);
