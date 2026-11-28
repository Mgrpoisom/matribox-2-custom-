const fs = require('fs');
const path = require('path');

const repo = 'F:/a-projetos/matribox 2 custom';
const p0 = fs.readFileSync(path.join(repo, 'firmware/extracted/partition_0_core_dsp.bin'));

console.log('Searching for 0x25c and 0x23a:');
for (let i = 0; i < p0.length - 4; i += 2) {
  const w1 = p0.readUInt16LE(i);
  const w2 = p0.readUInt16LE(i + 2);
  if ((w2 & 0x0FFF) === 0x25c || (w2 & 0x0FFF) === 0x23a) {
    console.log(`0x${i.toString(16)}: w1=0x${w1.toString(16)} w2=0x${w2.toString(16)} imm=0x${(w2 & 0xFFF).toString(16)}`);
  }
}
