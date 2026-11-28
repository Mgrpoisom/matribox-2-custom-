const fs = require('fs');

const inFile = 'F:\\a-projetos\\matribox 2 custom\\firmware\\modified\\QME-100_PTBR_V1.3.0.bin';
const buffer = fs.readFileSync(inFile);

console.log('=== PREPARANDO IMAGEM WHITELED BETA ===\n');

// Copiar para o scratch
const scratchOut = 'C:\\Users\\kalle\\.gemini\\antigravity\\scratch\\matribox2-firmware-mod\\firmware\\modified\\QME-100_WHITELED_BETA_V1.3.0.bin';
fs.writeFileSync(scratchOut, buffer);
console.log(`[OK] Imagem gerada no scratch: ${scratchOut}`);
