/**
 * BUILD OFICIAL: JULIANNA MOD (WALRUS AUDIO JULIANNA NO BLOCO VIBRATO)
 * Base cumulativa: QME-100_WHITELED_V1.3.0.bin
 * (Inclui Tap Tempo White LED 0x07, PT-BR 105 termos, Tuner 0844 de fábrica, 11 Pattern Tremolo)
 * Modificação no slot de plugin Vibrato (offset 0x4FB690):
 *   - Título: "Julianna" (0x4FB72F)
 *   - Param 2: "d-c-v" (0x4FB71D)
 *   - Param 3: "Lag" (0x4FB718)
 *   - Descritor Param 3: slider contínuo 0..100 (0x4FB700)
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');
const cp = require('child_process');

const repo = path.resolve(__dirname, '..');
const baseFile = 'F:/Downloads/QME-100_WHITELED_V1.3.0.bin';
const scratchTarget = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/QME-100_JULIANNA_MOD_V1.3.0.bin';
const repoOut = path.join(repo, 'firmware', 'modified', 'QME-100_JULIANNA_MOD_V1.3.0.bin');
const downloadOut = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== BUILD OFICIAL JULIANNA MOD (WALRUS AUDIO DELUXE) ===');

if (!fs.existsSync(baseFile)) {
  console.error('[-] Erro crítico: Firmware base não encontrada em:', baseFile);
  process.exit(1);
}

const fw = fs.readFileSync(baseFile);
const EXPECTED_SIZE = 5447156;
if (fw.length !== EXPECTED_SIZE) {
  console.error(`[-] Erro: Tamanho incorreto: ${fw.length} (esperado ${EXPECTED_SIZE})`);
  process.exit(1);
}

// 1. Title: Julianna (substitui Vibrato\0\0\0\0\0\0 em 0x4FB72F)
const titleBuf = Buffer.alloc(13, 0);
titleBuf.write('Julianna', 0, 'ascii');
titleBuf.copy(fw, 0x4fb72f);

// 2. Param 2: d-c-v (substitui Volume\0 em 0x4FB71D)
const dcvBuf = Buffer.alloc(7, 0);
dcvBuf.write('d-c-v', 0, 'ascii');
dcvBuf.copy(fw, 0x4fb71d);

// 3. Param 3: Lag (substitui Sync\0 em 0x4FB718)
const lagBuf = Buffer.alloc(5, 0);
lagBuf.write('Lag', 0, 'ascii');
lagBuf.copy(fw, 0x4fb718);

// 4. Descritor Param 3 (0x4FB700) -> Slider Contínuo 0..100
const p3Off = 0x4fb690 + 0x28 + 3 * 0x18;
fw.writeFloatLE(0.0, p3Off + 4);    // min = 0.0
fw.writeFloatLE(100.0, p3Off + 8);  // max = 100.0
fw.writeFloatLE(1.0, p3Off + 12);   // step = 1.0
fw.writeFloatLE(50.0, p3Off + 16);  // def = 50.0
fw.writeUInt32LE(0x1500ff03, p3Off + 20); // flags: slider 0..100

// Gravar no scratch e nos destinos
fs.writeFileSync(scratchTarget, fw);
try {
  fs.writeFileSync(repoOut, fw);
  fs.writeFileSync(downloadOut, fw);
} catch (e) {
  console.log('[!] Aviso: Gravação direta em F: requer BypassSandbox (usar script de cópia).');
}

console.log('[+] Firmware Julianna Mod gerada com sucesso! Tamanho:', fw.length);
