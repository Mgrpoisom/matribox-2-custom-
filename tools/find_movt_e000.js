const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Searching for movt reg, #0xe000 in P0:');
const matches = [];

for (let i = 0; i < 0x80000; i += 2) {
  const w1 = p0.readUInt16LE(i);
  const w2 = p0.readUInt16LE(i + 2);
  
  if ((w1 & 0xFBF0) === 0xF2C0 && (w2 & 0x8000) === 0) {
    const iBit = (w1 >> 10) & 1;
    const imm4 = w1 & 0xF;
    const imm3 = (w2 >> 12) & 7;
    const rd = (w2 >> 8) & 0xF;
    const imm8 = w2 & 0xFF;
    const imm16 = (imm4 << 12) | (iBit << 11) | (imm3 << 8) | imm8;
    if (imm16 === 0xe000) {
      matches.push({ offset: '0x' + i.toString(16), rd: `r${rd}` });
    }
  }
}

console.log(`Found ${matches.length} movt 0xe000:`, matches);
