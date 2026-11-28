const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const slice = p0.slice(0x30150, 0x3017a);
console.log('Original bytes at 0x30150..0x3017a (len ' + slice.length + '):');
console.log(slice.toString('hex'));

// Decode them instruction by instruction:
for (let i = 0x30150; i < 0x3017a; i += 2) {
  const w = p0.readUInt16LE(i);
  console.log(`0x${i.toString(16)}: ${p0.slice(i, i + 2).toString('hex')} (0x${w.toString(16)})`);
}
