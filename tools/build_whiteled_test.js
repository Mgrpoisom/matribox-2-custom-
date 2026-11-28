/**
 * BUILD DE TESTE: WHITE LED MOD (TAP TEMPO BRANCO PURO 0x31ADC9: 0x03 -> 0x07)
 * Base cumulativa: QME-100_PATTERN_TREM_V1.3.0.bin
 * (Inclui PT-BR 105 termos + Stereo VU DSP Core + 11 Figuras Pattern Tremolo no Rate)
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const repo = path.resolve(__dirname, '..');
const stockFile = path.join(repo, 'QME-100_FW_USB_V1.3.0.bin');
const baseFile = path.join(repo, 'firmware', 'modified', 'QME-100_PATTERN_TREM_V1.3.0.bin');
const outFile = path.join(repo, 'firmware', 'modified', 'QME-100_WHITELED_TEST_V1.3.0.bin');
const downloadsDir = 'F:\\Downloads';

const EXPECTED_SIZE = 5447156;
const TAP_COLOR_OFFSET = 0x31ADC9; // SDRAM 0x802e7928 -> table[8] em FUN_800056de (m8 Tap Tempo)

console.log('====================================================================');
console.log('BUILD TESTE WHITE LED MOD (TAP TEMPO) + PATTERN TREMOLO 11 + STEREO VU + PT-BR');
console.log('Autores: Mgrpoisom & CesarMalak');
console.log('====================================================================');

if (!fs.existsSync(baseFile) || !fs.existsSync(stockFile)) {
  console.error('[-] Erro: Arquivos base não encontrados.');
  process.exit(1);
}

const stock = fs.readFileSync(stockFile);
const fw = fs.readFileSync(baseFile);

if (fw.length !== EXPECTED_SIZE || stock.length !== EXPECTED_SIZE) {
  console.error(`[-] Tamanho inválido: fw=${fw.length}, stock=${stock.length}`);
  process.exit(1);
}

// 1. Conferir bytes originais do Tap Tempo LED antes de aplicar
if (stock[TAP_COLOR_OFFSET] !== 0x03 || fw[TAP_COLOR_OFFSET] !== 0x03) {
  console.error(`[-] Byte inesperado em 0x31ADC9: stock=0x${stock[TAP_COLOR_OFFSET].toString(16)}, base=0x${fw[TAP_COLOR_OFFSET].toString(16)}`);
  process.exit(1);
}

// Conferir trecho FUN_800056de case 8 (SDRAM 0x80005754..0x80005764 = file 0x38bf5..0x38c05)
const seg2FileBase = 0x80 + 0x20 + fw.readUInt32LE(0x80 + 0x0c);
const tapCaseStart = seg2FileBase + 0x5754;
if (!fw.subarray(tapCaseStart, tapCaseStart + 16).equals(stock.subarray(tapCaseStart, tapCaseStart + 16))) {
  console.error('[-] Divergência inesperada na rotina FUN_800056de (Tap Tempo LED)!');
  process.exit(1);
}
console.log(`[✓] Tap Tempo LED table[8] (0x${TAP_COLOR_OFFSET.toString(16)}): 0x03 (Amarelo: R+G)`);
console.log(`[✓] Rotina FUN_800056de case 8 (0x${tapCaseStart.toString(16)}): intacta`);

// 2. Aplicar patch cirúrgico: 0x03 (Amarelo) -> 0x07 (Branco Puro: R+G+B)
fw[TAP_COLOR_OFFSET] = 0x07;
console.log(`[+] Patch aplicado em 0x${TAP_COLOR_OFFSET.toString(16)}: 0x03 -> 0x07 (Branco Puro R=1, G=1, B=1)`);

if (fw.length !== EXPECTED_SIZE) {
  console.error(`[-] Tamanho alterado: ${fw.length}`);
  process.exit(1);
}

fs.writeFileSync(outFile, fw);
if (fs.existsSync(downloadsDir)) {
  fs.copyFileSync(outFile, path.join(downloadsDir, 'QME-100_WHITELED_TEST_V1.3.0.bin'));
  console.log('[+] Copiado para Downloads: F:\\Downloads\\QME-100_WHITELED_TEST_V1.3.0.bin');
}

const sha256 = crypto.createHash('sha256').update(fw).digest('hex').toUpperCase();
console.log(`[+] Salvo: ${outFile} (${fw.length} bytes)`);
console.log(`[+] SHA-256: ${sha256}`);

console.log('\n--- Executando Guardrail ---');
console.log(cp.execSync(`node "${path.join(repo, 'tools', 'guardrail.js')}" "${outFile}"`, { encoding: 'utf8' }));
