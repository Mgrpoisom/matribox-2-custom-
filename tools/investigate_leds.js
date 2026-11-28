const fs = require('fs');

const fwFile = 'F:\\a-projetos\\matribox 2 custom\\QME-100_FW_USB_V1.3.0.bin';
const buffer = fs.readFileSync(fwFile);

console.log('=== INVESTIGAÇÃO DE LEDS E CORES (QME-100) ===\n');

// 1. Procurar por strings de LED e Cores
const keywords = ['LED', 'Led', 'led', 'Color', 'color', 'RGB', 'Rgb', 'Tap', 'TAP', 'Yellow', 'White', 'Cyan', 'Magenta'];
const results = {};

keywords.forEach(kw => {
    let pos = 0;
    const found = [];
    const bKw = Buffer.from(kw, 'latin1');
    while ((pos = buffer.indexOf(bKw, pos)) !== -1) {
        found.push(pos);
        pos += bKw.length;
    }
    if (found.length > 0 && found.length < 50) {
        results[kw] = found;
        console.log(`Palavra "${kw}": ${found.length} ocorrências`);
        found.slice(0, 5).forEach(offset => {
            const start = Math.max(0, offset - 12);
            const end = Math.min(buffer.length, offset + kw.length + 20);
            const snippet = buffer.slice(start, end).toString('latin1').replace(/[\x00-\x1F]/g, '.');
            console.log(`   [0x${offset.toString(16).toUpperCase()}] ...${snippet}...`);
        });
    }
});

// 2. Investigar a rotina do Tap Tempo (onde ele define a cor do LED)
console.log('\n--- Referências ao Tap Tempo ---');
let pos = 0;
const tapOffsets = [];
const bTap = Buffer.from('Tap Tempo', 'latin1');
while ((pos = buffer.indexOf(bTap, pos)) !== -1) {
    tapOffsets.push(pos);
    pos += bTap.length;
}
tapOffsets.forEach(off => {
    console.log(`[0x${off.toString(16).toUpperCase()}] "Tap Tempo"`);
    // Mostrar 64 bytes antes e depois em hex
    const start = Math.max(0, off - 32);
    const end = Math.min(buffer.length, off + 48);
    const slice = buffer.slice(start, end);
    console.log(slice.toString('hex').match(/../g).join(' '));
});
