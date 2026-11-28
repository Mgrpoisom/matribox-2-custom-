const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const bitmaps = [];

for (let i = 0; i < p0.length - 24; i += 1) {
  const width = p0.readUInt16LE(i);
  const height = p0.readUInt16LE(i + 2);
  const stride = p0.readUInt16LE(i + 4);
  const bpp = p0.readUInt16LE(i + 6);
  const dataPtr = p0.readUInt32LE(i + 8);
  
  if (width >= 8 && width <= 480 && height >= 8 && height <= 320) {
    if (bpp === 24 && stride === width * 3) {
      if ((dataPtr >>> 24) === 0x80) {
        bitmaps.push({ offset: '0x' + i.toString(16), width, height, stride, bpp, dataPtr: '0x' + dataPtr.toString(16) });
      }
    } else if (bpp === 16 && stride === width * 2) {
      if ((dataPtr >>> 24) === 0x80) {
        bitmaps.push({ offset: '0x' + i.toString(16), width, height, stride, bpp, dataPtr: '0x' + dataPtr.toString(16) });
      }
    } else if (bpp === 32 && stride === width * 4) {
      if ((dataPtr >>> 24) === 0x80) {
        bitmaps.push({ offset: '0x' + i.toString(16), width, height, stride, bpp, dataPtr: '0x' + dataPtr.toString(16) });
      }
    }
  }
}

console.log(`Found ${bitmaps.length} valid UI bitmap headers in Partition 0:`);
console.log(bitmaps.slice(0, 25));
