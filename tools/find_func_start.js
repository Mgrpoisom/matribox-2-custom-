const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Look backwards from 0x28efa to find push or stmdb
for (let i = 0x28efa; i >= 0x28c00; i -= 2) {
  const w = p0.readUInt16LE(i);
  // push {..., lr} is (w & 0xff00) === 0xb500
  // or stmdb sp!, {..., lr} is w === 0xe92d
  if ((w & 0xff00) === 0xb500 || w === 0xe92d) {
    console.log(`Function prologue found at 0x${i.toString(16)}: 0x${w.toString(16)}`);
    break;
  }
}
