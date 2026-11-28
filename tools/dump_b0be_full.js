const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');

// In full fw, partition 0 starts at 0x80, ITCM is at +0x20
// So ITCM 0x0000b0be is at 0x80 + 0x20 + 0xb0be = 0xb15e
console.log('Inspecting FUN_0000b0be at 0xb15e..0xb226:');
for (let i = 0xb15e; i < 0xb226; i += 16) {
  console.log(`0x${i.toString(16)}: ${fw.subarray(i, i + 16).toString('hex')}`);
}
