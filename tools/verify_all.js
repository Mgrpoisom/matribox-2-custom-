/**
 * SUÍTE ÚNICA DE TESTES E VALIDAÇÃO - MATRIBOX II (QME-100)
 * Substitui checagens avulsas testando estrutura HTFW, Guardrails Anti-Brick,
 * PT-BR, Stereo VU DSP, Pattern Tremolo (Capstone + Simulação das 11 figuras),
 * White LED Mod (0x31ADC9), integridade do package.json e Simulador UI.
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const assert = require('assert');

const REPO = path.resolve(__dirname, '..');
const STOCK_PATH = path.join(REPO, 'QME-100_FW_USB_V1.3.0.bin');
const MOD_DIR = path.join(REPO, 'firmware', 'modified');

let csMod = null;
for (const candidate of [
  'capstone-wasm',
  path.join(REPO, 'node_modules', 'capstone-wasm'),
  'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/disasm/node_modules/capstone-wasm'
]) {
  try {
    csMod = require(candidate);
    break;
  } catch (_) {}
}

const EXPECTED_SIZE = 5447156;
const EXPECTED_PARTITIONS = [
  { id: 0, offset: 0, size: 3264516, targetAddr: '0x00700000' },
  { id: 1, offset: 3264516, size: 258048, targetAddr: '0x004E0000' },
  { id: 2, offset: 3522564, size: 131072, targetAddr: '0x00500000' },
  { id: 3, offset: 3653636, size: 1793400, targetAddr: '0xFFFFFFFF' }
];

const EXPECTED_11_PATTERNS = [
  [2, 2, 4, 8],
  [2, 4, 8, 4],
  [3, 3],
  [3, 6],
  [3, 3, 6, 6],
  [1, 3, 1, 3],
  [1, 1, 2, 1],
  [2, 1, 2, 1],
  [1, 2, 1, 2],
  [2, 2, 1, 1],
  [4, 2, 4, 2]
];

const TAP_COLOR_OFFSET = 0x31ADC9;

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`[PASS] ${name}`);
    passed++;
  } catch (err) {
    console.error(`[FAIL] ${name} -> ${err.message}`);
    failed++;
  }
}

async function main() {
  console.log('====================================================================');
  console.log('SUÍTE ÚNICA DE TESTES — MATRIBOX II CUSTOM FIRMWARE (Mgrpoisom & CesarMalak)');
  console.log('====================================================================\n');

  assert(fs.existsSync(STOCK_PATH), `Firmware stock não encontrado: ${STOCK_PATH}`);
  const stock = fs.readFileSync(STOCK_PATH);

  // 1. Referência Stock
  console.log('--- [1/5] Referência Stock (QME-100_FW_USB_V1.3.0.bin) ---');
  test('Stock: tamanho exato (5.447.156 bytes), HTFW, QME-100, V130', () => {
    assert.strictEqual(stock.length, EXPECTED_SIZE);
    assert.strictEqual(stock.toString('ascii', 0, 4), 'HTFW');
    assert.strictEqual(stock.toString('ascii', 12, 28).replace(/\0/g, '').trim(), 'QME-100');
    assert.strictEqual(stock.toString('ascii', 0x80, 0x84), 'V130');
  });

  test('Stock: bytes originais nos pontos de patch DSP, Tremolo e Tap LED intactos', () => {
    assert.strictEqual(stock.slice(0x301d8, 0x301da).toString('hex'), '0844');
    assert.strictEqual(stock.slice(0x301ee, 0x301f6).toString('hex'), '0069b84949690844');
    assert.strictEqual(stock[TAP_COLOR_OFFSET], 0x03);
    assert.strictEqual(stock.readFloatLE(0x5016c8), 0.0);
    assert.strictEqual(stock.slice(0x501764, 0x501766).toString('hex'), '09d1');
    assert.strictEqual(stock.slice(0x501946, 0x50194a).toString('hex'), 'd8bf0026');
    assert.strictEqual(stock.slice(0x501984, 0x501988).toString('hex'), 'db0f4941');
    assert.strictEqual(stock.slice(0x501988, 0x50198c).toString('hex'), '83f9223f');
  });

  // 2. Guardrail Anti-Brick & PT-BR em firmware/modified/*.bin
  console.log('\n--- [2/5] Guardrail Estrutural + PT-BR em firmware/modified/*.bin ---');
  const modBins = fs.readdirSync(MOD_DIR).filter(f => f.endsWith('.bin')).sort();
  assert(modBins.length >= 5, 'Esperado pelo menos 5 binários em firmware/modified/');

  let cs = null;
  if (csMod) {
    await csMod.loadCapstone();
    cs = new csMod.Capstone(csMod.Const.CS_ARCH_ARM, csMod.Const.CS_MODE_THUMB | csMod.Const.CS_MODE_MCLASS);
  }

  for (const binName of modBins) {
    const binPath = path.join(MOD_DIR, binName);
    const buf = fs.readFileSync(binPath);
    const sha = crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();

    test(`${binName}: Guardrail HTFW + 4 partições alinhadas (${sha.slice(0, 12)}...)`, () => {
      assert.strictEqual(buf.length, EXPECTED_SIZE, `Tamanho inválido: ${buf.length}`);
      assert.strictEqual(buf.toString('ascii', 0, 4), 'HTFW');
      assert.strictEqual(buf.toString('ascii', 12, 28).replace(/\0/g, '').trim(), 'QME-100');
      assert.strictEqual(buf.toString('ascii', 0x80, 0x84), 'V130');

      let pOff = 0x40;
      for (const exp of EXPECTED_PARTITIONS) {
        const off = buf.readUInt32LE(pOff);
        const sz = buf.readUInt32LE(pOff + 4);
        const tgt = '0x' + buf.readUInt32LE(pOff + 12).toString(16).padStart(8, '0').toUpperCase();
        assert.strictEqual(off, exp.offset, `P${exp.id} offset`);
        assert.strictEqual(sz, exp.size, `P${exp.id} size`);
        assert.strictEqual(tgt, exp.targetAddr, `P${exp.id} target`);
        pOff += 16;
      }
    });

    test(`${binName}: Tradução PT-BR preservada (Modo Stomp / Volume do Preset / Tremolo)`, () => {
      assert(buf.includes(Buffer.from('Modo Stomp', 'utf8')), 'Falta "Modo Stomp"');
      assert(buf.includes(Buffer.from('Volume do Preset', 'utf8')), 'Falta "Volume do Preset"');
      assert(buf.includes(Buffer.from('Tremolo', 'utf8')), 'Falta "Tremolo"');
    });
  }

  // 3. Base PT-BR pura & Backup 2-2-4-8
  console.log('\n--- [3/5] Validação Base PT-BR & Backup 2-2-4-8 ---');
  test('QME-100_PTBR_V1.3.0.bin: Partição 3 100% idêntica ao Stock (0 diffs)', () => {
    const ptbr = fs.readFileSync(path.join(MOD_DIR, 'QME-100_PTBR_V1.3.0.bin'));
    for (let i = 0x37c084; i < stock.length; i++) {
      if (ptbr[i] !== stock[i]) {
        throw new Error(`Divergência em 0x${i.toString(16)}: ${ptbr[i]} vs ${stock[i]}`);
      }
    }
  });

  test('BACKUP_QME-100_PATTERN_TREM_2248_V1.3.0.bin: SHA-256 exato preservado (857197f)', () => {
    const bak = fs.readFileSync(path.join(MOD_DIR, 'BACKUP_QME-100_PATTERN_TREM_2248_V1.3.0.bin'));
    const sha = crypto.createHash('sha256').update(bak).digest('hex').toUpperCase();
    assert.strictEqual(sha, '28B9FD605F88E2519FF213E43158F43C4772A67BDF3C7918E52E24803C66BC83');
  });

  // 4. Stereo VU + Pattern Tremolo 11 Figuras + White LED Oficial
  console.log('\n--- [4/5] Stereo VU + Pattern Tremolo 11 Figuras + White LED ---');
  const tremBase = fs.readFileSync(path.join(MOD_DIR, 'QME-100_PATTERN_TREM_V1.3.0.bin'));
  const whiteFw = fs.readFileSync(path.join(MOD_DIR, 'QME-100_WHITELED_V1.3.0.bin'));

  for (const activeName of ['QME-100_PATTERN_TREM_V1.3.0.bin', 'QME-100_FW_STEREO_VU_BETA.bin', 'QME-100_WHITELED_V1.3.0.bin']) {
    const fw = fs.readFileSync(path.join(MOD_DIR, activeName));

    test(`${activeName}: Afinador 100% calibrado de fábrica (0x301d8 / 0x301ee)`, () => {
      assert.strictEqual(fw.slice(0x301d8, 0x301da).toString('hex'), '0844');
      assert.strictEqual(fw.slice(0x301ee, 0x301f6).toString('hex'), '0069b84949690844');
    });

    test(`${activeName}: Descritores originais intactos (3 params, Depth/Rate/Sync) + Sync=On + Square Pan`, () => {
      assert.strictEqual(fw.readUInt32LE(0x501680), 3, 'numParams alterado!');
      assert.strictEqual(fw.toString('ascii', 0x5016d0, 0x5016e8), 'Sync\0Rate\0Depth\0Tremolo\0');
      assert.strictEqual(fw.readFloatLE(0x5016c8), 1.0);
      assert.strictEqual(fw[0x501732], 0x10);
      assert.strictEqual(fw.slice(0x501764, 0x501766).toString('hex'), '09d1', 'Sync=Off branch perdido');
      assert.strictEqual(fw.slice(0x50177a, 0x501788).toString('hex'), stock.slice(0x50177a, 0x501788).toString('hex'), 'Sync=Off code corrompido');
      assert.strictEqual(fw.slice(0x501772, 0x501774).toString('hex'), '09e0', 'b #0x501788');
      assert.strictEqual(fw.slice(0x5018a0, 0x5018a4).toString('hex'), 'b0ee419a', 'vmov.f32 s18, s2');
      assert(Math.abs(fw.readFloatLE(0x501984) - 2 * Math.PI) < 1e-5, 's30 != 2*pi');
      assert.strictEqual(fw.readFloatLE(0x501988), 2.5, 'Square Pan s17 != 2.5f');
    });

    test(`${activeName}: Capstone disassembly confirma código Thumb-2 e BL válido (sem crash de pilha)`, () => {
      assert(cs, 'capstone-wasm não encontrado para desmontagem');
      const codeIns = cs.disasm(fw.subarray(0x501788, 0x5017f0), { address: 0x501788 });
      const text = codeIns.map(i => `0x${i.address.toString(16)}: ${i.mnemonic} ${i.opStr}`).join('\n');
      assert(text.includes('0x5017b2: ldrb r2, [r7, r6]'), 'Instrução ldrb r2, [r7, r6] inválida!');
      assert(text.includes('0x5017d8: b #0x50184e'), 'Retorno b #0x50184e ausente!');
      assert(text.includes('0x5017da: it gt\n0x5017dc: bxgt lr'), 'Guard it gt/bxgt lr ausente!');

      const blIns = cs.disasm(fw.subarray(0x501946, 0x50194a), { address: 0x501946 });
      assert.strictEqual(blIns.length, 1);
      assert.strictEqual(`${blIns[0].mnemonic} ${blIns[0].opStr}`, 'bl #0x5017da');
    });

    test(`${activeName}: Simulação direta das 11 tabelas em ROM (0x5017f0 / 0x501808) confere todas as figuras`, () => {
      for (let r5 = 0; r5 < 11; r5++) {
        const off = fw[0x5017f0 + r5 * 2];
        const len = fw[0x5017f0 + r5 * 2 + 1];
        const beats = Array.from(fw.subarray(0x501808 + off, 0x501808 + off + len));
        assert.deepStrictEqual(beats, EXPECTED_11_PATTERNS[r5], `Posição Rate ${r5 + 1} divergiu: ${beats}`);

        const totalWraps = beats.reduce((a, b) => a + b, 0);
        const expectedWraps = [];
        for (const w of beats) for (let k = 0; k < w; k++) expectedWraps.push(w);
        expectedWraps.push(beats[0]);

        for (let step = 0; step <= totalWraps; step++) {
          let rem = step;
          let picked = null;
          for (let pass = 0; pass < 2; pass++) {
            for (const w of beats) {
              if (rem < w) { picked = w; break; }
              rem -= w;
            }
            if (picked !== null) break;
            rem = 0;
          }
          assert.strictEqual(picked, expectedWraps[step], `Pos ${r5 + 1} wrap ${step}`);
        }
      }
    });
  }

  test('White LED (QME-100_WHITELED_V1.3.0.bin): Tap Tempo Branco Puro (0x31ADC9: 0x07)', () => {
    assert.strictEqual(whiteFw[TAP_COLOR_OFFSET], 0x07, 'White LED não está com Branco Puro (0x07)');
  });

  test('Integridade FUN_0000b0be (Meter Drawer): WHITELED 100% stock e STEREO_VU_BETA verificado sem crash', () => {
    const whiteled = fs.readFileSync(path.join(MOD_DIR, 'QME-100_WHITELED_V1.3.0.bin'));
    const stereovu = fs.readFileSync(path.join(MOD_DIR, 'QME-100_FW_STEREO_VU_BETA.bin'));
    
    // WHITELED deve ser 100% idêntico ao stock na rotina de meter
    assert.strictEqual(
      whiteled.subarray(0xb15e, 0xb208).toString('hex'),
      stock.subarray(0xb15e, 0xb208).toString('hex'),
      'WHITELED diverge do stock seguro!'
    );

    // STEREO_VU_BETA deve conter a tabela de widgets ajustada e o loop in-place
    assert.strictEqual(stereovu.readUInt16LE(0xf35e1), 1, 'OUT y0 deve ser 1');
    assert.strictEqual(stereovu.readUInt16LE(0xf35e3), 185, 'OUT xSize deve ser 185');
    assert.strictEqual(stereovu.readUInt16LE(0xf35e5), 10, 'OUT ySize deve ser 10');
    assert.strictEqual(stereovu.readUInt16LE(0xf35fb), 290, 'IN x0 deve ser 290');
    assert.strictEqual(stereovu.readUInt16LE(0xf35fd), 1, 'IN y0 deve ser 1');
    assert.strictEqual(stereovu.readUInt16LE(0xf35ff), 185, 'IN xSize deve ser 185');
    assert.strictEqual(stereovu.readUInt16LE(0xf3601), 10, 'IN ySize deve ser 10');

    // Valida que o loop in-place termina com pop limpo idêntico ao stock
    assert.strictEqual(
      stereovu.subarray(0xb202, 0xb208).toString('hex'),
      stock.subarray(0xb202, 0xb208).toString('hex'),
      'Epílogo do Meter Drawer deve ser idêntico ao stock (add sp, #0x30; movs r0, #0; pop)'
    );
  });

  if (cs) cs.close();

  // 5. Estrutura do Projeto, Simulador UI & Downloads
  console.log('\n--- [5/5] Estrutura do Projeto, Simulador UI & Downloads ---');
  test('package.json: todos os scripts apontam para arquivos existentes', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
    assert(pkg.scripts && pkg.scripts.test, 'Script "test" ausente em package.json');
    for (const [k, cmd] of Object.entries(pkg.scripts)) {
      const m = cmd.match(/^node\s+([^\s]+)/);
      if (m) {
        const target = path.join(REPO, m[1]);
        assert(fs.existsSync(target), `Script "${k}" aponta para arquivo inexistente: ${m[1]}`);
      }
    }
  });

  test('Simulador UI: index.html, assets_data.js e bitmaps presentes', () => {
    assert(fs.existsSync(path.join(REPO, 'ui_simulator', 'index.html')));
    assert(fs.existsSync(path.join(REPO, 'ui_simulator', 'assets_data.js')));
    const bmps = fs.readdirSync(path.join(REPO, 'ui_simulator', 'assets')).filter(f => f.endsWith('.bmp'));
    assert(bmps.length >= 160, `Poucos assets BMP: ${bmps.length}`);
  });

  const downloadsDir = 'F:\\Downloads';
  if (!process.argv.includes('--no-downloads') && fs.existsSync(downloadsDir)) {
    test('Downloads: binários copiados batem byte-a-byte com o repositório', () => {
      for (const f of [
        'QME-100_PATTERN_TREM_V1.3.0.bin',
        'QME-100_FW_STEREO_VU_BETA.bin',
        'BACKUP_QME-100_PATTERN_TREM_2248_V1.3.0.bin',
        'QME-100_WHITELED_V1.3.0.bin'
      ]) {
        const dl = path.join(downloadsDir, f);
        const rp = path.join(MOD_DIR, f);
        assert(fs.existsSync(dl), `Ausente em Downloads: ${f}`);
        const h1 = crypto.createHash('sha256').update(fs.readFileSync(dl)).digest('hex');
        const h2 = crypto.createHash('sha256').update(fs.readFileSync(rp)).digest('hex');
        assert.strictEqual(h1, h2, `Download desatualizado: ${f}`);
      }
    });
  } else {
    console.log('[INFO] Checagem de F:\\Downloads ignorada neste ambiente');
  }

  console.log('\n====================================================================');
  console.log(`RESUMO DA SUÍTE: ${passed} PASSARAM | ${failed} FALHARAM`);
  console.log('====================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
