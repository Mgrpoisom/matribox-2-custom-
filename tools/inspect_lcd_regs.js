const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Inspecting references to 0x40008000 (LCD Controller):');

for (let i = 0; i < 0x80000; i += 4) {
  const val = p0.readUInt32LE(i);
  if ((val & 0xFFFFF000) === 0x40008000) {
    console.log(`Found literal 0x${val.toString(16)} at code offset 0x${i.toString(16)}`);
  }
}
