const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// In Matribox II, Vibrato is at 0x4fb690
// Let's inspect 0x4fb660 to 0x4fb760
console.log('Vibrato metadata block around 0x4fb690:');
const slice = fw.slice(0x4fb660, 0x4fb700);
for (let i = 0; i < slice.length; i += 16) {
  const addr = 0x4fb660 + i;
  console.log(`0x${addr.toString(16)}: ` + slice.slice(i, i + 16).toString('hex') + ' | ' + slice.slice(i, i + 16).toString('ascii').replace(/[^\x20-\x7e]/g, '.'));
}
