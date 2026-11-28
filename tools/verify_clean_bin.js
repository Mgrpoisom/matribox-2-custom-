const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');

console.log('0xb1ea:', fw.subarray(0xb1ea, 0xb1f8).toString('hex'));
console.log('0x31adc9 (White LED): 0x' + fw[0x31adc9].toString(16));
console.log('0x301d8 (Tuner):', fw.subarray(0x301d8, 0x301da).toString('hex'));
console.log('0x301ee (Tuner Pair 2):', fw.subarray(0x301ee, 0x301f6).toString('hex'));
