const fs = require('fs');

const fwFile = 'F:\\a-projetos\\matribox 2 custom\\QME-100_FW_USB_V1.3.0.bin';
const buffer = fs.readFileSync(fwFile);

console.log('=== INVESTIGAÇÃO DE REGISTRADORES E CORES DE LED ===\n');

// 1. Procurar por padrões de cores RGB na Partição 0 (até 0x310000)
// Amarelo típico: [0xFF, 0xFF, 0x00] ou [0x00, 0xFF, 0xFF] ou [4]
// Branco típico:  [0xFF, 0xFF, 0xFF] ou [7]

const p0 = buffer.slice(128, 3264516);

// Procurar sequências de cores de blocos
// Ex: WAH=Yellow/Red, COMP=Blue, DRIVE=Green/Yellow, AMP=Red, CAB=Orange, MOD=Cyan, DLY=Blue, RVB=Purple
const colorSequences = [];
for (let i = 0; i < p0.length - 8; i++) {
    // Sequência de índices de cores de 0 a 7
    if (p0[i] === 4 && p0[i+1] === 1 && p0[i+2] === 2 && p0[i+3] === 3) {
        colorSequences.push(i);
    }
}

console.log(`Sequências de tabela de cores encontradas: ${colorSequences.length}`);

// Procurar por constantes de PWM ou GPIO para os footswitches
console.log('\nProcurando referências aos Footswitches na Partição 0...');
const fsStrings = ['FS1', 'FS2', 'FS 1', 'FS 2', 'TAP', 'BPM', 'Tempo'];
fsStrings.forEach(s => {
    let pos = 0;
    let count = 0;
    while ((pos = p0.indexOf(s, pos)) !== -1) {
        count++;
        if (count <= 3) {
            console.log(`[0x${(128 + pos).toString(16).toUpperCase()}] "${s}"`);
        }
        pos += s.length;
    }
    console.log(`Termo "${s}": ${count} ocorrências em P0`);
});
