const fs = require('fs');

const fwValeton = fs.readFileSync('F:/Downloads/1768267794297.GP-200LT Firmware V1.8.0/GP-200LT Firmware V1.8.0.bin');
const fwMatri = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

function parsePlugin(buf, offset, label) {
  console.log(`\n======================================================`);
  console.log(`Plugin: ${label} at 0x${offset.toString(16)}`);
  console.log(`======================================================`);
  
  const totalSize = buf.readUInt32LE(offset - 0x20);
  const hdrSize = buf.readUInt32LE(offset - 0x1c);
  const codeSize = buf.readUInt32LE(offset - 0x18);
  const ramSize = buf.readUInt32LE(offset - 0x14);
  const pluginId = buf.readUInt32LE(offset - 0x10);
  
  console.log(`Header: magic=0x${buf.readUInt32LE(offset).toString(16)}`);
  console.log(`ID: 0x${pluginId.toString(16)} | TotalSize: 0x${totalSize.toString(16)} (${totalSize}) | HdrSize: 0x${hdrSize.toString(16)} | CodeSize: 0x${codeSize.toString(16)} | RamSize: 0x${ramSize.toString(16)}`);
  
  const initFunc = buf.readUInt32LE(offset + 4);
  const processFunc = buf.readUInt32LE(offset + 8);
  const exitFunc = buf.readUInt32LE(offset + 12);
  const idInHdr = buf.readUInt32LE(offset + 16);
  const titleRelOffset = buf.readUInt32LE(offset + 20);
  const descRelOffset = buf.readUInt32LE(offset + 24);
  const numParams = buf.readUInt32LE(offset + 32);
  
  // Title string
  const titlePos = offset + titleRelOffset - 0x24;
  let title = '';
  for (let i = 0; i < 32; i++) {
    const c = buf[titlePos + i];
    if (!c) break;
    title += String.fromCharCode(c);
  }
  
  console.log(`Functions: init=0x${initFunc.toString(16)}, process=0x${processFunc.toString(16)}, exit=0x${exitFunc.toString(16)}`);
  console.log(`Title: "${title}" (at rel +0x${titleRelOffset.toString(16)}, abs 0x${titlePos.toString(16)})`);
  console.log(`NumParams: ${numParams}`);
  
  // Dump params
  for (let p = 0; p < numParams; p++) {
    const pOff = offset + 0x28 + p * 0x18;
    const nameRel = buf.readUInt32LE(pOff);
    const min = buf.readFloatLE(pOff + 4);
    const max = buf.readFloatLE(pOff + 8);
    const step = buf.readFloatLE(pOff + 12);
    const def = buf.readFloatLE(pOff + 16);
    const flags = buf.readUInt32LE(pOff + 20);
    
    const namePos = offset + nameRel - 0x24;
    let paramName = '';
    for (let i = 0; i < 32; i++) {
      const c = buf[namePos + i];
      if (!c) break;
      paramName += String.fromCharCode(c);
    }
    console.log(`  Param[${p}]: "${paramName}" [${min.toFixed(2)} .. ${max.toFixed(2)}, def=${def.toFixed(2)}] flags=0x${flags.toString(16)}`);
  }
  
  // Look at the code section
  const codeStart = offset + hdrSize;
  console.log(`Code start: 0x${codeStart.toString(16)} (size: 0x${codeSize.toString(16)})`);
  
  // Look for 0x2024xxxx in the code section
  const ramRefs = [];
  for (let i = 0; i < codeSize - 3; i += 2) {
    // Check 32-bit words
    const w = buf.readUInt32LE(codeStart + i);
    if ((w & 0xFFFF0000) === 0x20240000 || (w & 0xFFFF0000) === 0x20250000 || (w & 0xFFFF0000) === 0x20200000) {
      ramRefs.push({ offset: codeStart + i, relOffset: i, val: '0x' + w.toString(16) });
    }
  }
  console.log(`Direct 32-bit RAM literal references in code (${ramRefs.length}):`, ramRefs);
}

parsePlugin(fwMatri, 0x4fb690, 'Matribox II - Vibrato');
parsePlugin(fwValeton, 0x5928d8, 'GP-200LT - Vibrato');
parsePlugin(fwValeton, 0x593144, 'GP-200LT - Vibrato T');
