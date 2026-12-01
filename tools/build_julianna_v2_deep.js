/**
 * BUILD JULIANNA DELUXE V2 DEEP & RESPONSIVE
 * Base: F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin (100% estável)
 * 
 * Modificações de DSP Musical:
 * 1. DEPTH 5X MAIS PROFUNDO:
 *    - No original: multiplicador de Depth = 0.01 (excursão máxima de apenas +-1 sample = 0.02ms, quase inaudível).
 *    - Novo: multiplicador = 0.05 (excursão máxima de +-5 samples), dando a onda rica, ondulante e expressiva da Julianna!
 *    - Endereços: 0x4FB818 e 0x4FBB58
 * 
 * 2. RATE MAIS SENSÍVEL E DINÂMICO:
 *    - Multiplicador de taxa aumentado em 35% (de 1/44100 = 2.26757e-5 para 3.06122e-5)
 *    - Endereço: 0x4FBB5C
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin';
const scratchTarget = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/QME-100_JULIANNA_MOD_V1.3.0.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== CALIBRANDO JULIANNA V2: DEPTH 5X + RATE DINÂMICO ===');

if (!fs.existsSync(baseFile)) {
  console.error('[-] Erro: Base não encontrada em:', baseFile);
  process.exit(1);
}

const fw = fs.readFileSync(baseFile);

// 1. Calibrar Depth (0.01f -> 0.05f)
// 0x4fb818 (unpacker) e 0x4fbb58 (process setup)
const oldDepthFloat1 = fw.readFloatLE(0x4fb818);
const oldDepthFloat2 = fw.readFloatLE(0x4fbb58);
console.log(`[+] Depth scale original: ${oldDepthFloat1} / ${oldDepthFloat2}`);

const NEW_DEPTH_SCALE = 0.05; // 5x mais profundo!
fw.writeFloatLE(NEW_DEPTH_SCALE, 0x4fb818);
fw.writeFloatLE(NEW_DEPTH_SCALE, 0x4fbb58);
console.log(`[+] Novo Depth scale gravado: ${NEW_DEPTH_SCALE} (5x mais expressivo)`);

// 2. Calibrar Rate (sensibilidade aumentada em 35%)
const oldRateMult = fw.readFloatLE(0x4fbb5c);
console.log(`[+] Rate multiplier original: ${oldRateMult}`);

const NEW_RATE_MULT = oldRateMult * 1.35; // 35% mais rápido e sensível
fw.writeFloatLE(NEW_RATE_MULT, 0x4fbb5c);
console.log(`[+] Novo Rate multiplier gravado: ${NEW_RATE_MULT}`);

// Salvar
fs.writeFileSync(scratchTarget, fw);
console.log('[+] Sucesso! Firmware calibrada no scratch:', scratchTarget);
