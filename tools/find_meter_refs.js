const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const target1 = 0x20259224;
const target2 = 0x20259228;

console.log('Searching for references to 0x20259224 and 0x20259228:');

const refs1 = [];
const refs2 = [];

for (let i = 0; i < 0x80000; i += 2) {
  if (p0.readUInt32LE(i) === target1) {
    refs1.push('0x' + i.toString(16));
  }
  if (p0.readUInt32LE(i) === target2) {
    refs2.push('0x' + i.toString(16));
  }
}

console.log(`References to 0x20259224 (Output level): ${refs1.length}`, refs1);
console.log(`References to 0x20259228 (Input level): ${refs2.length}`, refs2);
