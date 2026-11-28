const fs = require('fs');
const path = require('path');

const repo = 'F:/a-projetos/matribox 2 custom';
const p0 = fs.readFileSync(path.join(repo, 'firmware/extracted/partition_0_core_dsp.bin'));

console.log('Words at 0x00aab0..0x00ab00:');
for (let i = 0x00aab0; i < 0x00ab00; i += 4) {
  const val = p0.readUInt32LE(i);
  console.log(`0x${i.toString(16)}: 0x${val.toString(16)}`);
}
