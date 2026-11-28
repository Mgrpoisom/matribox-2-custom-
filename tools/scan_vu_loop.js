const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In ARM Thumb-2:
// Loop bound: cmp rX, #16 (0x2810), cmp rX, #18 (0x2812), cmp rX, #20 (0x2814), cmp rX, #14 (0x280e)
// Or subs rX, #1, bne
// Or loop with step: adds rX, #6 or #8 or #10 (adds rX, #6 is 0x3X06)

console.log('Searching for candidate VU meter drawing loops in Partition 0...');

const candidates = [];

for (let i = 0; i < p0.length - 128; i += 2) {
  // Check for cmp rX, #16 or #18 or #20
  const instr = p0.readUInt16LE(i);
  const isCmp16 = (instr & 0xFFF8) === 0x2810; // cmp r0..r7, #16
  const isCmp18 = (instr & 0xFFF8) === 0x2812; // cmp r0..r7, #18
  const isCmp14 = (instr & 0xFFF8) === 0x280E; // cmp r0..r7, #14
  const isCmp20 = (instr & 0xFFF8) === 0x2814; // cmp r0..r7, #20

  if (isCmp16 || isCmp18 || isCmp14 || isCmp20) {
    // Check if within +/- 64 bytes there are color constants or small Y coords
    const window = p0.slice(Math.max(0, i - 64), Math.min(p0.length, i + 64));
    let hasColor = false;
    let hasSmallCoord = false;
    
    for (let j = 0; j < window.length - 2; j += 2) {
      const val = window.readUInt16LE(j);
      // Colors: 0x07e0 (Green), 0xf800 (Red), 0xffe0 (Yellow)
      if (val === 0x07e0 || val === 0xf800 || val === 0xffe0) {
        hasColor = true;
      }
      // Small Y coordinate (4, 6, 8, 10, 12)
      if (val >= 4 && val <= 16) {
        hasSmallCoord = true;
      }
    }

    if (hasColor || hasSmallCoord) {
      candidates.push({
        offset: '0x' + i.toString(16),
        instr: '0x' + instr.toString(16),
        hasColor,
        hasSmallCoord
      });
    }
  }
}

console.log(`Found ${candidates.length} candidates.`);
console.log('Top candidates with both color and small coord:');
const prime = candidates.filter(c => c.hasColor && c.hasSmallCoord);
console.log(`Prime candidates: ${prime.length}`, prime.slice(0, 30));
