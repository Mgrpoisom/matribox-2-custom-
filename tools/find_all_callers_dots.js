const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');

// In Thumb, BL to 0x30c9c:
// Let's search all BL instructions in fw that jump to ITCM 0x30c9c or 0x30ca8
console.log('Searching callers of 0x30c9c and 0x30ca8...');

const itcmStart = 0xa0;
const itcmSize = fw.readUInt32LE(0x80 + 0x0c);

for (let i = itcmStart; i < itcmStart + itcmSize; i += 2) {
  const w1 = fw.readUInt16LE(i);
  if ((w1 & 0xF800) === 0xF000) {
    const w2 = fw.readUInt16LE(i + 2);
    if ((w2 & 0xD000) === 0xD000) {
      const pc = (i - itcmStart) + 4;
      const s = (w1 >> 10) & 1;
      const j1 = (w2 >> 13) & 1;
      const j2 = (w2 >> 11) & 1;
      const imm10 = w1 & 0x3FF;
      const imm11 = w2 & 0x7FF;
      const i1 = (~(j1 ^ s)) & 1;
      const i2 = (~(j2 ^ s)) & 1;
      let imm25 = (s << 24) | (i1 << 23) | (i2 << 22) | (imm10 << 12) | (imm11 << 1);
      if (s) imm25 -= (1 << 25);
      const target = pc + imm25;
      if (target === 0x30c9c || target === 0x30ca8) {
        console.log(`Call to 0x${target.toString(16)} at ITCM 0x${(pc - 4).toString(16)} (fw file 0x${i.toString(16)})`);
      }
    }
  }
}
