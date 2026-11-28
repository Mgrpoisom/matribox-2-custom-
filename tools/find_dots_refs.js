const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');

const needle = Buffer.from('0c922520', 'hex'); // 0x2025920c
let pos = 0;
while ((pos = fw.indexOf(needle, pos)) !== -1) {
  console.log('Found 0x2025920c at file offset: 0x' + pos.toString(16));
  pos += 4;
}

const needle2 = Buffer.from('0f922520', 'hex'); // 0x2025920f
pos = 0;
while ((pos = fw.indexOf(needle2, pos)) !== -1) {
  console.log('Found 0x2025920f at file offset: 0x' + pos.toString(16));
  pos += 4;
}
