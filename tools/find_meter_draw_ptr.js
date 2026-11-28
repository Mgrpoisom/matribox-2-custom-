const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// Search for pointer 0x0000b0bf (Thumb address of FUN_0000b0be)
const needle = Buffer.from('bfb00000', 'hex');
let pos = 0;
while ((pos = fw.indexOf(needle, pos)) !== -1) {
  console.log('Found 0x0000b0bf at file offset: 0x' + pos.toString(16));
  pos += 4;
}
