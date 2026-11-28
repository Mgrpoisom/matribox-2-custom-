const fs = require('fs');
const fwValeton = fs.readFileSync('F:/Downloads/1768267794297.GP-200LT Firmware V1.8.0/GP-200LT Firmware V1.8.0.bin');

const codeStart = 0x593144 + 0xd8;
const codeLen = 0x8ac;
const code = fwValeton.slice(codeStart, codeStart + codeLen);

console.log('Vibrato T code length:', code.length);

// Check all 32-bit constants in literal pools
console.log('32-bit constants in Vibrato T code:');
for (let i = 0; i < code.length - 3; i += 4) {
  const val = code.readUInt32LE(i);
  if (val > 0x10000000) {
    console.log(`+0x${i.toString(16)}: 0x${val.toString(16)}`);
  }
}
