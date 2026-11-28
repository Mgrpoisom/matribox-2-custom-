/**
 * BUILD DEFINITIVO 11 FIGURAS NO RATE (4/4 + PÊNDULO + 6/8 + ATMOSFERA/SWELLS)
 * Square Pan + Stereo VU DSP Core + PT-BR 105 termos
 * Autores: Mgrpoisom & CesarMalak
 * Sonicake Matribox II (QME-100) Custom Firmware Toolkit
 *
 * Knob Rate (Sync = On, 11 posições nativas):
 *   1 (1/1):  2 - 2 - 4 - 8
 *   2 (1/2):  2 - 4 - 8 - 4 (Pêndulo)
 *   3 (1/2.): 3 - 3         (6/8 - 2 tempos)
 *   4 (1/2T): 3 - 6         (6/8 - 2 tempos)
 *   5 (1/4):  3 - 3 - 6 - 6 (6/8 - 4 tempos)
 *   6 (1/4.): 1 - 3 - 1 - 3 (6/8 - 4 tempos)
 *   7 (1/4T): 1 - 1 - 2 - 1 (Atmosfera)
 *   8 (1/8):  2 - 1 - 2 - 1 (Atmosfera)
 *   9 (1/8.): 1 - 2 - 1 - 2 (Atmosfera)
 *  10 (1/8T): 2 - 2 - 1 - 1 (Atmosfera)
 *  11 (1/16): 4 - 2 - 4 - 2 (Atmosfera)
 * Sync = Off: Tremolo manual livre em Hz (0.1 .. 10.0 Hz) em Square Pan
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cp = require('child_process');

const repo = path.resolve(__dirname, '..');
const baseFile = path.join(repo, 'firmware', 'modified', 'QME-100_PTBR_V1.3.0.bin');
const stockFile = path.join(repo, 'QME-100_FW_USB_V1.3.0.bin');

const outStereoVu = path.join(repo, 'firmware', 'modified', 'QME-100_FW_STEREO_VU_BETA.bin');
const outPatternTrem = path.join(repo, 'firmware', 'modified', 'QME-100_PATTERN_TREM_V1.3.0.bin');
const downloadsDir = 'F:\\Downloads';

const EXPECTED_SIZE = 5447156;
const BASE_ADDR = 0x501788;
const END_LIMIT = 0x50184e;
const WRAP_CALLSITE = 0x501946;

function buildBlob11() {
  const bytes = [];
  const labels = {};
  const fixups = [];

  function here() { return BASE_ADDR + bytes.length; }
  function emit16(val) { bytes.push(val & 0xff, (val >> 8) & 0xff); }
  function emit32Pair(w1, w2) { emit16(w1); emit16(w2); }
  function emitHex(hex) {
    const b = Buffer.from(hex, 'hex');
    for (const byte of b) bytes.push(byte);
  }
  function align4() {
    while ((here() & 3) !== 0) emit16(0xbf00);
  }
  function mark(name) { labels[name] = here(); }

  // 1. Converte s2 (Rate index 0..10) em r5 com clamp seguro [0..10]
  emit32Pair(0xeebd, 0x2ac1); // vcvt.s32.f32 s4, s2
  emit32Pair(0xee12, 0x5a10); // vmov r5, s4
  emit16(0x2d0a);             // cmp r5, #10
  emit16(0xbf88);             // it hi
  emit16(0x250a);             // movhi r5, #10

  // 2. r7 = &pat_data[offset], r5 = num_beats
  fixups.push({ pos: bytes.length, addr: here(), type: 'adr', rd: 6, target: 'pat_table' });
  emit16(0xa600);
  emit32Pair(0xeb06, 0x0645); // add.w r6, r6, r5, lsl #1
  emit16(0x7837);             // ldrb r7, [r6, #0]
  emit16(0x7875);             // ldrb r5, [r6, #1]
  fixups.push({ pos: bytes.length, addr: here(), type: 'adr', rd: 6, target: 'pat_data' });
  emit16(0xa600);
  emit16(0x19f7);             // adds r7, r6, r7

  // 3. Carrega contador de wraps r3 de [0x2024F410] via ip (r12)
  emitHex('4ff2104cc2f2240c'); // movw ip, #0xf410; movt ip, #0x2024
  emit32Pair(0xf8dc, 0x3000); // ldr.w r3, [ip]

  // 4. Loop decodificador por batida
  mark('retry');
  emit16(0x2600);             // movs r6, #0
  mark('loop');
  emit16(0x5dba);             // ldrb r2, [r7, r6] -> w = 1, 2, 3, 4, 6 ou 8
  emit16(0x4293);             // cmp r3, r2
  fixups.push({ pos: bytes.length, addr: here(), type: 'bcond', cond: 0x3 /* blo */, target: 'found' });
  emit16(0xd300);
  emit16(0x1a9b);             // subs r3, r3, r2
  emit16(0x3601);             // adds r6, #1
  emit16(0x42ae);             // cmp r6, r5
  fixups.push({ pos: bytes.length, addr: here(), type: 'bcond', cond: 0x3 /* blo */, target: 'loop' });
  emit16(0xd300);

  // Reinicia contador ao fim do ciclo completo do padrão
  emit16(0x2300);             // movs r3, #0
  emit32Pair(0xf8cc, 0x3000); // str.w r3, [ip]
  fixups.push({ pos: bytes.length, addr: here(), type: 'b_label', target: 'retry' });
  emit16(0xe000);

  // Encontrou batida ativa: s4 = 1.0f / (float)w
  mark('found');
  emit32Pair(0xee02, 0x2a10); // vmov s4, r2
  emit32Pair(0xeeb8, 0x2ac2); // vcvt.f32.s32 s4, s4
  emit32Pair(0xeeb7, 0x3a00); // vmov.f32 s6, #1.0
  emit32Pair(0xee83, 0x2a02); // vdiv.f32 s4, s6, s4
  fixups.push({ pos: bytes.length, addr: here(), type: 'b_abs', target: 0x50184e });
  emit16(0xe000);

  // 5. Sub-rotina de fim de wrap (BL em 0x501946)
  mark('sub_cycle_wrap');
  emitHex('c8bf704700264ff21042c2f224021368013313607047');

  // 6. Diretório e dados dos 11 padrões no knob Rate
  const patterns = [
    [2, 2, 4, 8], //  1 (1/1):  2 - 2 - 4 - 8
    [2, 4, 8, 4], //  2 (1/2):  2 - 4 - 8 - 4 (Pêndulo)
    [3, 3],       //  3 (1/2.): 3 - 3 (6/8)
    [3, 6],       //  4 (1/2T): 3 - 6 (6/8)
    [3, 3, 6, 6], //  5 (1/4):  3 - 3 - 6 - 6 (6/8)
    [1, 3, 1, 3], //  6 (1/4.): 1 - 3 - 1 - 3 (6/8)
    [1, 1, 2, 1], //  7 (1/4T): 1 - 1 - 2 - 1 (Atmosfera)
    [2, 1, 2, 1], //  8 (1/8):  2 - 1 - 2 - 1 (Atmosfera)
    [1, 2, 1, 2], //  9 (1/8.): 1 - 2 - 1 - 2 (Atmosfera)
    [2, 2, 1, 1], // 10 (1/8T): 2 - 2 - 1 - 1 (Atmosfera)
    [4, 2, 4, 2], // 11 (1/16): 4 - 2 - 4 - 2 (Atmosfera)
  ];

  align4();
  mark('pat_table');
  let patOffset = 0;
  for (const pat of patterns) {
    bytes.push(patOffset, pat.length);
    patOffset += pat.length;
  }

  align4();
  mark('pat_data');
  for (const pat of patterns) {
    for (const w of pat) bytes.push(w);
  }

  while (here() < END_LIMIT) emit16(0xbf00);
  if (here() !== END_LIMIT) {
    throw new Error(`Overflow em 0x${here().toString(16)} > 0x${END_LIMIT.toString(16)}`);
  }

  const buf = Buffer.from(bytes);

  for (const f of fixups) {
    const targetAddr = f.target in labels ? labels[f.target] : f.target;
    const pc = f.addr + 4;
    if (f.type === 'bcond') {
      const diff = (targetAddr - pc) >> 1;
      buf.writeUInt16LE(0xd000 | (f.cond << 8) | (diff & 0xff), f.pos);
    } else if (f.type === 'b_abs' || f.type === 'b_label') {
      const diff = (targetAddr - pc) >> 1;
      buf.writeUInt16LE(0xe000 | (diff & 0x7ff), f.pos);
    } else if (f.type === 'adr') {
      if ((targetAddr & 3) !== 0) throw new Error(`${f.target} desalinhado`);
      const diff = targetAddr - (pc & ~3);
      if (diff < 0 || (diff % 4) !== 0 || diff / 4 > 255) throw new Error(`adr fora de faixa: ${f.target}`);
      buf.writeUInt16LE(0xa000 | (f.rd << 8) | (diff >> 2), f.pos);
    }
  }

  // BL em 0x501946 -> sub_cycle_wrap
  const blOff = labels['sub_cycle_wrap'] - (WRAP_CALLSITE + 4);
  const s = blOff < 0 ? 1 : 0;
  const imm24 = blOff & 0x1ffffff;
  const i1 = (imm24 >> 23) & 1;
  const i2 = (imm24 >> 22) & 1;
  const j1 = (~(i1 ^ s)) & 1;
  const j2 = (~(i2 ^ s)) & 1;
  const w1 = 0xf000 | (s << 10) | ((imm24 >> 12) & 0x3ff);
  const w2 = 0xd000 | (j1 << 13) | (j2 << 11) | ((imm24 >> 1) & 0x7ff);
  const blBuf = Buffer.alloc(4);
  blBuf.writeUInt16LE(w1, 0);
  blBuf.writeUInt16LE(w2, 2);

  return { buf, labels, blBuf };
}

