const fs = require('fs');

const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Find all bitmap struct offsets
const bmpOffsets = [];
for (let i = 0; i < p0.length - 24; i += 1) {
  const width = p0.readUInt16LE(i);
  const height = p0.readUInt16LE(i + 2);
  const stride = p0.readUInt16LE(i + 4);
  const bpp = p0.readUInt16LE(i + 6);
  const dataPtr = p0.readUInt32LE(i + 8);
  
  if (width >= 8 && width <= 480 && height >= 8 && height <= 320) {
    if ((bpp === 24 && stride === width * 3) || (bpp === 16 && stride === width * 2) || (bpp === 32 && stride === width * 4)) {
      if ((dataPtr >>> 24) === 0x80) {
        bmpOffsets.push({ fileOffset: i, ramAddr: 0x80000000 + i, width, height, bpp, dataPtr });
      }
    }
  }
}

console.log(`Found ${bmpOffsets.length} bitmap structs.`);

// Search in code section (first 0x80000 bytes) for pointers to these structs (ramAddr)
const refs = [];
for (const bmp of bmpOffsets.slice(0, 10)) {
  for (let i = 0; i < 0x80000; i += 2) {
    if (p0.readUInt32LE(i) === bmp.ramAddr) {
      refs.push({ bmpRam: '0x' + bmp.ramAddr.toString(16), codeOffset: '0x' + i.toString(16), w: bmp.width, h: bmp.height });
    }
  }
}

console.log('Direct literal references to first 10 bitmaps:', refs);

// Also search for references to any bmp ramAddr
let allRefs = 0;
const matchedFuncs = new Set();
for (let i = 0; i < 0x80000; i += 4) {
  const val = p0.readUInt32LE(i);
  const match = bmpOffsets.find(b => b.ramAddr === val);
  if (match) {
    allRefs++;
    matchedFuncs.add('0x' + (i & ~0x1ff).toString(16)); // approx page/function
  }
}
console.log(`Total literal references to any bitmap struct: ${allRefs}`);
console.log('Approximate function areas:', Array.from(matchedFuncs).slice(0, 20));
