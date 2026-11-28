const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

const itcmSize = fw.readUInt32LE(0x80 + 0x0c);
const sdramFileBase = 0x80 + 0x20 + itcmSize;
console.log('sdramFileBase: 0x' + sdramFileBase.toString(16));

// Check SDRAM offset 0x1a0b0
const cave1 = sdramFileBase + 0x1a0b0;
console.log('Cave 1 at 0x' + cave1.toString(16) + ' (SDRAM 0x8001a0b0):', fw.subarray(cave1, cave1 + 32).toString('hex'));

const cave2 = sdramFileBase + 0x1e7e0;
console.log('Cave 2 at 0x' + cave2.toString(16) + ' (SDRAM 0x8001e7e0):', fw.subarray(cave2, cave2 + 32).toString('hex'));
