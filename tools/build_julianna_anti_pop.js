/**
 * BUILD ANTI-POP / NOISE-FREE PRESET SWITCH
 * Base: F:/Downloads/QME-100_JULIANNA_V2_SWEET_LAG.bin
 * 
 * CORREÇÃO CIRÚRGICA DO "ESTRONDO NO FONE" AO TROCAR DE PRESET:
 * 
 * Causa do Estrondo:
 * - O registrador FPU s21 continha lixo numérico (DC spike) deixado pela rotina
 *   de troca de preset da tela (emWin). No primeiro sample do novo preset, esse
 *   lixo era jogado direto no conversor de áudio (DAC), dando um estrondo/pop!
 * 
 * Solução de Engenharia:
 * - O sinal Dry real da guitarra fica guardado no buffer de delay em [r2 + r5*4].
 * - O Left Trampoline agora carrega s21 diretamente da amostra real:
 *     add.w r12, r2, r5, lsl #2  (02eb850c)
 *     vldr s21, [r12, #0]        (9ced00aa)
 * - Na troca de preset, o buffer é 0.0f, logo s21 = 0.0f (silêncio absoluto, zero pop!).
 * - Ao tocar guitarra, s21 é a guitarra limpa real para o blend D-C-V contínuo!
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SWEET_LAG.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V2_ANTI_POP.bin';
const modTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== COMPILANDO JULIANNA ANTI-POP (TROCA DE PRESET SILENCIOSA) ===');

const fw = fs.readFileSync(baseFile);

// Left Trampoline em 0x4FBE98 (24 bytes):
// 1. add.w r12, r2, r5, lsl #2 (02eb850c) -> endereço do sample dry atual
// 2. vldr s21, [r12, #0]       (9ced00aa) -> carrega dry real (0.0f na troca de preset!)
// 3. vsub.f32 s2, s2, s21      (31ee6a1a) -> wet_diff = wet - dry
// 4. vmov.f32 s0, s21          (b0ee6a0a) -> s0 = dry
// 5. vfma.f32 s0, s2, s20      (a1ee0a0a) -> s0 = dry + wet_diff * dcv
// 6. b.w #0x4fba3a             (fff7c5bd) -> volta pro loop
const leftTramp = Buffer.from('02eb850c9ced00aa31ee6a1ab0ee6a0aa1ee0a0afff7c5bd', 'hex');
leftTramp.copy(fw, 0x4fbe98);
console.log('[+] Left Trampoline Anti-Pop gravado em 0x4fbe98 (24 bytes)');

// Right Trampoline em 0x4FBEB0 (16 bytes - usa s21 carregado pelo Left):
// 1. vsub.f32 s8, s8, s21      (34ee6a4a)
// 2. vmov.f32 s0, s21          (b0ee6a0a)
// 3. vfma.f32 s0, s8, s20      (a4ee0a0a)
// 4. b.w #0x4fba50             (fff7c8bd)
const rightTramp = Buffer.from('34ee6a4ab0ee6a0aa4ee0a0afff7c8bd', 'hex');
rightTramp.copy(fw, 0x4fbeb0);
console.log('[+] Right Trampoline gravado em 0x4fbeb0 (16 bytes)');

// Salvar
fs.writeFileSync(downloadTarget, fw);
fs.writeFileSync(modTarget, fw);

console.log('[+] Sucesso! Arquivos gerados:');
console.log('  1.', downloadTarget);
console.log('  2.', modTarget);
