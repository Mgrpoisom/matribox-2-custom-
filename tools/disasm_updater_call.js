const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

const sdramFileBase = 0x334a1;
const off = sdramFileBase + (0x80006120 - 0x80000000);

// Disassemble from 0x80006120 to 0x800061d0
console.log('Bytes from 0x80006120:');
console.log(fw.subarray(off, off + 0xb0).toString('hex'));
