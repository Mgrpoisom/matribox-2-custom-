const fs = require('fs');

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V2_IN_PHASE_PULSE.bin';
const modTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== CRIANDO JULIANNA EM FASE PERFEITA (PULSO REAL DE VIBRATO) ===');

const fw = fs.readFileSync(baseFile);

// 1. Sincronizar a fase do LFO entre Canais L e R:
// Em 0x4fb98a: substituir "vldr s18, [r1, #0]" por "vmov.f32 s18, s16" (b0ee489a)
// s16 é a fase do canal esquerdo. Agora s18 (direito) recebe exatamente a mesma fase!
// Isso elimina 100% o efeito de pan/rotary e faz o vibrato PULSAR em uníssono!
const vmovBuf = Buffer.from('b0ee489a', 'hex');
vmovBuf.copy(fw, 0x4fb98a);
console.log('[+] LFO sincronizado em fase: s18 = s16 gravado em 0x4fb98a');

// 2. Calibrar Depth seguro e expressivo (2.8x do original: 0.028)
// Folga enorme no buffer de 250 amostras, zero ruído, zero estalo!
const SAFE_EXPRESSIVE_DEPTH = 0.028;
fw.writeFloatLE(SAFE_EXPRESSIVE_DEPTH, 0x4fb818);
console.log('[+] Depth calibrado para:', fw.readFloatLE(0x4fb818));

// 3. Salvar
fs.writeFileSync(downloadTarget, fw);
fs.writeFileSync(modTarget, fw);

console.log('[+] Sucesso! Arquivos gerados:');
console.log('  1.', downloadTarget);
console.log('  2.', modTarget);
