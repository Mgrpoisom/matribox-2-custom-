const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

console.log('Searching for hardware peripheral register bases (0x400xxxxx):');
const periphs = new Map();

for (let i = 0; i < 0x80000; i += 4) {
  const val = p0.readUInt32LE(i);
  if ((val & 0xFFF00000) === 0x40000000) {
    const base = '0x' + (val & 0xFFFFF000).toString(16);
    periphs.set(base, (periphs.get(base) || 0) + 1);
  }
}

console.log('Peripheral base addresses found:');
for (const [base, count] of periphs.entries()) {
  console.log(`${base}: ${count} references`);
}
