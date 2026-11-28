const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Searching for all occurrences of CMP rn, #16 in P0 (< 0x80000):');
const matches = [];

for (let i = 0; i < 0x80000; i += 2) {
  const w1 = p0.readUInt16LE(i);
  
  // 16-bit: cmp rn, #16 -> 0x2810, 0x2910, ..., 0x2f10
  if ((w1 & 0xF8FF) === 0x2810) {
    const rn = (w1 >> 8) & 7;
    matches.push({ offset: '0x' + i.toString(16), instr: `cmp r${rn}, #16`, type: '16-bit' });
  }
  // 16-bit: cmp rn, #15 -> 0x280f, ..., 0x2f0f
  if ((w1 & 0xF8FF) === 0x280f) {
    const rn = (w1 >> 8) & 7;
    matches.push({ offset: '0x' + i.toString(16), instr: `cmp r${rn}, #15`, type: '16-bit' });
  }
  // 32-bit: cmp.w rn, #16 -> w1 = 0xf1b0..0xf1bf, w2 = 0x0f10
  if (i + 4 <= p0.length) {
    const w2 = p0.readUInt16LE(i + 2);
    if ((w1 & 0xFFF0) === 0xF1B0 && (w2 & 0x00FF) === 0x10) {
      const rn = w1 & 0xF;
      matches.push({ offset: '0x' + i.toString(16), instr: `cmp.w r${rn}, #16`, type: '32-bit' });
    }
  }
}

console.log(`Found ${matches.length} matches:`);
console.log(matches);
