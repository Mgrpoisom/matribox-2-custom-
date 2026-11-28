const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In ARM Thumb-2:
// vabs.f32 s0, s0 is 0xeeb0 0x0ac0 (bytes: b0 ee c0 0a)
// vabs.f32 s1, s1 is 0xeeb0 0x0ae1 (bytes: b0 ee e1 0a)
// vabs.f32 s2, s2 is 0xeeb0 0x1ac0 (bytes: b0 ee c0 1a)

const needle = Buffer.from([0xb0, 0xee]);
let count = 0;
let offsets = [];
for (let i = 0; i < p0.length - 4; i += 2) {
  if (p0[i] === 0xb0 && p0[i + 1] === 0xee) {
    count++;
    offsets.push('0x' + i.toString(16));
  }
}
console.log(`vabs / vneg instructions found: ${count}`, offsets.slice(0, 15));
