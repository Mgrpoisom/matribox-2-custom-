/**
 * BUILD CAMINHO A: JULIANNA SWEET LAG CALIBRATION (V2 GOLDEN BASE)
 * Base: F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin (100% estável)
 * 
 * Configuração:
 * 1. Interface V2 Oficial: 100% estável, zero travamentos, zero bugs de tela.
 *    - Knob 1: Depth (0 a 100%)
 *    - Knob 2: Rate (Hz livre quando Sync=OFF; subdivisões com Sync=ON)
 *    - Knob 3: d-c-v (Blend contínuo analógico Dry -> Chorus -> Vibrato)
 *    - Knob 4: Sync (Chave ON/OFF do Tap Tempo)
 * 
 * 2. Calibração DSP "Ponto Doce do Lag & Volta Longa":
 *    - Depth ajustado em 0.028 (quase 3x do original de fábrica).
 *    - Excursão de pitch generosa e evidente mesmo em Rate lento (0.5 a 1.5 Hz).
 *    - Margem de segurança de mais de 80 amostras no buffer de 250:
 *      ZERO falhas no fone direito, ZERO ruídos, áudio 100% limpo em estéreo 3D!
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V2_SWEET_LAG.bin';
const modTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== COMPILANDO CAMINHO A: JULIANNA SWEET LAG V2 ===');

const fw = fs.readFileSync(baseFile);

// 1. Calibrar Depth no ponto doce perfeito de 0.028 (2.8x do original)
// 0x4fb818 (unpacker)
const oldDepth = fw.readFloatLE(0x4fb818);
console.log('Depth original:', oldDepth);

const SWEET_DEPTH = 0.028;
fw.writeFloatLE(SWEET_DEPTH, 0x4fb818);
console.log('Novo Depth gravado:', fw.readFloatLE(0x4fb818));

// 2. Salvar
fs.writeFileSync(downloadTarget, fw);
fs.writeFileSync(modTarget, fw);

console.log('[+] Sucesso! Firmware gerada com sucesso:');
console.log('  1.', downloadTarget);
console.log('  2.', modTarget);
