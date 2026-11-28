const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

const dis = require('./disasm_accurate.js');
// FUN_0000b0be in fw is at 0xb15e to 0xb226 (200 bytes)
console.log('Disassembling FUN_0000b0be from 0xb15e:');
