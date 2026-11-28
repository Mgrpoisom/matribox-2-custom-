const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const f1Start = 0x28e10;
const f1End = 0x28ec4;

console.log(`Disassembling Sister Function 1 at 0x${f1Start.toString(16)} to 0x${f1End.toString(16)}:`);

for (let i = f1Start; i < f1End; i += 2) {
  const w1 = p0.readUInt16LE(i);
  let hex = p0.slice(i, i + 2).toString('hex');
  let is32 = false;
  
  if ((w1 & 0xF800) === 0xE800 || (w1 & 0xF800) === 0xF000 || (w1 & 0xF800) === 0xF800) {
    is32 = true;
    const w2 = p0.readUInt16LE(i + 2);
    hex = p0.slice(i, i + 4).toString('hex');
    console.log(`0x${i.toString(16).padStart(6, '0')}: ${hex.padEnd(10)} [32-bit] w1=0x${w1.toString(16).padStart(4, '0')} w2=0x${w2.toString(16).padStart(4, '0')}`);
    i += 2;
  } else {
    console.log(`0x${i.toString(16).padStart(6, '0')}: ${hex.padEnd(10)} [16-bit] w=0x${w1.toString(16).padStart(4, '0')}`);
  }
}
