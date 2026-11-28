const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// In SDRAM: FUN_80005ede is at sdramFileBase + 0x5ede
const sdramFileBase = 0x334a1;
const off = sdramFileBase + 0x5ede;

console.log('--- FUN_80005ede entry bytes ---');
console.log(fw.subarray(off, off + 64).toString('hex'));

// Let's search for calls to 0x80017ff6 (thunk_FUN_0000b08a)
// In Thumb, BL to 0x80017ff6 from ~0x80005fxx:
// Let's search where 0x80017ff6 is called in the whole function 0x5ede..0x6200
console.log('Scanning 0x5ede..0x6200 for BL instructions...');
for (let i = off; i < off + 0x300; i += 2) {
  const w1 = fw.readUInt16LE(i);
  if ((w1 & 0xF800) === 0xF000) {
    const w2 = fw.readUInt16LE(i + 2);
    if ((w2 & 0xD000) === 0xD000) {
      // Decode BL target
      const s = (w1 >> 10) & 1;
      const j1 = (w2 >> 13) & 1;
      const j2 = (w2 >> 11) & 1;
      const imm10 = w1 & 0x3FF;
      const imm11 = w2 & 0x7FF;
      const i1 = (~(j1 ^ s)) & 1;
      const i2 = (~(j2 ^ s)) & 1;
      let imm25 = (s << 24) | (i1 << 23) | (i2 << 22) | (imm10 << 12) | (imm11 << 1);
      if (s) imm25 -= (1 << 25);
      const pc = (i - sdramFileBase) + 0x80000000 + 4;
      const target = pc + imm25;
      console.log(`BL at 0x${(pc-4).toString(16)} -> target 0x${target.toString(16)}`);
    }
  }
}
