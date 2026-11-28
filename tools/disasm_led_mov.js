const fs = require('fs');

const fwFile = 'F:\\a-projetos\\matribox 2 custom\\QME-100_FW_USB_V1.3.0.bin';
const buffer = fs.readFileSync(fwFile);

const off1 = 0x40C1A;
const off2 = 0x40C54;

console.log('=== DESMONTAGEM DAS INSTRUÇÕES DE COR DO FOOTSWITCH ===\n');

const slice1 = buffer.slice(off1, off1 + 16);
const slice2 = buffer.slice(off2, off2 + 16);

console.log(`Instrução 1 [0x${off1.toString(16).toUpperCase()}]: ${slice1.toString('hex').match(/../g).join(' ')}`);
console.log(`Instrução 2 [0x${off2.toString(16).toUpperCase()}]: ${slice2.toString('hex').match(/../g).join(' ')}`);
