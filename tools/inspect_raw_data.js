const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Hex at 0x0c3fd8 (size 64 bytes):');
console.log(p0.slice(0x0c3fd8, 0x0c3fd8 + 64).toString('hex'));
