const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Disassemble 0xa962..0xaa80 with capstone-like manual decoder
// Focus on coordinate calculations (X, Y) and framebuffer indexing
console.log('Detailed disasm of 0xa962..0xaa60:');

for (let i = 0xa962; i < 0xaa60; i += 2) {
  const w1 = p0.readUInt16LE(i);
  let hex = p0.slice(i, i + 2).toString('hex');
  if ((w1 & 0xF800) === 0xE800 || (w1 & 0xF800) === 0xF000 || (w1 & 0xF800) === 0xF800) {
    const w2 = p0.readUInt16LE(i + 2);
    hex = p0.slice(i, i + 4).toString('hex');
    console.log(`0x${i.toString(16)}: ${hex}`);
    i += 2;
  } else {
    console.log(`0x${i.toString(16)}: ${hex}`);
  }
}
