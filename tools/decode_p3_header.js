const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

const p3_start = 0x37c084;
const p3_header = fw.slice(p3_start, p3_start + 0x434);

console.log('P3 header length:', p3_header.length);
// Let's print 32-bit words of p3_header
for (let i = 0; i < 0x80; i += 16) {
  const words = [];
  for (let j = 0; j < 4; j++) {
    words.push('0x' + p3_header.readUInt32LE(i + j * 4).toString(16).padStart(8, '0'));
  }
  console.log(`0x${i.toString(16).padStart(4, '0')}: ` + words.join(' '));
}
