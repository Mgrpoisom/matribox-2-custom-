const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const targetStr = 'Please try to reorganizeyour effect chain.';
const idx = p0.indexOf(targetStr);
console.log(`String '${targetStr}' found at P0 offset: 0x${idx.toString(16)} (RAM: 0x${(0x80000000 + idx).toString(16)})`);

const targetAddr = 0x80000000 + idx;

// Search for references to this address
const refs = [];
for (let i = 0; i < p0.length - 4; i += 2) {
  if (p0.readUInt32LE(i) === targetAddr) {
    refs.push('0x' + i.toString(16));
  }
}
console.log('Direct literal references to DSP warning string:', refs);
