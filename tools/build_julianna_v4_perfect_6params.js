/**
 * BUILD OFICIAL V4: WALRUS AUDIO JULIANNA DELUXE (6 PARÂMETROS - PÁGINAS 1 & 2)
 * Arquitetura de 288 bytes idêntica ao Pan Phaser (6 parâmetros nativos)
 * Preserva o memset helper e todos os trampolins do motor analógico D-C-V.
 * 
 * Página 1:
 *   [0] Depth (0..100)
 *   [1] Rate (Hz livre / Divisões no Tap)
 *   [2] d-c-v (0..100: Dry -> Chorus -> Vibrato)
 *   [3] Sync (Tap Tempo ON / OFF)
 * 
 * Página 2:
 *   [4] Shape (Chave 3 posições: 1=Sine, 2=Triangle, 3=Random)
 *   [5] Div   (Chave 3 posições: 1=1/4, 2=1/4T, 3=1/8)
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');

const baseFile = 'F:/Downloads/QME-100_WHITELED_V1.3.0.bin';
const scratchTarget = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/QME-100_JULIANNA_V4_PAGES.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V4_PAGES.bin';

console.log('=== COMPILADOR JULIANNA V4 (6 PARÂMETROS COM PRESERVAÇÃO TOTAL DO MOTOR) ===');

if (!fs.existsSync(baseFile)) {
  console.error('[-] Erro: Base não encontrada em:', baseFile);
  process.exit(1);
}

const fw = fs.readFileSync(baseFile);
const EXPECTED_SIZE = 5447156;
if (fw.length !== EXPECTED_SIZE) {
  console.error(`[-] Erro: Tamanho incorreto: ${fw.length}`);
  process.exit(1);
}

const vibOff = 0x4fb690;
const totalSize = fw.readUInt32LE(vibOff - 0x20); // 2156
const oldHdrSize = 208; // 0xd0
const newHdrSize = 288; // 0x120 (mesmo padrão do Pan Phaser de 6 parâmetros)
const newCodeSize = totalSize - newHdrSize; // 1868
const shift = newHdrSize - oldHdrSize; // 80 bytes (0x50)

// Helper para cálculo do branch B.W relativo
function encodeBranchW(fromAddr, toAddr) {
  const imm = toAddr - (fromAddr + 4);
  const imm25 = imm >> 1;
  const s = (imm25 >> 23) & 1;
  const i1 = (imm25 >> 22) & 1;
  const i2 = (imm25 >> 21) & 1;
  const imm10 = (imm25 >> 11) & 0x3ff;
  const imm11 = imm25 & 0x7ff;
  const j1 = (~i1 ^ s) & 1;
  const j2 = (~i2 ^ s) & 1;
  
  const hw1 = 0xf000 | (s << 10) | imm10;
  const hw2 = 0x9000 | (j1 << 13) | (1 << 12) | (j2 << 11) | imm11;
  
  const buf = Buffer.alloc(4);
  buf.writeUInt16LE(hw1, 0);
  buf.writeUInt16LE(hw2, 2);
  return buf;
}

// 1. Extrair a rotina memset original (36 bytes em oldHdr - 36)
const memsetCode = fw.slice(vibOff + oldHdrSize - 36, vibOff + oldHdrSize);

// 2. Extrair o código DSP original a partir de oldHdrSize
const originalCode = fw.slice(vibOff + oldHdrSize, vibOff + totalSize);

// 3. Atualizar prefixo do plugin em vibOff - 0x20
fw.writeUInt32LE(newHdrSize, vibOff - 0x1c);  // hdrSize = 288
fw.writeUInt32LE(newCodeSize, vibOff - 0x18); // codeSize = 1868

// 4. Montar o novo buffer de 2156 bytes
const newPlugin = Buffer.alloc(totalSize);

// Copiar código original deslocado em 80 bytes:
originalCode.copy(newPlugin, newHdrSize, 0, newCodeSize);

// Copiar memset para os 36 bytes antes dos trampolins:
// Memset: 0xdc a 0x100 (220 a 256)
const memsetPos = 0xdc;
memsetCode.copy(newPlugin, memsetPos);

// Injetar os Trampolins do D-C-V analógico em 0x100 e 0x110 (256 e 272):
const trampLeftAddr = vibOff + 0x100;
const trampRightAddr = vibOff + 0x110;
const hookLeftAddr = 0x4fba36 + shift;
const retLeftAddr = 0x4fba3a + shift;
const hookRightAddr = 0x4fba4c + shift;
const retRightAddr = 0x4fba50 + shift;

const retLeft = encodeBranchW(trampLeftAddr + 12, retLeftAddr);
const leftTramp = Buffer.concat([
  Buffer.from('31ee6a1a', 'hex'), // vsub.f32 s2, s2, s21
  Buffer.from('b0ee6a0a', 'hex'), // vmov.f32 s0, s21
  Buffer.from('a1ee0a0a', 'hex'), // vfma.f32 s0, s2, s20
  retLeft                         // b.w retLeftAddr
]);
leftTramp.copy(newPlugin, 0x100);

const retRight = encodeBranchW(trampRightAddr + 12, retRightAddr);
const rightTramp = Buffer.concat([
  Buffer.from('34ee6a4a', 'hex'), // vsub.f32 s8, s8, s21
  Buffer.from('b0ee6a0a', 'hex'), // vmov.f32 s0, s21
  Buffer.from('a4ee0a0a', 'hex'), // vfma.f32 s0, s8, s20
  retRight                        // b.w retRightAddr
]);
rightTramp.copy(newPlugin, 0x110);

// Injetar os Hooks no loop DSP (deslocados pelo shift):
const hookLeft = encodeBranchW(hookLeftAddr, trampLeftAddr);
hookLeft.copy(newPlugin, hookLeftAddr - vibOff);

const hookRight = encodeBranchW(hookRightAddr, trampRightAddr);
hookRight.copy(newPlugin, hookRightAddr - vibOff);

// Copiar cabeçalho base 0..0x28:
fw.slice(vibOff, vibOff + 0x28).copy(newPlugin, 0);
newPlugin.writeUInt32LE(6, 0x20); // 6 Parâmetros!

// Strings a partir de 0xb8:
let strPtr = 0xb8;
function addString(str) {
  const pos = strPtr;
  newPlugin.write(str + '\0', pos, 'ascii');
  strPtr += (str.length + 1);
  return pos + 0x24;
}

const nameDepth = addString('Depth');
const nameRate = addString('Rate');
const nameDCV = addString('d-c-v');
const nameSync = addString('Sync');
const nameShape = addString('Shape');
const nameDiv = addString('Div');
const nameTitle = addString('Julianna');

newPlugin.writeUInt32LE(nameTitle, 0x14);
newPlugin.writeUInt32LE(nameTitle, 0x18);

// Descritores:
function writeDesc(idx, nameRel, min, max, step, def, flags) {
  const pOff = 0x28 + idx * 0x18;
  newPlugin.writeUInt32LE(nameRel, pOff);
  newPlugin.writeFloatLE(min, pOff + 4);
  newPlugin.writeFloatLE(max, pOff + 8);
  newPlugin.writeFloatLE(step, pOff + 12);
  newPlugin.writeFloatLE(def, pOff + 16);
  newPlugin.writeUInt32LE(flags, pOff + 20);
}

// Página 1:
writeDesc(0, nameDepth, 0.0, 100.0, 1.0, 50.0, 0x1500ff00);
writeDesc(1, nameRate, 0.1, 10.0, 0.1, 0.5, 0x2213ff01);
writeDesc(2, nameDCV, 0.0, 100.0, 1.0, 50.0, 0x1500ff02);
writeDesc(3, nameSync, 0.0, 1.0, 1.0, 0.0, 0x0021ff03);

// Página 2:
writeDesc(4, nameShape, 0.0, 2.0, 1.0, 0.0, 0x8100ff04);
writeDesc(5, nameDiv, 0.0, 2.0, 1.0, 0.0, 0x8100ff05);

// Gravar na firmware
newPlugin.copy(fw, vibOff);

// Salvar no scratch
fs.writeFileSync(scratchTarget, fw);
console.log('[+] Sucesso! Firmware V4 gerada no scratch:', scratchTarget);
