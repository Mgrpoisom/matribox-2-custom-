const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Check the first icon at 0xf7ac5
const headerOff = 0xf7ac5;
const w = p0.readUInt16LE(headerOff);
const h = p0.readUInt16LE(headerOff + 2);
const stride = p0.readUInt16LE(headerOff + 4);
const bpp = p0.readUInt16LE(headerOff + 6);
const dataPtr = p0.readUInt32LE(headerOff + 8);
const absDataOffset = dataPtr - 0x80000000;

console.log(`Icon 0xf7ac5: ${w}x${h}, bpp=${bpp}, stride=${stride}`);
console.log(`absDataOffset = 0x${absDataOffset.toString(16)} (${absDataOffset})`);

// Check bytes at absDataOffset:
console.log('Bytes at absDataOffset:');
console.log(p0.slice(absDataOffset, absDataOffset + 32).toString('hex'));

// Check bytes immediately after header (headerOff + 24):
console.log('Bytes at headerOff + 24:');
console.log(p0.slice(headerOff + 24, headerOff + 24 + 32).toString('hex'));
