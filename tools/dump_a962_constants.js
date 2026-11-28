const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Constants and instructions in 0x00a962..0x00aab0:');

for (let i = 0x00a962; i < 0x00aab0; i += 2) {
  const w1 = p0.readUInt16LE(i);
  let hex = p0.slice(i, i + 2).toString('hex');
  let is32 = false;
  if ((w1 & 0xF800) === 0xE800 || (w1 & 0xF800) === 0xF000 || (w1 & 0xF800) === 0xF800) {
    is32 = true;
    const w2 = p0.readUInt16LE(i + 2);
    hex = p0.slice(i, i + 4).toString('hex');
    console.log(`0x${i.toString(16)}: ${hex} [32] w1=0x${w1.toString(16)} w2=0x${w2.toString(16)}`);
    i += 2;
  } else {
    console.log(`0x${i.toString(16)}: ${hex} [16] w1=0x${w1.toString(16)}`);
  }
}
