const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Trampoline entry:
// movw r12, #imm
// movt r12, #imm
// bx r12 (0x4760)

let count = 0;
let first = -1;
let last = -1;

for (let i = 0; i < p0.length - 10; i += 2) {
  const w1 = p0.readUInt16LE(i);
  const w2 = p0.readUInt16LE(i + 2);
  const w3 = p0.readUInt16LE(i + 4);
  const w4 = p0.readUInt16LE(i + 6);
  const w5 = p0.readUInt16LE(i + 8);
  
  if ((w1 & 0xFBF0) === 0xF240 && (w3 & 0xFBF0) === 0xF2C0 && w5 === 0x4760) {
    count++;
    if (first === -1) first = i;
    last = i;
  }
}

console.log(`Found ${count} trampolines from 0x${first.toString(16)} to 0x${last.toString(16)}`);
