/**
 * BUILD OFICIAL V3: WALRUS AUDIO JULIANNA DELUXE (6 PARÂMETROS / 2 PÁGINAS)
 * Base: F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin
 * 
 * Página 1:
 *   [0] Depth (0..100)
 *   [1] Rate (0.1..10 Hz livre / Subdivisões no Tap)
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

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin';
const scratchTarget = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/QME-100_JULIANNA_V3_MOD.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V3_MOD.bin';

console.log('=== COMPILADOR JULIANNA V3 (6 PARÂMETROS: PÁGINA 1 + PÁGINA 2) ===');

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
const oldHdrSize = fw.readUInt32LE(vibOff - 0x1c); // 208
const newHdrSize = 240; // 0xf0
const newCodeSize = totalSize - newHdrSize; // 1916

// 1. Atualizar prefixo do plugin em vibOff - 0x20
fw.writeUInt32LE(newHdrSize, vibOff - 0x1c);  // hdrSize = 240
fw.writeUInt32LE(newCodeSize, vibOff - 0x18); // codeSize = 1916

// 2. Criar novo bloco de plugin de 2156 bytes
const newPlugin = Buffer.alloc(totalSize);

// Copiar o código existente (já com os trampolins do D-C-V) deslocado em 32 bytes:
const oldCode = fw.slice(vibOff + oldHdrSize, vibOff + totalSize);
oldCode.copy(newPlugin, newHdrSize, 0, newCodeSize);

// Copiar cabeçalho base 0..0x28:
fw.slice(vibOff, vibOff + 0x28).copy(newPlugin, 0);
newPlugin.writeUInt32LE(6, 0x20); // numParams = 6

// Tabela de strings a partir de 0xb8:
let strPtr = 0xb8;
function addString(str) {
  const pos = strPtr;
  newPlugin.write(str + '\0', pos, 'ascii');
  strPtr += (str.length + 1);
  return pos + 0x24; // offset relativo esperado pela engine
}

const nameDepth = addString('Depth');
const nameRate = addString('Rate');
const nameDCV = addString('d-c-v');
const nameSync = addString('Sync');
const nameShape = addString('Shape');
const nameDiv = addString('Div');
const nameTitle = addString('Julianna');

// Título do plugin (+0x14 e +0x18):
newPlugin.writeUInt32LE(nameTitle, 0x14);
newPlugin.writeUInt32LE(nameTitle, 0x18);

// Gravar descritores dos 6 parâmetros:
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

// Página 2 (As duas chaves):
// Shape: 3 posições (0=Sine, 1=Triangle, 2=Random)
writeDesc(4, nameShape, 0.0, 2.0, 1.0, 0.0, 0x8100ff04);
// Div: 3 posições (0=1/4, 1=1/4T, 2=1/8)
writeDesc(5, nameDiv, 0.0, 2.0, 1.0, 0.0, 0x8100ff05);

// Copiar novo plugin completo de volta para a firmware
newPlugin.copy(fw, vibOff);

// Salvar no scratch
fs.writeFileSync(scratchTarget, fw);
console.log('[+] Sucesso! Firmware V3 (6 Parâmetros) gerada no scratch:', scratchTarget);
