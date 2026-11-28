const fs = require('fs');
const fwValeton = fs.readFileSync('F:/Downloads/1768267794297.GP-200LT Firmware V1.8.0/GP-200LT Firmware V1.8.0.bin');

// GP-200LT Vibrato: offset 0x5928d8
// GP-200LT Vibrato T: offset 0x593144

const vibHdr = fwValeton.slice(0x5928d8, 0x5928d8 + 0xd0);
const vibCode = fwValeton.slice(0x5928d8 + 0xd0, 0x5928d8 + 0x86c);

const vibTHdr = fwValeton.slice(0x593144, 0x593144 + 0xd8);
const vibTCode = fwValeton.slice(0x593144 + 0xd8, 0x593144 + 0x98c);

console.log('Vibrato code len:', vibCode.length);
console.log('Vibrato T code len:', vibTCode.length);

// Let's inspect function entry points
// in vibTHdr:
console.log('Vibrato T init offset in code:', vibTHdr.readUInt32LE(4));
console.log('Vibrato T process offset in code:', vibTHdr.readUInt32LE(8));
console.log('Vibrato T exit offset in code:', vibTHdr.readUInt32LE(12));
