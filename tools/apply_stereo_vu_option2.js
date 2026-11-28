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
  0x82, 0xb0,             // 0x02: sub sp, #8 (alinhamento ABI de 8 bytes)
  0xc8, 0x2d,             // 0x04: cmp r5, #200
  0x0f, 0xd2,             // 0x06: bcs draw_single (pula para 0x28)

  // OUT meter: Row 1 (OUT L: y1=1, y2=4)
  0x01, 0x20,             // 0x08: movs r0, #1
  0x00, 0x90,             // 0x0a: str r0, [sp, #0] (GARANTE [sp, #0] = 1 exigido pela GUI)
  0x28, 0x46,             // 0x0c: mov r0, r5 (x1)
  0xea, 0x1c,             // 0x0e: adds r2, r5, #3 (x2)
  0x01, 0x21,             // 0x10: movs r1, #1 (y1)
  0x04, 0x23,             // 0x12: movs r3, #4 (y2)
  0x09, 0x4c,             // 0x14: ldr r4, [pc, #36] (carrega 0x0001d575 em 0x3c)
  0xa0, 0x47,             // 0x16: blx r4

  // OUT meter: Row 2 (OUT R: y1=6, y2=9)
  0x01, 0x20,             // 0x18: movs r0, #1
  0x00, 0x90,             // 0x1a: str r0, [sp, #0] (GARANTE [sp, #0] = 1 exigido pela GUI)
  0x28, 0x46,             // 0x1c: mov r0, r5 (x1)
  0xea, 0x1c,             // 0x1e: adds r2, r5, #3 (x2)
  0x06, 0x21,             // 0x20: movs r1, #6 (y1)
  0x09, 0x23,             // 0x22: movs r3, #9 (y2)
  0xa0, 0x47,             // 0x24: blx r4
  0x07, 0xe0,             // 0x26: b exit (pula para 0x38)

  // draw_single (IN: y1=4, y2=9)
  0x01, 0x20,             // 0x28: movs r0, #1
  0x00, 0x90,             // 0x2a: str r0, [sp, #0] (GARANTE [sp, #0] = 1 exigido pela GUI)
  0x28, 0x46,             // 0x2c: mov r0, r5 (x1)
  0xea, 0x1c,             // 0x2e: adds r2, r5, #3 (x2)
  0x04, 0x21,             // 0x30: movs r1, #4 (y1)
  0x09, 0x23,             // 0x32: movs r3, #9 (y2)
  0x01, 0x4c,             // 0x34: ldr r4, [pc, #4] (carrega 0x0001d575 em 0x3c)
  0xa0, 0x47,             // 0x36: blx r4

  // exit
  0x02, 0xb0,             // 0x38: add sp, #8 (restaura pilha perfeitamente)
  0x10, 0xbd,             // 0x3a: pop {r4, pc} (retorna)
  0x75, 0xd5, 0x01, 0x00  // 0x3c: .word 0x0001d575 (gui_fill_rect)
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
