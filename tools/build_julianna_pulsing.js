const fs = require('fs');

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V2_PULSING_VIBRATO.bin';
const modTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== CRIANDO VERSÃO JULIANNA PULSANTE (EM FASE / SEM PANNING) ===');

const fw = fs.readFileSync(baseFile);

// 1. Sincronizar Canal Direito com o Esquerdo (NOP no Hook do Right para manter s0 em ambos):
// Em 0x4fba4c: substituir o jump para o trampolim por NOP.W (0xbf00bf00)
// Assim, o canal direito recebe exatamente o mesmo s0 do canal esquerdo, pulsando em uníssono!
const nopBuffer = Buffer.from('00bf00bf', 'hex');
nopBuffer.copy(fw, 0x4fba4c);
console.log('[+] Hook Right em 0x4fba4c substituído por NOP (canais L e R em fase perfeita!)');

// 2. Calibrar Depth expressivo e encorpado: 0.050 (5x do original)
const PULSING_DEPTH = 0.050;
fw.writeFloatLE(PULSING_DEPTH, 0x4fb818);
console.log('[+] Depth calibrado para:', fw.readFloatLE(0x4fb818));

// 3. Salvar
fs.writeFileSync(downloadTarget, fw);
fs.writeFileSync(modTarget, fw);

console.log('[+] Sucesso! Arquivos gerados com sucesso:');
console.log('  1.', downloadTarget);
console.log('  2.', modTarget);
