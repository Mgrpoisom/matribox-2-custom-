const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('First 64 bytes of P0 (hex):');
console.log(p0.slice(0, 64).toString('hex'));
console.log('First 64 bytes of P0 (ascii):');
console.log(p0.slice(0, 64).toString('latin1'));
