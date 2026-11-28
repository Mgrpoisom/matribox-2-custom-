const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');

console.log('0xb1c0..0xb1d0:', fw.subarray(0xb1c0, 0xb1d0).toString('hex'));
console.log('0xb1d0..0xb1e0:', fw.subarray(0xb1d0, 0xb1e0).toString('hex'));
console.log('0xb1e0..0xb1f0:', fw.subarray(0xb1e0, 0xb1f0).toString('hex'));
console.log('0xb1f0..0xb205:', fw.subarray(0xb1f0, 0xb205).toString('hex'));
