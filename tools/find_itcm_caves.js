const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

const itcmStart = 0x80 + 0x20;
const itcmSize = fw.readUInt32LE(0x80 + 0x0c);
const itcm = fw.subarray(itcmStart, itcmStart + itcmSize);

console.log('Searching zero caves in ITCM (size ' + itcm.length + '):');
let runStart = -1;
for (let i = 0; i < itcm.length; i++) {
  if (itcm[i] === 0x00) {
    if (runStart === -1) runStart = i;
  } else {
    if (runStart !== -1) {
      const len = i - runStart;
      if (len >= 32) {
        console.log(`ITCM cave at 0x${runStart.toString(16)} (file offset 0x${(itcmStart + runStart).toString(16)}), length: ${len} bytes`);
      }
      runStart = -1;
    }
  }
}
