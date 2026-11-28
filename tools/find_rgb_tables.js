const fs = require('fs');

const fwFile = 'F:\\a-projetos\\matribox 2 custom\\QME-100_FW_USB_V1.3.0.bin';
const buffer = fs.readFileSync(fwFile);

console.log('=== BUSCA POR TABELAS DE CORES RGB NA PARTIÇÃO 0 ===\n');

// Vamos procurar por tabelas de cores comumente usadas em pedaleiras:
// Amarelo: (255, 255, 0) -> FF FF 00 ou FF FF 00 FF (RGBA) ou 00 FF FF (BGR)
// Vermelho: FF 00 00
// Verde:    00 FF 00
// Azul:     00 00 FF
// Branco:   FF FF FF

const p0 = buffer.slice(128, 3264516);

// Buscar padrões de 4 bytes RGBA ou 3 bytes RGB
const patterns = [
    { name: 'RGB Amarelo (FF FF 00)', bytes: Buffer.from([0xFF, 0xFF, 0x00]) },
    { name: 'BGR Amarelo (00 FF FF)', bytes: Buffer.from([0x00, 0xFF, 0xFF]) },
    { name: 'RGBA Amarelo (FF FF 00 FF)', bytes: Buffer.from([0xFF, 0xFF, 0x00, 0xFF]) },
    { name: 'RGB565 Amarelo (FF E0)', bytes: Buffer.from([0xFF, 0xE0]) }
];

patterns.forEach(pat => {
    let pos = 0;
    const matches = [];
    while ((pos = p0.indexOf(pat.bytes, pos)) !== -1) {
        matches.push(pos);
        pos += pat.bytes.length;
    }
    console.log(`Padrão ${pat.name}: ${matches.length} ocorrências`);
    matches.slice(0, 10).forEach(offset => {
        const fileOff = 128 + offset;
        const slice = buffer.slice(fileOff - 8, fileOff + 16);
        console.log(`   [0x${fileOff.toString(16).toUpperCase()}] ${slice.toString('hex').match(/../g).join(' ')}`);
    });
});
