const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Hex around 0xf7ac0:');
console.log(p0.slice(0xf7ac0, 0xf7b00).toString('hex'));
