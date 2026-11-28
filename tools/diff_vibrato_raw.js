const fs = require('fs');

const fwValeton = fs.readFileSync('F:/Downloads/1768267794297.GP-200LT Firmware V1.8.0/GP-200LT Firmware V1.8.0.bin');
const fwMatri = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// Matribox Vibrato: 0x4fb690
// Valeton Vibrato: 0x5928d8
// Size is 0x86c (2156)

const vMatri = fwMatri.slice(0x4fb690, 0x4fb690 + 0x86c);
const vValeton = fwValeton.slice(0x5928d8, 0x5928d8 + 0x86c);

console.log('Comparing Matribox Vibrato and Valeton Vibrato byte-by-byte:');
let diffs = [];
for (let i = 0; i < 0x86c; i++) {
  if (vMatri[i] !== vValeton[i]) {
    diffs.push({
      offset: '0x' + i.toString(16),
      matri: '0x' + vMatri[i].toString(16).padStart(2, '0'),
      valeton: '0x' + vValeton[i].toString(16).padStart(2, '0')
    });
  }
}

console.log(`Total diff bytes: ${diffs.length}`);
console.log('Diffs:', diffs);
