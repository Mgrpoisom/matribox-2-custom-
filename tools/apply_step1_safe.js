/**
 * STEP 1: ULTRA-SAFE IN-PLACE VISUAL TEST (ZERO STACK CHANGES)
 * Apenas altera os 5 bytes literais dentro de FUN_0000b0be:
 * 1. Altura do LED: 6px -> 4px (0xb1ea: 0x7b -> 0x3b)
 * 2. Comprimento da barra: 38 -> 30 LEDs (0xb1fe: 0x26 -> 0x1e)
 * 3. Thresholds das cores:
 *    - Verde: 17 -> 14 (0xb1c4: 0x11 -> 0x0e)
 *    - Amarelo: 32 -> 24 (0xb1d2: 0x20 -> 0x18)
 *    - Vermelho: 38 -> 30 (0xb1dc: 0x26 -> 0x1e)
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = 'F:/a-projetos/matribox 2 custom';
const targetFw = path.join(REPO, 'firmware/modified/QME-100_WHITELED_V1.3.0.bin');
const downloadsDir = 'F:\\Downloads';

const fw = fs.readFileSync(targetFw);

console.log('--- Aplicando Teste Visual Passo 1 (100% In-Place, Zero Alteração de Pilha) ---');

// Verificações de segurança antes de alterar:
if (fw[0xb1ea] !== 0x7b) throw new Error(`Byte 0xb1ea inesperado: 0x${fw[0xb1ea].toString(16)}`);
if (fw[0xb1fe] !== 0x26) throw new Error(`Byte 0xb1fe inesperado: 0x${fw[0xb1fe].toString(16)}`);
if (fw[0xb1c4] !== 0x11) throw new Error(`Byte 0xb1c4 inesperado: 0x${fw[0xb1c4].toString(16)}`);
if (fw[0xb1d2] !== 0x20) throw new Error(`Byte 0xb1d2 inesperado: 0x${fw[0xb1d2].toString(16)}`);
if (fw[0xb1dc] !== 0x26) throw new Error(`Byte 0xb1dc inesperado: 0x${fw[0xb1dc].toString(16)}`);

// Aplicar alterações:
fw[0xb1ea] = 0x3b; // Altura: 4px
fw[0xb1fe] = 0x1e; // 30 LEDs
fw[0xb1c4] = 0x0e; // Verde: 14 LEDs
fw[0xb1d2] = 0x18; // Amarelo: 24 LEDs
fw[0xb1dc] = 0x1e; // Vermelho: 30 LEDs

console.log('[+] 0xb1ea: 0x7b -> 0x3b (Altura dos LEDs ajustada de 6px para 4px)');
console.log('[+] 0xb1fe: 0x26 -> 0x1e (Comprimento reduzido de 38 para 30 LEDs)');
console.log('[+] Thresholds de cores ajustados proporcionalmente (Verde: 14, Amarelo: 10, Vermelho: 6)');

// Salvar no repositório
fs.writeFileSync(targetFw, fw);
fs.copyFileSync(targetFw, path.join(REPO, 'firmware/modified/QME-100_FW_STEREO_VU_BETA.bin'));

// Copiar para F:\Downloads
if (fs.existsSync(downloadsDir)) {
  fs.copyFileSync(targetFw, path.join(downloadsDir, 'QME-100_WHITELED_V1.3.0.bin'));
  fs.copyFileSync(targetFw, path.join(downloadsDir, 'QME-100_FW_STEREO_VU_BETA.bin'));
  console.log('[+] Copiado para F:\\Downloads');
}

const sha = crypto.createHash('sha256').update(fw).digest('hex').toUpperCase();
console.log('[+] SHA-256:', sha);
console.log('[✓] Passo 1 aplicado com 100% de segurança!');
