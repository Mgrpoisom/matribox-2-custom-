/**
 * BUILDER STEREO VU OPÇÃO 2 - HARDWARE INJECTION
 * Injeta a rotina Stereo VU em Cave 1 (SDRAM 0x8001a0b0) e o hook no Drawer (ITCM 0x0000b0be)
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = 'F:/a-projetos/matribox 2 custom';
const targetFw = path.join(REPO, 'firmware/modified/QME-100_WHITELED_V1.3.0.bin');
const downloadsDir = 'F:\\Downloads';

const fw = fs.readFileSync(targetFw);

console.log('--- Aplicando Patch Stereo VU Opção 2 ---');

// 1. Injetar código na Cave 1 em SDRAM (0x8001a0b0 -> file offset 0x4d551)
const sdramCaveOffset = 0x334a1 + 0x1a0b0; // 0x4d551
const caveCode = Buffer.from([
  0x10, 0xb5,             // 0x00: push {r4, lr}
  0x28, 0x46,             // 0x02: mov r0, r5 (x1)
  0xea, 0x1c,             // 0x04: adds r2, r5, #3 (x2)
  0xc8, 0x2d,             // 0x06: cmp r5, #200
  0x0a, 0xd2,             // 0x08: bcs draw_single (to 0x20)

  // OUT meter: Row 1 (OUT L: y1=1, y2=4)
  0x01, 0x21,             // 0x0a: movs r1, #1 (y1)
  0x04, 0x23,             // 0x0c: movs r3, #4 (y2)
  0x07, 0x4c,             // 0x0e: ldr r4, [pc, #28] (0x2c)
  0xa0, 0x47,             // 0x10: blx r4

  // OUT meter: Row 2 (OUT R: y1=6, y2=9)
  0x28, 0x46,             // 0x12: mov r0, r5 (x1)
  0xea, 0x1c,             // 0x14: adds r2, r5, #3 (x2)
  0x06, 0x21,             // 0x16: movs r1, #6 (y1)
  0x09, 0x23,             // 0x18: movs r3, #9 (y2)
  0x04, 0x4c,             // 0x1a: ldr r4, [pc, #16] (0x2c)
  0xa0, 0x47,             // 0x1c: blx r4
  0x10, 0xbd,             // 0x1e: pop {r4, pc}

  // draw_single (IN: y1=4, y2=9)
  0x04, 0x21,             // 0x20: movs r1, #4 (y1)
  0x09, 0x23,             // 0x22: movs r3, #9 (y2)
  0x01, 0x4c,             // 0x24: ldr r4, [pc, #4] (0x2c)
  0xa0, 0x47,             // 0x26: blx r4
  0x10, 0xbd,             // 0x28: pop {r4, pc}
  0x00, 0xbf,             // 0x2a: nop (align 4)
  0x75, 0xd5, 0x01, 0x00  // 0x2c: .word 0x0001d575 (gui_fill_rect)
]);

caveCode.copy(fw, sdramCaveOffset);
console.log(`[+] Código Stereo VU gravado na Cave 1 em 0x${sdramCaveOffset.toString(16)} (${caveCode.length} bytes)`);

// 2. Injetar hook no loop de desenho (file offset 0xb1ea)
// Original: 7b1d3946ea1c2846009612f0fef9 (14 bytes)
const hookBytes = Buffer.from([
  0x01, 0x4b,             // ldr r3, [pc, #4] -> loads 0x8001a0b1
  0x98, 0x47,             // blx r3
  0x00, 0xbf,             // nop
  0xb1, 0xa0, 0x01, 0x80, // .word 0x8001a0b1
  0x00, 0xbf, 0x00, 0xbf  // nop, nop
]);
hookBytes.copy(fw, 0xb1ea);
console.log('[+] Hook blx 0x8001a0b1 injetado em 0xb1ea');

// 3. Ajustar número de segmentos para 30 LEDs (ao invés de 38)
// Threshold verde: 17 -> 14
fw[0xb1c4] = 0x0e;
// Threshold amarelo: 32 -> 24
fw[0xb1d2] = 0x18;
// Threshold vermelho: 38 -> 30
fw[0xb1dc] = 0x1e;
// Loop counter: 38 -> 30
fw[0xb1fe] = 0x1e;
console.log('[+] Segmentos ajustados para 30 LEDs (Verde: 14, Amarelo: 10, Vermelho: 6)');

// 4. Salvar firmware
fs.writeFileSync(targetFw, fw);
console.log('[+] Firmware salvo:', targetFw);

// 5. Copiar para F:\Downloads
if (fs.existsSync(downloadsDir)) {
  fs.copyFileSync(targetFw, path.join(downloadsDir, 'QME-100_WHITELED_V1.3.0.bin'));
  console.log('[+] Copiado para F:\\Downloads\\QME-100_WHITELED_V1.3.0.bin');
}

const sha = crypto.createHash('sha256').update(fw).digest('hex').toUpperCase();
console.log('[+] SHA-256:', sha);
