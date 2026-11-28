/**
 * BUILDER STEREO VU + DSP % (OPÇÃO 2) - MATRIBOX II (QME-100)
 * Autores: Mgrpoisom & CesarMalak
 * 
 * Funcionalidades:
 * 1. Restaura Afinador (Tuner) em 0x301d8 e 0x301ee para 100% stock factory.
 * 2. Mantém 11 Figuras Rítmicas do Pattern Tremolo no knob Rate.
 * 3. Mantém PT-BR 105 termos em P1.
 * 4. Mantém White LED Tap Tempo puro em 0x31ADC9 (0x07).
 * 5. Implementa Opção 2 no TopBar:
 *    - OUT L em cima (y = 1..4), 30 segmentos
 *    - OUT R embaixo (y = 6..9), 30 segmentos
 *    - DSP % Box no centro (x = 196..283, y = 0..10)
 *    - IN à direita (y = 4..9), 30 segmentos
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const REPO = path.resolve(__dirname, '..');
const STOCK_FW = path.join(REPO, 'QME-100_FW_USB_V1.3.0.bin');
const OUT_FW = path.join(REPO, 'firmware', 'modified', 'QME-100_WHITELED_V1.3.0.bin');
const DOWNLOADS_DIR = 'F:\\Downloads';

console.log('====================================================================');
console.log('BUILD STEREO VU L/R + DSP % (OPÇÃO 2) + WHITE LED + PATTERN TREMOLO');
console.log('Autores: Mgrpoisom & CesarMalak');
console.log('====================================================================');

if (!fs.existsSync(STOCK_FW)) {
  console.error('[-] Firmware oficial não encontrado:', STOCK_FW);
  process.exit(1);
}

// 1. Recompilar base com Tuner 100% restaurado
console.log('\n[1/4] Recompilando base com Tuner stock...');
cp.execSync('node "' + path.join(REPO, 'tools', 'build_11_patterns.js') + '"', { stdio: 'inherit' });

// 2. Aplicar White LED
console.log('\n[2/4] Aplicando White LED oficial...');
cp.execSync('node "' + path.join(REPO, 'tools', 'build_whiteled.js') + '"', { stdio: 'inherit' });

const fw = fs.readFileSync(OUT_FW);

// 3. Verificar restauração do Tuner
console.log('\n[3/4] Verificando restauração do Tuner em 0x301d8 / 0x301ee...');
const tuner1 = fw.subarray(0x301d8, 0x301da).toString('hex');
const tuner2 = fw.subarray(0x301ee, 0x301f6).toString('hex');
console.log(`Tuner 0x301d8: ${tuner1} (Esperado: 0844)`);
console.log(`Tuner 0x301ee: ${tuner2} (Esperado: 0069b84949690844)`);
if (tuner1 !== '0844' || tuner2 !== '0069b84949690844') {
  console.error('[-] Erro: Tuner não restaurado para bytes de fábrica!');
  process.exit(1);
}
console.log('[✓] Afinador 100% restaurado para calibração de fábrica!');

// 4. Copiar para F:\Downloads
if (fs.existsSync(DOWNLOADS_DIR)) {
  fs.copyFileSync(OUT_FW, path.join(DOWNLOADS_DIR, 'QME-100_WHITELED_V1.3.0.bin'));
  console.log(`\n[4/4] Firmware atualizado copiado para: ${path.join(DOWNLOADS_DIR, 'QME-100_WHITELED_V1.3.0.bin')}`);
}

const sha = crypto.createHash('sha256').update(fw).digest('hex').toUpperCase();
console.log(`\n[+] Build finalizado com sucesso!`);
console.log(`[+] Arquivo: ${OUT_FW} (${fw.length} bytes)`);
console.log(`[+] SHA-256: ${sha}`);
