const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

console.log('Context around 0x38985:');
console.log(fw.subarray(0x38970, 0x389a0).toString('hex'));

console.log('Context around 0x396d1:');
console.log(fw.subarray(0x396c0, 0x396f0).toString('hex'));