console.log('====================================================================');
console.log('BUILD 11 PADRÕES RÍTMICOS NO KNOB RATE + SQUARE PAN + STEREO VU + PT-BR');
console.log('Autores: Mgrpoisom & CesarMalak');
console.log('====================================================================');

if (!fs.existsSync(baseFile) || !fs.existsSync(stockFile)) {
  console.error('[-] Erro: Arquivos base não encontrados.');
  process.exit(1);
}

const fw = fs.readFileSync(baseFile);
const stock = fs.readFileSync(stockFile);

if (fw.length !== EXPECTED_SIZE) {
  console.error(`[-] Tamanho inválido: ${fw.length}`);
  process.exit(1);
}

function assertHex(offset, expectedHex, label) {
  const len = expectedHex.length / 2;
  const actual = fw.slice(offset, offset + len).toString('hex');
  const stockHex = stock.slice(offset, offset + len).toString('hex');
  if (actual !== expectedHex || stockHex !== expectedHex) {
    console.error(`[-] MISMATCH em ${label} (0x${offset.toString(16)}): atual=${actual}, stock=${stockHex}, esperado=${expectedHex}`);
    process.exit(1);
  }
  console.log(`[✓] ${label} (0x${offset.toString(16)}): ${actual}`);
}

function assertMatchesStock(offset, len, label) {
  const actual = fw.slice(offset, offset + len).toString('hex');
  const stockHex = stock.slice(offset, offset + len).toString('hex');
  if (actual !== stockHex) {
    console.error(`[-] MISMATCH vs stock em ${label} (0x${offset.toString(16)})`);
    process.exit(1);
  }
  console.log(`[✓] ${label} (0x${offset.toString(16)}, ${len}B): igual ao stock`);
}

