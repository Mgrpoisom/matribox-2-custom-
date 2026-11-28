const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');
console.log('fw at 0x301d8:', fw.subarray(0x301d8, 0x301e0).toString('hex'));
console.log('fw at 0x301ee:', fw.subarray(0x301ee, 0x301f6).toString('hex'));
