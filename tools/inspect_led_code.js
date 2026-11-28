const fs = require('fs');

const fwFile = 'F:\\a-projetos\\matribox 2 custom\\QME-100_FW_USB_V1.3.0.bin';
const buffer = fs.readFileSync(fwFile);

const off = 0x3D99C;
const start = off - 128;
const end = off + 128;
const slice = buffer.slice(start, end);

console.log(`=== HEXDUMP EM 0x${off.toString(16).toUpperCase()} ===\n`);
for (let i = 0; i < slice.length; i += 16) {
    const chunk = slice.slice(i, i + 16);
    const hex = Array.from(chunk).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    const ascii = Array.from(chunk).map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.').join('');
    console.log(`${(start + i).toString(16).padStart(6, '0').toUpperCase()}:  ${hex.padEnd(48, ' ')}  |${ascii}|`);
}
