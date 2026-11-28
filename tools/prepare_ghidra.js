/**
 * PREPARADOR DE SEGMENTOS PARA O GHIDRA - MATRIBOX II (QME-100)
 * Extrai P0 (dividida exatamente em ITCM 0x00000000 + SDRAM 0x80000000), P1, P2 e P3.
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');

const REPO = path.resolve(__dirname, '..');
const FW_PATH = path.join(REPO, 'QME-100_FW_USB_V1.3.0.bin');
const OUT_DIR = path.join(REPO, 'firmware', 'extracted');

if (!fs.existsSync(FW_PATH)) {
  console.error('[-] Firmware oficial não encontrado:', FW_PATH);
  process.exit(1);
}

const fw = fs.readFileSync(FW_PATH);
fs.mkdirSync(OUT_DIR, { recursive: true });

// Tabela de partições em 0x40..0x7F (payload começa em 0x80)
const PAYLOAD_BASE = 0x80;
const names = [
  'partition_0_core_dsp.bin',
  'partition_1_ui_res.bin',
  'partition_2_presets.bin',
  'partition_3_dsp_fx.bin'
];

for (let i = 0; i < 4; i++) {
  const entry = 0x40 + i * 16;
  const relOff = fw.readUInt32LE(entry);
  const size = fw.readUInt32LE(entry + 4);
  const absStart = PAYLOAD_BASE + relOff;
  const absEnd = Math.min(fw.length, absStart + size);
  const slice = fw.subarray(absStart, absEnd);
  const outPath = path.join(OUT_DIR, names[i]);
  fs.writeFileSync(outPath, slice);
  console.log(`[+] ${names[i]}: 0x${absStart.toString(16)}..0x${absEnd.toString(16)} (${slice.length} bytes)`);
}

// Dividir P0 nos 2 segmentos reais executáveis para o Ghidra
const p0 = fs.readFileSync(path.join(OUT_DIR, 'partition_0_core_dsp.bin'));
const itcmSize = p0.readUInt32LE(0x0c);  // 0x33401
const sdramStart = 0x20 + itcmSize;      // 0x33421
const sdramSize = p0.readUInt32LE(0x18); // 0x2e9bd9

const itcm = p0.subarray(0x20, sdramStart);
const sdram = p0.subarray(sdramStart, sdramStart + sdramSize);

fs.writeFileSync(path.join(OUT_DIR, 'ghidra_p0_itcm_0x00000000.bin'), itcm);
fs.writeFileSync(path.join(OUT_DIR, 'ghidra_p0_sdram_0x80000000.bin'), sdram);

console.log(`[+] ghidra_p0_itcm_0x00000000.bin: ${itcm.length} bytes (Base Ghidra: 0x00000000)`);
console.log(`[+] ghidra_p0_sdram_0x80000000.bin: ${sdram.length} bytes (Base Ghidra: 0x80000000)`);
