const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In find_color_clusters.js, we saw headers like:
// 8e 00 (width=142) 28 00 (height=40) or similar
// Let's inspect the bytes around 0x230ab0 - 0x231200
console.log('Bytes around 0x230ab0:');
const slice = p0.slice(0x230a90, 0x230b50);
console.log(slice.toString('hex'));

// Let's look for repeated header structures
// Often: [uint16 width, uint16 height, uint16 stride, uint16 format, uint32 dataPtr...]
