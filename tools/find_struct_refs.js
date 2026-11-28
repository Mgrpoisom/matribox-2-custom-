const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In SDRAM: 0x802f27fc
// In file: offset in P0 is 0x2f27fc
console.log('Searching for references to 0x802f27fc in P0:');
const matches = [];

for (let i = 0; i < p0.length - 8; i += 2) {
  // Check literal pool 32-bit word
  if (p0.readUInt32LE(i) === 0x802f27fc) {
    matches.push({ offset: '0x' + i.toString(16), type: 'literal' });
  }
  // Check movw / movt pair:
  // movw rX, #0x27fc -> 0xf240 or 0xf242 etc
  // movt rX, #0x802f -> 0xf2c8
  const w1 = p0.readUInt16LE(i);
  const w2 = p0.readUInt16LE(i + 2);
  if ((w1 & 0xFBF0) === 0xF240 && (w2 & 0x8FFF) === 0x07FC) { // lower 16 bits = 0x27fc
    matches.push({ offset: '0x' + i.toString(16), type: 'movw 0x27fc' });
  }
}

console.log(`Matches found: ${matches.length}`, matches);
