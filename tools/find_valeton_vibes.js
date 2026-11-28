const fs = require('fs');
const fwValeton = fs.readFileSync('F:/Downloads/1768267794297.GP-200LT Firmware V1.8.0/GP-200LT Firmware V1.8.0.bin');

for (let i = 0; i < fwValeton.length - 0x100; i += 4) {
  if (fwValeton.readUInt32LE(i) === 0xffaa55aa) {
    const id = fwValeton.readUInt32LE(i + 16);
    const titleRel = fwValeton.readUInt32LE(i + 20);
    const titlePos = i + titleRel - 0x24;
    let title = '';
    for (let j = 0; j < 32; j++) {
      const c = fwValeton[titlePos + j];
      if (!c) break;
      title += String.fromCharCode(c);
    }
    if (/vib|roto|trem/i.test(title)) {
      const totalSize = fwValeton.readUInt32LE(i - 0x20);
      const numParams = fwValeton.readUInt32LE(i + 32);
      console.log(`Offset: 0x${i.toString(16)} | ID: 0x${id.toString(16).padStart(8, '0')} | Title: "${title.padEnd(16)}" | Params: ${numParams} | Size: 0x${totalSize.toString(16)}`);
    }
  }
}
