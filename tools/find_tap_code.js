const fs = require('fs');

const fwFile = 'F:\\a-projetos\\matribox 2 custom\\QME-100_FW_USB_V1.3.0.bin';
const buffer = fs.readFileSync(fwFile);

console.log('=== BUSCA DE FUNÇÕES DE TAP TEMPO / LED NA PARTIÇÃO 0 ===\n');

// Vamos pesquisar sequências de instruções ARM Cortex-M / Cortex-A
// O Tap Tempo calcula intervalo entre toques (ms) e comanda o LED piscar (Timer/Blink)
const matches = [];
let pos = 0;
while ((pos = buffer.indexOf('TAP', pos)) !== -1) {
    matches.push(pos);
    pos += 3;
}

console.log(`Ocorrências de 'TAP': ${matches.length}`);
matches.forEach(m => {
    if (m < 0x310000) { // Dentro da Partição 0 (Código Executável)
        const snippet = buffer.slice(m - 8, m + 24).toString('latin1').replace(/[\x00-\x1F]/g, '.');
        console.log(`[0x${m.toString(16).toUpperCase()}] ${snippet}`);
    }
});
