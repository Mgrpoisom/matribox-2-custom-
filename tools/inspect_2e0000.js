const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Hex at 0x2e0000 (128 bytes):');
console.log(p0.slice(0x2e0000, 0x2e0080).toString('hex'));
console.log('ASCII at 0x2e0000 (128 bytes):');
console.log(p0.slice(0x2e0000, 0x2e0080).toString('latin1'));
