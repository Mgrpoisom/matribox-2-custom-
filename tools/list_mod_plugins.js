const fs = require('fs');

const fwValeton = fs.readFileSync('F:/Downloads/1768267794297.GP-200LT Firmware V1.8.0/GP-200LT Firmware V1.8.0.bin');
const fwMatri = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

function listModPlugins(buf, name) {
  console.log(`\n================== MOD PLUGINS IN ${name} ==================`);
  for (let i = 0; i < buf.length - 0x100; i += 4) {
    if (buf.readUInt32LE(i) === 0xffaa55aa) {
      const id = buf.readUInt32LE(i + 16);
      // MOD effects typically have ID starting with 0x0400xxxx
      if ((id & 0xFF000000) === 0x04000000) {
        const titleRel = buf.readUInt32LE(i + 20);
        const titlePos = i + titleRel - 0x24;
        let title = '';
        for (let j = 0; j < 32; j++) {
          const c = buf[titlePos + j];
          if (!c) break;
          title += String.fromCharCode(c);
        }
        const totalSize = buf.readUInt32LE(i - 0x20);
        const numParams = buf.readUInt32LE(i + 32);
        console.log(`ID: 0x${id.toString(16).padStart(8, '0')} | Title: "${title.padEnd(16)}" | Params: ${numParams} | Size: 0x${totalSize.toString(16)} | Offset: 0x${i.toString(16)}`);
      }
    }
  }
}

listModPlugins(fwMatri, 'Matribox II');
listModPlugins(fwValeton, 'Valeton GP-200LT');
