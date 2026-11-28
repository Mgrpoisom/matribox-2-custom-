const fs = require('fs');

const fwFile = 'F:\\a-projetos\\matribox 2 custom\\QME-100_FW_USB_V1.3.0.bin';
const buffer = fs.readFileSync(fwFile);

const start = 0x40BA0;
const end = 0x40C60;
const slice = buffer.slice(start, end);

console.log('=== TABELA DE CONTROLE DE HARDWARE EM 0x40BA0 ===\n');
for (let i = 0; i < slice.length; i += 16) {
    const chunk = slice.slice(i, i + 16);
    const hex = Array.from(chunk).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
    const ascii = Array.from(chunk).map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.').join('');
    console.log(`${(start + i).toString(16).padStart(6, '0').toUpperCase()}:  ${hex.padEnd(48, ' ')}  |${ascii}|`);
}
