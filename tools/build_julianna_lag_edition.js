/**
 * BUILD OFICIAL JULIANNA DELUXE LAG EDITION
 * Base: F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin (100% estável)
 * 
 * Funcionalidades:
 * 1. 4 Knobs Oficiais Walrus Julianna na Tela:
 *    - Knob 1: Depth (0 a 100%)
 *    - Knob 2: Rate (0.1 a 10.0 Hz livre)
 *    - Knob 3: d-c-v (0% Dry -> 50% Chorus -> 100% Vibrato)
 *    - Knob 4: Lag (0 a 100% de Pré-Delay / Volta Longa!)
 * 
 * 2. Motor DSP de Lag em Tempo Real no Cortex-M4:
 *    - Lag varia o centro da linha de atraso de 40 a 130 amostras.
 *    - Lag baixo: modulação rápida, brilhante, focada.
 *    - Lag alto: a famosa VOLTA LONGA arrastada, elástica e profunda do Julianna!
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V2_LAG_EDITION.bin';
const modTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== COMPILANDO JULIANNA DELUXE LAG EDITION (4 KNOBS REAIS) ===');

const fw = fs.readFileSync(baseFile);

// 1. HEADER: Nome "Lag" no Param 3 em 0x4fb718
const lagName = Buffer.from('Lag\0\0');
lagName.copy(fw, 0x4fb718);

// 2. HEADER: Descritor Param 3 (Lag: 0 a 100%, def 50%)
const p3Off = 0x4fb690 + 0x28 + 3 * 0x18; // 0x4fb700
fw.writeFloatLE(0.0, p3Off + 4);          // min = 0.0
fw.writeFloatLE(100.0, p3Off + 8);        // max = 100.0
fw.writeFloatLE(1.0, p3Off + 12);         // step = 1.0
fw.writeFloatLE(50.0, p3Off + 16);        // def = 50.0
fw.writeUInt32LE(0x1500ff03, p3Off + 20); // flags: slider contínuo padrão

// 3. HEADER: Descritor Param 1 (Rate: livre em Hz)
const p1Off = 0x4fb690 + 0x28 + 1 * 0x18; // 0x4fb6d0
fw.writeUInt32LE(0x1500ff01, p1Off + 20); // flags: slider livre em Hz

// 4. DSP: Cálculo do Lag em 0x4fb840 (24 bytes):
//   vldr s17, [r2, #12]          (92ed038a) -> carrega Knob Lag (0..100)
//   vldr s16, [pc, #28]          (9fed070a) -> carrega 0.9f de 0x4fb864
//   vldr s18, [pc, #28]          (9fed079a) -> carrega 40.0f de 0x4fb868
//   vfma.f32 s18, s17, s16       (a8ee889a) -> s18 = 40.0 + Lag * 0.9 (40..130)
//   vmov.f32 s17, s18            (f0ee498a) -> centro L = s18
//   vmov.f32 s19, s18            (f0ee499a) -> centro R = s18
const lagCalcCode = Buffer.from('92ed038a9fed070a9fed079aa8ee889af0ee498af0ee499a', 'hex');
lagCalcCode.copy(fw, 0x4fb840);

// 5. DSP: Pulo para 0x4fb950 em 0x4fb860 (salta constantes do Lag e tabela morta do sync):
//   b.w #0x4fb950 (00f076b8)
Buffer.from('00f076b8', 'hex').copy(fw, 0x4fb860);

// 6. DSP: Constantes do Lag em 0x4fb864 e 0x4fb868:
fw.writeFloatLE(0.9, 0x4fb864);  // 0x4fb864 = 0.9f
fw.writeFloatLE(40.0, 0x4fb868); // 0x4fb868 = 40.0f

// 7. DSP: NOP no carregamento estático de 111.0 em 0x4fb9da e 0x4fb9de:
//   Assim s17 e s19 mantêm o centro dinâmico calculado do Lag!
Buffer.from('00bf00bf', 'hex').copy(fw, 0x4fb9da);
Buffer.from('00bf00bf', 'hex').copy(fw, 0x4fb9de);

// 8. DSP: Calibrar Depth expressivo e seguro (0.025 = 2.5x do original)
fw.writeFloatLE(0.025, 0x4fb818);

// 9. Salvar
fs.writeFileSync(downloadTarget, fw);
fs.writeFileSync(modTarget, fw);

console.log('[+] Sucesso! Firmware gerada:');
console.log('  1.', downloadTarget);
console.log('  2.', modTarget);
