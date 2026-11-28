const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// In ITCM at fw offset 0xb200..0xb260:
console.log('--- 0xb200..0xb260 ---');
console.log(fw.subarray(0xb200, 0xb260).toString('hex'));
