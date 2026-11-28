const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Check if there is an array of 32-bit pointers pointing into 0x80314000..0x80318000
const tables = [];
for (let i = 0x300000; i < 0x315000; i += 4) {
  const val = p0.readUInt32LE(i);
  if (val >= 0x80314000 && val <= 0x80318000) {
    tables.push({ offset: '0x' + i.toString(16), pointsTo: '0x' + val.toString(16) });
  }
}

console.log(`Found ${tables.length} pointers to the string table area:`);
console.log(tables.slice(0, 30));
