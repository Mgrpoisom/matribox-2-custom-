const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// In HTFW container:
// Header is 128 bytes (0x80)
// Let's inspect bytes 0 to 128
console.log('HTFW header (128 bytes):');
for (let i = 0; i < 128; i += 16) {
  console.log(i.toString(16).padStart(4, '0') + ': ' + fw.slice(i, i + 16).toString('hex') + ' | ' + fw.slice(i, i + 16).toString('ascii').replace(/[^\x20-\x7e]/g, '.'));
}
