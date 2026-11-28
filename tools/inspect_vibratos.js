const fs = require('fs');

const gpBuf = fs.readFileSync('F:/Downloads/1768267794297.GP-200LT Firmware V1.8.0/GP-200LT Firmware V1.8.0.bin');
const qmeBuf = fs.existsSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin') 
  ? fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin')
  : fs.readFileSync('firmware/modified/QME-100_PTBR_V1.3.0.bin');

console.log('GP-200LT len:', gpBuf.length);
console.log('QME-100 len:', qmeBuf.length);

function findPlugins(buf, name) {
  console.log('\n========================================');
  console.log('--- Plugins in ' + name + ' matching vibra/roto ---');
  console.log('========================================');
  const magic = 0xFFAA55AA;
  let count = 0;
  for (let i = 0; i < buf.length - 128; i += 4) {
    if (buf.readUInt32LE(i) === magic) {
      const id = buf.readUInt32LE(i + 4);
      let pluginName = '';
      for (let j = 0; j < 32; j++) {
        const c = buf[i + 8 + j];
        if (c === 0) break;
        if (c >= 32 && c <= 126) pluginName += String.fromCharCode(c);
      }
      if (/vib|roto/i.test(pluginName)) {
        count++;
        const totalSize = buf.readUInt32LE(i + 40);
        const codeSize = buf.readUInt32LE(i + 44);
        const numParams = buf[i + 48];
        console.log(`\nPlugin: "${pluginName}" | ID: 0x${id.toString(16)} | File Offset: 0x${i.toString(16)}`);
        console.log(`TotalSize: 0x${totalSize.toString(16)} (${totalSize} B) | CodeSize: 0x${codeSize.toString(16)} (${codeSize} B) | Params: ${numParams}`);
        
        // Let's dump the first 64 bytes of plugin header
        console.log('Header hex: ' + buf.slice(i, i + 64).toString('hex'));
      }
    }
  }
  console.log(`\nTotal matching plugins in ${name}: ${count}`);
}

findPlugins(gpBuf, 'GP-200LT');
findPlugins(qmeBuf, 'QME-100');
