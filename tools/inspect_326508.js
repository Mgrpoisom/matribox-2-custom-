const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');

console.log('--- Context around 0x326508 ---');
for (let i = 0x3264e0; i < 0x326540; i += 4) {
  console.log(`0x${i.toString(16)}: 0x${fw.readUInt32LE(i).toString(16).padStart(8, '0')} (${fw.subarray(i, i + 4).toString('hex')})`);
}
