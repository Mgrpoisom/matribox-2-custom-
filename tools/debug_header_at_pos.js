const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const pos = 0x230acd;
console.log('Bytes at 0x230acd:');
console.log(p0.slice(pos, pos + 24).toString('hex'));

const width = p0.readUInt16LE(pos);
const height = p0.readUInt16LE(pos + 2);
const stride = p0.readUInt16LE(pos + 4);
const bpp = p0.readUInt16LE(pos + 6);
const dataPtr = p0.readUInt32LE(pos + 8);
console.log({ width, height, stride, bpp, dataPtr: '0x' + dataPtr.toString(16) });
