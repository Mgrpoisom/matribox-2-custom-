/**
 * PATCH STEREO VU + DSP % TOPBAR DRAWER (OPÇÃO 2)
 * Injeta o hook no entry de FUN_0000b0be (file offset 0xb15e)
 * Redireciona para SDRAM 0x8001a0b0 (Cave 1, file offset 0x4d551)
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');

const REPO = 'F:/a-projetos/matribox 2 custom';
const fwPath = path.join(REPO, 'firmware/modified/QME-100_WHITELED_V1.3.0.bin');
const fw = fs.readFileSync(fwPath);

const itcmHookOffset = 0xb15e; // ITCM 0x0000b0be (FUN_0000b0be)
const sdramCaveOffset = 0x4d551; // SDRAM 0x8001a0b0 (Cave 1)

console.log('--- Verificando áreas de injeção ---');
console.log('Entry FUN_0000b0be atual (0x' + itcmHookOffset.toString(16) + '):', fw.subarray(itcmHookOffset, itcmHookOffset + 16).toString('hex'));
console.log('Cave 1 atual (0x' + sdramCaveOffset.toString(16) + '):', fw.subarray(sdramCaveOffset, sdramCaveOffset + 32).toString('hex'));

// Vamos construir o hook em ITCM:
// ldr r3, [pc, #4]  (01 4b)
// bx r3             (18 47)
// nop               (00 bf)
// .word 0x8001a0b1  (b1 a0 01 80)
const hookBuf = Buffer.from('014b184700bfb1a00180', 'hex');
console.log('Tamanho do hook em ITCM:', hookBuf.length, 'bytes');

console.log('[+] Hook pronto para injeção.');
