const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');
const off = 0x80 + 0x20 + 0xb0be;
console.log('fw at ITCM 0xb0be (file offset 0x' + off.toString(16) + '):', fw.subarray(off, off + 16).toString('hex'));
