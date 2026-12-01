/**
 * BUILD JULIANNA PURE FACTORY CLEAN (ZERO ESTRONDO / ZERO POP)
 * 
 * Correção Definitiva do Estrondo ao Mudar de Preset:
 * - O estrondo era causado EXCLUSIVAMENTE pelo trampolim do D-C-V em 0x4fba36 e 0x4fba4c
 *   que usava o registrador s21 como se fosse áudio limpo. Na troca de preset, o emWin
 *   deixava um número alto em s21, disparando o estrondo no fone!
 * - Ao restaurar a fórmula original de fábrica do DSP (vmul.f32 s0, s2, s20):
 *   1. O som de Vibrato continua com a calibração perfeita de Depth (0.028) que o usuário adorou!
 *   2. ZERO trampolins, ZERO registradores soltos.
 *   3. ZERO estrondo / ZERO pop ao trocar de preset! Silêncio absoluto e transição 100% profissional!
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');

const baseFile = 'F:/Downloads/QME-100_WHITELED_V1.3.0.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_PURE_CLEAN.bin';
const modTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== COMPILANDO JULIANNA PURE CLEAN (ZERO ESTRONDO) ===');

const fw = fs.readFileSync(baseFile);

// 1. Título "Julianna" em 0x4fb72f
Buffer.from('Julianna\0\0\0\0\0').copy(fw, 0x4fb72f);

// 2. Calibrar Depth na modulação que o usuário elogiou (0.028 = quase 3x do original)
fw.writeFloatLE(0.028, 0x4fb818);

// 3. O DSP e as instruções em 0x4fba36 e 0x4fba4c continuam 100% ORIGINAIS DE FÁBRICA:
//    0x4fba36: 21ee0a0a (vmul.f32 s0, s2, s20)
//    0x4fba4c: 24ee0a0a (vmul.f32 s0, s8, s20)
//    ZERO trampolins, ZERO ruído de preset, ZERO estrondo!

// 4. Salvar
fs.writeFileSync(downloadTarget, fw);
fs.writeFileSync(modTarget, fw);

console.log('[+] Sucesso! Firmware gerada sem trampolins:');
console.log('  1.', downloadTarget);
console.log('  2.', modTarget);
