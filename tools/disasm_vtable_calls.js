const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// In SDRAM:
// sdramFileBase = 0x334a1
// 0x38985 - 0x334a1 = 0x54e4 (SDRAM 0x800054e4)
// Let's check instructions before 0x38985
const off1 = 0x38985;
console.log('--- SDRAM at 0x38985 (file offset) ---');
for (let i = off1 - 32; i < off1 + 32; i += 4) {
  const val = fw.readUInt32LE(i);
  console.log(`0x${i.toString(16)}: 0x${val.toString(16).padStart(8, '0')} (${fw.subarray(i, i+4).toString('hex')})`);
}

const off2 = 0x396d1;
console.log('--- SDRAM at 0x396d1 (file offset) ---');
for (let i = off2 - 32; i < off2 + 32; i += 4) {
  const val = fw.readUInt32LE(i);
  console.log(`0x${i.toString(16)}: 0x${val.toString(16).padStart(8, '0')} (${fw.subarray(i, i+4).toString('hex')})`);
}
