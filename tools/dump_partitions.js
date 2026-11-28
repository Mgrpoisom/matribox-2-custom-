const fs = require('fs');
const fwMatri = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// Partition 3 starts where?
// Let's check HTFW partition table at beginning of firmware (0x00 to 0x200)
console.log('HTFW header:', fwMatri.slice(0, 0x100).toString('hex'));

for (let p = 0; p < 8; p++) {
  const off = 0x20 + p * 0x20;
  const partName = fwMatri.slice(off, off + 8).toString('ascii').replace(/\0/g, '');
  const partOffset = fwMatri.readUInt32LE(off + 8);
  const partSize = fwMatri.readUInt32LE(off + 12);
  const flags = fwMatri.readUInt32LE(off + 16);
  if (partName) {
    console.log(`Partition ${p}: name="${partName}", offset=0x${partOffset.toString(16)}, size=0x${partSize.toString(16)} (${partSize} B)`);
  }
}
