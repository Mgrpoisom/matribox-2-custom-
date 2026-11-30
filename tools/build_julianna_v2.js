/**
 * BUILD OFICIAL V2: WALRUS AUDIO JULIANNA DELUXE
 * Base: F:/Downloads/QME-100_WHITELED_V1.3.0.bin
 * Funcionalidades V2:
 * 1. Título "Julianna" no bloco MOD (0x4FB72F)
 * 2. Knob 1 "Depth" (0 a 100%)
 * 3. Knob 2 "Rate" (Hz quando livre; Subdivisões 1/4..1/16 quando Sync=ON)
 * 4. Knob 3 "d-c-v": Mixagem contínua real Julianna DSP no Cortex-M4
 *    - 0% = Dry puro (guitarra limpa)
 *    - 50% = Chorus exuberante tridimensional
 *    - 100% = Vibrato lo-fi puro
 * 5. Knob 4 "Sync": Chave ON/OFF do Tap Tempo 100% operacional no footswitch
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');

const baseFile = 'F:/Downloads/QME-100_WHITELED_V1.3.0.bin';
const scratchTarget = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/QME-100_JULIANNA_MOD_V1.3.0.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== COMPILADOR JULIANNA DELUXE V2 (DSP REAL + TAP TEMPO SYNC) ===');

if (!fs.existsSync(baseFile)) {
  console.error('[-] Erro crítico: Base não encontrada em:', baseFile);
  process.exit(1);
}

const fw = fs.readFileSync(baseFile);
const EXPECTED_SIZE = 5447156;
if (fw.length !== EXPECTED_SIZE) {
  console.error(`[-] Erro: Tamanho incorreto: ${fw.length}`);
  process.exit(1);
}

// 1. Título: "Julianna" em 0x4FB72F (13 bytes)
const titleBuf = Buffer.alloc(13, 0);
titleBuf.write('Julianna', 0, 'ascii');
titleBuf.copy(fw, 0x4fb72f);

// 2. Param 2: "d-c-v" em 0x4FB71D (7 bytes)
const dcvBuf = Buffer.alloc(7, 0);
dcvBuf.write('d-c-v', 0, 'ascii');
dcvBuf.copy(fw, 0x4fb71d);

// 3. Param 3: "Sync" em 0x4FB718 (5 bytes)
const syncBuf = Buffer.alloc(5, 0);
syncBuf.write('Sync', 0, 'ascii');
syncBuf.copy(fw, 0x4fb718);

// 4. Descritor Param 3: Chave ON/OFF (0 ou 1, padrão 0 = OFF)
const p3Off = 0x4fb690 + 0x28 + 3 * 0x18;
fw.writeFloatLE(0.0, p3Off + 4);         // min = 0.0
fw.writeFloatLE(1.0, p3Off + 8);         // max = 1.0 (chave ON/OFF)
fw.writeFloatLE(1.0, p3Off + 12);        // step = 1.0
fw.writeFloatLE(0.0, p3Off + 16);        // def = 0.0 (inicia em OFF, Rate livre em Hz)
fw.writeUInt32LE(0x0021ff03, p3Off + 20); // flags: chave Sync vinculada ao Rate

// 5. Descritor Param 1 (Rate): garantir flags 0x2213ff01 vinculada ao Param 3
const p1Off = 0x4fb690 + 0x28 + 1 * 0x18;
fw.writeUInt32LE(0x2213ff01, p1Off + 20);

// 6. Trampolins DSP do D-C-V contínuo:
// Left Trampoline em 0x4FBE98:
//   vsub.f32 s2, s2, s21 (31ee6a1a)
//   vmov.f32 s0, s21     (b0ee6a0a)
//   vfma.f32 s0, s2, s20 (a1ee0a0a)
//   b.w #0x4fba3a        (fff7c9bd)
const leftTramp = Buffer.from('31ee6a1ab0ee6a0aa1ee0a0afff7c9bd', 'hex');
leftTramp.copy(fw, 0x4fbe98);

// Right Trampoline em 0x4FBEB0:
//   vsub.f32 s8, s8, s21 (34ee6a4a)
//   vmov.f32 s0, s21     (b0ee6a0a)
//   vfma.f32 s0, s8, s20 (a4ee0a0a)
//   b.w #0x4fba50        (fff7c8bd)
const rightTramp = Buffer.from('34ee6a4ab0ee6a0aa4ee0a0afff7c8bd', 'hex');
rightTramp.copy(fw, 0x4fbeb0);

// 7. Injetar os Hooks no loop DSP:
// Hook Left em 0x4FBA36: b.w #0x4fbe98 (00f02fba)
Buffer.from('00f02fba', 'hex').copy(fw, 0x4fba36);

// Hook Right em 0x4FBA4C: b.w #0x4fbeb0 (00f030ba)
Buffer.from('00f030ba', 'hex').copy(fw, 0x4fba4c);

// Salvar no scratch
fs.writeFileSync(scratchTarget, fw);
console.log('[+] Sucesso! Firmware V2 gerada no scratch:', scratchTarget);
