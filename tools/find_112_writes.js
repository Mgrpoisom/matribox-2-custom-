const fs = require('fs');
const path = require('path');

const repo = 'F:/a-projetos/matribox 2 custom';
const p0 = fs.readFileSync(path.join(repo, 'firmware/extracted/partition_0_core_dsp.bin'));

console.log('Searching for writes to [r*, #0x112] or [r*, #0x113] in P0:');
for (let i = 0; i < p0.length - 4; i += 2) {
  const w1 = p0.readUInt16LE(i);
  const w2 = p0.readUInt16LE(i + 2);
  // strb.w r*, [r*, #0x112] -> w1 = 0xF880..0xF88F with imm12 = 0x112..0x114
  if ((w1 & 0xFFF0) === 0xF880 && (w2 & 0x0FFF) >= 0x110 && (w2 & 0x0FFF) <= 0x116) {
    console.log(`0x${i.toString(16)}: strb.w r${(w2 >> 12) & 0xF}, [r${w1 & 0xF}, #0x${(w2 & 0xFFF).toString(16)}]`);
  }
}