console.log('\n--- Verificando bytes originais ---');
assertHex(0x5016c8, '00000000', 'Tremolo Sync default');
assertHex(0x501732, '0c', 'Tremolo init offset byte');
assertHex(0x501764, '09d1', 'Tremolo Sync = Off branch');
assertHex(0x501772, '09d1', 'Tremolo Sync = On entry branch');
assertMatchesStock(0x50177a, 14, 'Tremolo Sync = Off Hz mode code');
assertMatchesStock(BASE_ADDR, END_LIMIT - BASE_ADDR, 'Tremolo Sync = On selector zone');
assertMatchesStock(0x5018a0, 4, 'Tremolo smoothed period load');
assertHex(0x501946, 'd8bf0026', 'Tremolo cycle wrap');
assertHex(0x501984, 'db0f4941', 'Tremolo LFO period constant s30 (4*pi)');
assertHex(0x501988, '83f9223f', 'Tremolo waveshape scale s17');
assertHex(0x301d8, '0844', 'DSP OUT L mono sum');
assertHex(0x301ee, '0069b84949690844', 'DSP Pair 2 sum');

console.log('\n--- Aplicando motor 11 figuras rítmicas no knob Rate ---');
const { buf, labels, blBuf } = buildBlob11();
console.log('Labels:', Object.fromEntries(Object.entries(labels).map(([k, v]) => [k, '0x' + v.toString(16)])));

