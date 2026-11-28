const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In 0x33000 to 0x34000, print all literal pool entries (words)
console.log('32-bit values in 0x33400..0x33800:');
for (let i = 0x33400; i < 0x33800; i += 4) {
  const val = p0.readUInt32LE(i);
  if ((val >>> 28) === 0xE || (val >>> 28) === 0x4 || (val >>> 28) === 0x2 || (val >>> 28) === 0x8) {
    console.log(`0x${i.toString(16)}: 0x${val.toString(16)}`);
  }
}
