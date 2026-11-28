const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// In SDRAM: 0x800c3fc0
// sdramFileBase = 0x334a1
// fileOffset = 0x334a1 + 0xc3fc0 = 0xf7461
const fileOff = 0x334a1 + 0xc3fc0;
console.log('0x800c3fc0 file offset: 0x' + fileOff.toString(16));
console.log('Bytes at 0x800c3fc0:');
for (let i = fileOff; i < fileOff + 64; i += 4) {
  console.log(`0x${(i - fileOff).toString(16).padStart(2, '0')}: 0x${fw.readUInt32LE(i).toString(16).padStart(8, '0')}`);
}
