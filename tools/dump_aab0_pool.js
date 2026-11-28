const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Literals and pool at 0xaab0..0xab50:');
for (let i = 0xaab0; i < 0xab50; i += 4) {
  const val = p0.readUInt32LE(i);
  console.log(`0x${i.toString(16)}: 0x${val.toString(16).padStart(8, '0')}`);
}
