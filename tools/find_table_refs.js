const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In full firmware, offset was 0x314C00 to 0x317500
// In P0, that is (0x314C00 - 0x80) = 0x314B80 to (0x317500 - 0x80) = 0x317480
// RAM base = 0x80000000 + 0x314B80 = 0x80314b80

console.log('Searching for any 32-bit word in P0 code (< 0x80000) that points into 0x80314000..0x80318000:');
const matches = [];

for (let i = 0; i < 0x80000; i += 2) {
  const val = p0.readUInt32LE(i);
  if (val >= 0x80314000 && val <= 0x80318000) {
    matches.push({ codeOffset: '0x' + i.toString(16), pointsTo: '0x' + val.toString(16) });
  }
}

console.log(`Found ${matches.length} matches:`, matches);