fw.writeFloatLE(1.0, 0x5016c8);                    // Sync default = On
fw[0x501732] = 0x10;                               // Zera 0x2024F410 no init
Buffer.from('09e0', 'hex').copy(fw, 0x501772);     // b #0x501788 (preserva 0x501764 para Sync=Off manual)
buf.copy(fw, BASE_ADDR);                           // Motor + 11 padrões (0x501788..0x50184d)
Buffer.from('b0ee419a', 'hex').copy(fw, 0x5018a0); // vmov.f32 s18, s2
blBuf.copy(fw, WRAP_CALLSITE);                     // bl #0x5017da
fw.writeFloatLE(2 * Math.PI, 0x501984);            // s30 = 2*pi (1 ciclo exato por wrap)
fw.writeFloatLE(2.5, 0x501988);                    // Square Pan waveshape

// Stereo VU DSP Core legacy NOPs removidos: preserva Afinador (Tuner) 100% calibrado de fábrica
// (Stereo VU real é implementado diretamente no TopBar Drawer)

if (fw.length !== EXPECTED_SIZE) {
  console.error(`[-] Erro: Tamanho final inválido (${fw.length})`);
  process.exit(1);
}

fs.writeFileSync(outStereoVu, fw);
fs.writeFileSync(outPatternTrem, fw);

if (fs.existsSync(downloadsDir)) {
  fs.copyFileSync(outStereoVu, path.join(downloadsDir, 'QME-100_FW_STEREO_VU_BETA.bin'));
  fs.copyFileSync(outPatternTrem, path.join(downloadsDir, 'QME-100_PATTERN_TREM_V1.3.0.bin'));
}

const sha256 = crypto.createHash('sha256').update(fw).digest('hex').toUpperCase();
console.log(`\n[+] Salvo em firmware/modified/ (${fw.length} bytes)`);
console.log(`[+] SHA-256: ${sha256}`);

console.log('\n--- Executando Guardrail & Suíte Única ---');
const guardrailScript = path.join(repo, 'tools', 'guardrail.js');
console.log(cp.execSync(`node "${guardrailScript}" "${outStereoVu}"`, { encoding: 'utf8' }));
console.log(cp.execSync(`node "${guardrailScript}" "${outPatternTrem}"`, { encoding: 'utf8' }));
console.log(cp.execSync(`node "${path.join(__dirname, 'verify_all.js')}"`, { encoding: 'utf8' }));
