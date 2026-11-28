const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Finding all occurrences of 480 (0x01E0) in P0 (< 0x80000):');
const matches = [];

for (let i = 0; i < 0x80000; i += 2) {
  // Check 16-bit word
  if (p0.readUInt16LE(i) === 480) {
    matches.push({ offset: '0x' + i.toString(16), type: 'uint16' });
  }
  // Check 32-bit word
  if (i + 4 <= p0.length && p0.readUInt32LE(i) === 480) {
    matches.push({ offset: '0x' + i.toString(16), type: 'uint32' });
  }
  // Check mov.w rX, #480 -> 1111 0.00 0100 .... 0... .... .... ....
  // In Thumb-2: mov.w rd, #480: 480 = 0x1e0 = (0x1e << 4) -> 0xf44f 0x7d70 etc.
}

console.log(`Found ${matches.length} matches:`, matches);
