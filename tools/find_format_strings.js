const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In Matribox II, let's search for functions that format numbers:
// sprintf / itoa format strings: "%d", "%s", "%02d", "%d%%"
console.log('Searching for format strings in P0:');
for (let i = 0; i < p0.length - 8; i++) {
  if (p0[i] === 0x25) { // '%'
    const s = p0.slice(i, i + 8).toString('latin1').split('\0')[0];
    if (s.length >= 2 && s.length <= 8 && /%[0-9]*[a-zA-Z%]/.test(s)) {
      console.log(`Format string "${s}" at offset 0x${i.toString(16)} (RAM: 0x${(0x80000000 + i).toString(16)})`);
    }
  }
}
