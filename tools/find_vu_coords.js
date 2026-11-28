const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In Matribox II, the LCD is likely 320x240 or 480x272 or 480x320
// The two bars are drawn vertically along the right border.
// That means X coordinate is close to screen width (e.g. 300..319 or 460..479).
// Let's search for constants like 305..318 or 465..478 in P0 code!

function searchNear(minX, maxX, label) {
  const matches = [];
  for (let i = 0; i < p0.length - 2; i += 2) {
    const val = p0.readUInt16LE(i);
    if (val >= minX && val <= maxX) {
      matches.push({ offset: '0x' + i.toString(16), val });
    }
  }
  console.log(`${label} (${minX}..${maxX}): ${matches.length} occurrences`);
  return matches;
}

const near480 = searchNear(460, 478, 'X near 480');
const near320 = searchNear(305, 318, 'X near 320');
