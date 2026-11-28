const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// Search for 262c around 0xb100..0xb300
for (let i = 0xb100; i < 0xb300; i++) {
  if (fw[i] === 0x26 && fw[i+1] === 0x2c) {
    console.log(`Found 'cmp r4, #0x26' (262c) at file offset 0x${i.toString(16)}`);
    console.log('Surrounding 16 bytes:', fw.subarray(i - 4, i + 12).toString('hex'));
  }
}
