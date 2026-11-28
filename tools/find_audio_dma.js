const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Inspecting references to GPDMA (0x40004000) and I2S:');
for (let i = 0; i < 0x80000; i += 4) {
  const val = p0.readUInt32LE(i);
  if ((val & 0xFFFFF000) === 0x40004000) {
    console.log(`GPDMA literal 0x${val.toString(16)} at 0x${i.toString(16)}`);
  }
  if ((val & 0xFFFFF000) === 0x400a4000 || (val & 0xFFFFF000) === 0x400a2000) {
    console.log(`I2S literal 0x${val.toString(16)} at 0x${i.toString(16)}`);
  }
}
