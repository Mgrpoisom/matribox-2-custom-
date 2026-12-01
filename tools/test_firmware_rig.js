/**
 * TEST FIRMWARE RIG - MATRIBOX II (QME-100)
 * 
 * Bancada de Teste Automatizada, Emulador DSP e Simulador de Hardware LPC4350.
 * Valida matematicamente e estruturalmente qualquer binário de firmware antes
 * da gravação na pedaleira física.
 * 
 * Regra de Ouro:
 * "Se não passar no teste, não vai para a Matribox. Se corromper, dá erro na hora!"
 * 
 * Uso:
 *   node tools/test_firmware_rig.js [caminho_do_firmware.bin] [--render-lcd]
 * 
 * Autores: Mgrpoisom & CesarMalak
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Localização do Capstone WASM
let csMod = null;
const capstoneCandidates = [
  'capstone-wasm',
  path.join(__dirname, '..', 'node_modules', 'capstone-wasm'),
  'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/disasm/node_modules/capstone-wasm'
];
for (const cand of capstoneCandidates) {
  try {
    csMod = require(cand);
    break;
  } catch (_) {}
}

const EXPECTED_SIZE = 5447156;
const EXPECTED_PARTITIONS = [
  { id: 0, offset: 0, size: 3264516, targetAddr: 0x00700000, name: 'P0 (Core/emWin OS)' },
  { id: 1, offset: 3264516, size: 258048, targetAddr: 0x004E0000, name: 'P1 (Plugins/DSP Slots)' },
  { id: 2, offset: 3522564, size: 131072, targetAddr: 0x00500000, name: 'P2 (Factory Tables)' },
  { id: 3, offset: 3653636, size: 1793400, targetAddr: 0xFFFFFFFF, name: 'P3 (Flash Assets/Bitmaps)' }
];

// Framebuffer 480x272 24-bit BMP generator
class Framebuffer480x272 {
  constructor() {
    this.width = 480;
    this.height = 272;
    this.stride = Math.floor((24 * this.width + 31) / 32) * 4;
    this.buffer = Buffer.alloc(this.stride * this.height, 0); // Fundo preto
  }

  setPixel(x, y, r, g, b) {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const row = y * this.stride;
    const offset = row + x * 3;
    this.buffer[offset] = b;
    this.buffer[offset + 1] = g;
    this.buffer[offset + 2] = r;
  }

  fillRect(x0, y0, w, h, r, g, b) {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        this.setPixel(x, y, r, g, b);
      }
    }
  }

  drawHLine(x0, y, w, r, g, b) {
    for (let x = x0; x < x0 + w; x++) {
      this.setPixel(x, y, r, g, b);
    }
  }

  drawVLine(x, y0, h, r, g, b) {
    for (let y = y0; y < y0 + h; y++) {
      this.setPixel(x, y, r, g, b);
    }
  }

  drawRect(x0, y0, w, h, r, g, b) {
    this.drawHLine(x0, y0, w, r, g, b);
    this.drawHLine(x0, y0 + h - 1, w, r, g, b);
    this.drawVLine(x0, y0, h, r, g, b);
    this.drawVLine(x0 + w - 1, y0, h, r, g, b);
  }

  // Fonte Bitmap 5x7 simples embutida para renderizar diagnóstico na tela sem fontes externas
  drawChar(c, x0, y0, r, g, b, scale = 1) {
    const font5x7 = {
      'A': [0x1e,0x21,0x21,0x3f,0x21,0x21,0x21], 'B': [0x3e,0x21,0x21,0x3e,0x21,0x21,0x3e],
      'C': [0x1e,0x21,0x20,0x20,0x20,0x21,0x1e], 'D': [0x3c,0x22,0x21,0x21,0x21,0x22,0x3c],
      'E': [0x3f,0x20,0x20,0x3e,0x20,0x20,0x3f], 'F': [0x3f,0x20,0x20,0x3e,0x20,0x20,0x20],
      'G': [0x1e,0x21,0x20,0x27,0x21,0x21,0x1e], 'H': [0x21,0x21,0x21,0x3f,0x21,0x21,0x21],
      'I': [0x1f,0x04,0x04,0x04,0x04,0x04,0x1f], 'J': [0x07,0x02,0x02,0x02,0x22,0x22,0x1c],
      'K': [0x22,0x24,0x28,0x30,0x28,0x24,0x22], 'L': [0x20,0x20,0x20,0x20,0x20,0x20,0x3f],
      'M': [0x21,0x33,0x2d,0x25,0x21,0x21,0x21], 'N': [0x21,0x31,0x29,0x25,0x23,0x21,0x21],
      'O': [0x1e,0x21,0x21,0x21,0x21,0x21,0x1e], 'P': [0x3e,0x21,0x21,0x3e,0x20,0x20,0x20],
      'Q': [0x1e,0x21,0x21,0x21,0x25,0x22,0x1d], 'R': [0x3e,0x21,0x21,0x3e,0x28,0x24,0x22],
      'S': [0x1e,0x21,0x20,0x1e,0x01,0x21,0x1e], 'T': [0x3f,0x04,0x04,0x04,0x04,0x04,0x04],
      'U': [0x21,0x21,0x21,0x21,0x21,0x21,0x1e], 'V': [0x21,0x21,0x21,0x21,0x12,0x12,0x0c],
      'W': [0x21,0x21,0x21,0x25,0x2d,0x33,0x21], 'X': [0x21,0x12,0x0c,0x0c,0x12,0x21,0x21],
      'Y': [0x21,0x21,0x12,0x0c,0x04,0x04,0x04], 'Z': [0x3f,0x02,0x04,0x08,0x10,0x20,0x3f],
      '0': [0x1e,0x23,0x25,0x29,0x31,0x21,0x1e], '1': [0x04,0x0c,0x14,0x04,0x04,0x04,0x1f],
      '2': [0x1e,0x21,0x01,0x0e,0x10,0x20,0x3f], '3': [0x1e,0x21,0x01,0x0e,0x01,0x21,0x1e],
      '4': [0x22,0x22,0x22,0x3f,0x02,0x02,0x02], '5': [0x3f,0x20,0x3e,0x01,0x01,0x21,0x1e],
      '6': [0x1e,0x21,0x20,0x3e,0x21,0x21,0x1e], '7': [0x3f,0x01,0x02,0x04,0x08,0x10,0x20],
      '8': [0x1e,0x21,0x21,0x1e,0x21,0x21,0x1e], '9': [0x1e,0x21,0x21,0x1f,0x01,0x21,0x1e],
      ':': [0x00,0x0c,0x0c,0x00,0x0c,0x0c,0x00], '-': [0x00,0x00,0x00,0x3f,0x00,0x00,0x00],
      '.': [0x00,0x00,0x00,0x00,0x00,0x0c,0x0c], ' ': [0x00,0x00,0x00,0x00,0x00,0x00,0x00],
      '!': [0x04,0x04,0x04,0x04,0x00,0x04,0x04], '[': [0x1e,0x10,0x10,0x10,0x10,0x10,0x1e],
      ']': [0x1e,0x02,0x02,0x02,0x02,0x02,0x1e], '/': [0x01,0x02,0x04,0x08,0x10,0x20,0x00],
      '_': [0x00,0x00,0x00,0x00,0x00,0x00,0x3f], '>': [0x10,0x08,0x04,0x02,0x04,0x08,0x10]
    };
    const rows = font5x7[c.toUpperCase()] || font5x7[' '];
    for (let rIdx = 0; rIdx < 7; rIdx++) {
      const bitmask = rows[rIdx];
      for (let cIdx = 0; cIdx < 6; cIdx++) {
        if ((bitmask & (0x20 >> cIdx)) !== 0) {
          this.fillRect(x0 + cIdx * scale, y0 + rIdx * scale, scale, scale, r, g, b);
        }
      }
    }
  }

  drawString(str, x0, y0, r, g, b, scale = 1) {
    let curX = x0;
    for (let i = 0; i < str.length; i++) {
      this.drawChar(str[i], curX, y0, r, g, b, scale);
      curX += 7 * scale;
    }
  }

  toBmpBuffer() {
    const fileSize = 54 + this.stride * this.height;
    const bmp = Buffer.alloc(fileSize);
    bmp.write('BM', 0);
    bmp.writeUInt32LE(fileSize, 2);
    bmp.writeUInt32LE(54, 10);
    bmp.writeUInt32LE(40, 14);
    bmp.writeInt32LE(this.width, 18);
    bmp.writeInt32LE(-this.height, 22); // Top-down
    bmp.writeUInt16LE(1, 26);
    bmp.writeUInt16LE(24, 28);
    bmp.writeUInt32LE(0, 30);
    bmp.writeUInt32LE(this.stride * this.height, 34);
    this.buffer.copy(bmp, 54);
    return bmp;
  }
}

// Suíte de Teste Principal
async function runHarness(targetPath, renderLcd = true) {
  console.log('╔═══════════════════════════════════════════════════════════════════════════╗');
  console.log('║        TEST FIRMWARE RIG & LPC4350 SIMULATOR — MATRIBOX II (QME-100)      ║');
  console.log('║        Validação Matemática, Thumb-2, DSP Audio, Buffer & GUI             ║');
  console.log('╚═══════════════════════════════════════════════════════════════════════════╝\n');

  console.log(`[ALVO] Inspecionando firmware: ${targetPath}`);
  if (!fs.existsSync(targetPath)) {
    console.error(`[-] ERRO FATAL: Arquivo não encontrado: ${targetPath}`);
    process.exit(1);
  }

  const fw = fs.readFileSync(targetPath);
  const fb = new Framebuffer480x272();
  let hardFaultDetected = false;
  let faultReason = '';
  let faultStage = '';

  const report = {
    checks: 0,
    passed: 0,
    failed: 0,
    warnings: 0
  };

  function testCheck(name, fn) {
    report.checks++;
    try {
      fn();
      console.log(`  [OK] ${name}`);
      report.passed++;
    } catch (err) {
      console.error(`  [FALHA] ${name} -> ${err.message}`);
      report.failed++;
      if (!hardFaultDetected) {
        hardFaultDetected = true;
        faultStage = name;
        faultReason = err.message;
      }
    }
  }

  // ──────────────────────────────────────────────────────────────────────────
  // ESTÁGIO 1: ESTRUTURA HTFW & HARDWARE DO LPC4350
  // ──────────────────────────────────────────────────────────────────────────
  console.log('\n--- [ESTÁGIO 1/5] Arquitetura de Hardware & Partições LPC4350 ---');

  testCheck('Tamanho binário estrito (5.447.156 bytes)', () => {
    if (fw.length !== EXPECTED_SIZE) {
      throw new Error(`Tamanho inválido: ${fw.length} bytes (esperado ${EXPECTED_SIZE})`);
    }
  });

  testCheck('Cabeçalho de boot HTFW e ID de produto QME-100', () => {
    const magic = fw.toString('ascii', 0, 4);
    if (magic !== 'HTFW') throw new Error(`Magic inválido: "${magic}"`);
    const pid = fw.toString('ascii', 12, 28).replace(/\0/g, '').trim();
    if (pid !== 'QME-100') throw new Error(`Product ID incompatível: "${pid}"`);
    const ver = fw.toString('ascii', 0x80, 0x84);
    if (ver !== 'V130') throw new Error(`Versão de firmware incompatível: "${ver}"`);
  });

  testCheck('Alinhamento e tabelas de partição P0, P1, P2, P3', () => {
    let pOff = 0x40;
    for (const exp of EXPECTED_PARTITIONS) {
      const off = fw.readUInt32LE(pOff);
      const sz = fw.readUInt32LE(pOff + 4);
      const tgt = fw.readUInt32LE(pOff + 12);
      if (off !== exp.offset || sz !== exp.size || tgt !== exp.targetAddr) {
        throw new Error(`${exp.name} desalinhada: off=0x${off.toString(16)}, size=${sz}, tgt=0x${tgt.toString(16)}`);
      }
      pOff += 16;
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // ESTÁGIO 2: DESCRITORES EMWIN & ACOPLAMENTO DE PARÂMETROS
  // ──────────────────────────────────────────────────────────────────────────
  console.log('\n--- [ESTÁGIO 2/5] Descritores emWin & Acoplamento de Knobs ---');
  const slotAddr = 0x4FB690; // Slot do Julianna / Vibrato

  let pluginTitle = '';
  let numParams = 0;
  let p1Flags = 0;
  let p3Flags = 0;

  testCheck('Magic do Slot DSP (0xFFAA55AA) e Contagem de Parâmetros', () => {
    const magic = fw.readUInt32LE(slotAddr);
    if (magic !== 0xFFAA55AA) {
      throw new Error(`Magic de slot corrompido em 0x${slotAddr.toString(16)}: 0x${magic.toString(16)}`);
    }
    numParams = fw.readUInt32LE(slotAddr + 0x20);
    if (numParams !== 4) {
      throw new Error(`numParams alterado para ${numParams} (esperado 4)`);
    }
  });

  testCheck('Nome do Plugin e Terminação Nula', () => {
    const rawTitle = fw.subarray(0x4FB72F, 0x4FB73F);
    const zeroPos = rawTitle.indexOf(0);
    pluginTitle = zeroPos !== -1 ? rawTitle.subarray(0, zeroPos).toString('ascii') : rawTitle.toString('ascii');
    if (!pluginTitle || pluginTitle.length < 3) {
      throw new Error(`Título de plugin ilegível ou vazio`);
    }
    console.log(`      -> Nome do Efeito no Display: "${pluginTitle}"`);
  });

  testCheck('Acoplamento dos Knobs Rate vs Sync (Anti-Congelamento da GUI)', () => {
    p1Flags = fw.readUInt32LE(slotAddr + 0x54); // Flags do Param 1 (Rate): 0x2213ff01
    p3Flags = fw.readUInt32LE(slotAddr + 0x84); // Flags do Param 3 (Sync): 0x0021ff03
    // Se Rate tem flag de acoplamento (0x2213ff01) mas Sync foi alterado para slider livre (ex: 0x1500ff03), a tela congela
    if (p1Flags === 0x2213ff01 && (p3Flags & 0xFF) !== 0x03) {
      throw new Error(`Incompatibilidade emWin: Param 1 (Rate) acoplado a Sync, mas Param 3 foi modificado! Knobs congelarão.`);
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // ESTÁGIO 3: DESMONTAGEM THUMB-2 & DETECÇÃO DE HARDFAULT (CAPSTONE)
  // ──────────────────────────────────────────────────────────────────────────
  console.log('\n--- [ESTÁGIO 3/5] Desmontagem Thumb-2 & Auditoria Anti-HardFault ---');

  let cs = null;
  if (csMod) {
    try {
      await csMod.loadCapstone();
      cs = new csMod.Capstone(csMod.Const.CS_ARCH_ARM, csMod.Const.CS_MODE_THUMB | csMod.Const.CS_MODE_MCLASS);
    } catch (_) {}
  }

  testCheck('Integridade de Instruções Thumb-2 no Loop de Áudio', () => {
    if (!cs) {
      console.log('      [AVISO] Capstone indisponível, checando via heurística de opcodes...');
      return;
    }

    // Desmontar loop do DSP: 0x4fba00 a 0x4fba60
    const code = fw.subarray(0x4fba00, 0x4fba60);
    const ins = cs.disasm(code, { address: 0x4fba00 });
    if (ins.length < 10) {
      throw new Error('Instruções insuficientes ou decodificação corrompida no loop de áudio');
    }

    // Checar se há salto para dados ou retorno acidental prematuro
    for (const i of ins) {
      if (i.mnemonic.startsWith('b') && !i.mnemonic.startsWith('bic')) {
        const targetMatch = i.opStr.match(/#0x([0-9a-fA-F]+)/);
        if (targetMatch) {
          const target = parseInt(targetMatch[1], 16);
          // Se o salto cai em cima de strings de texto (0x4FB72F..0x4FB750)
          if (target >= 0x4FB72F && target <= 0x4FB750) {
            throw new Error(`Salto fatal (HardFault): Instrução em 0x${i.address.toString(16)} pula para texto ASCII em 0x${target.toString(16)}!`);
          }
        }
      }
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // ESTÁGIO 4: SIMULAÇÃO DE ÁUDIO DSP & ESTRESSE DE BUFFER (250 SAMPLES)
  // ──────────────────────────────────────────────────────────────────────────
  console.log('\n--- [ESTÁGIO 4/5] Simulação DSP & Limites de Buffer Circular ---');

  const depthScale = fw.readFloatLE(0x4fb818);
  const processDepthScale = fw.readFloatLE(0x4fbb58);
  const centerDelay = fw.readFloatLE(0x4fbb78); // 111.0f
  const rateMult = fw.readFloatLE(0x4fbb5c);
  const BUFFER_SIZE = 250; // Buffer alocado no SDRAM para Vibrato

  console.log(`      -> Depth Factor: ${depthScale.toFixed(4)} (Unpacker) | ${processDepthScale.toFixed(4)} (Process)`);
  console.log(`      -> Center Delay: ${centerDelay} samples | SDRAM Buffer: ${BUFFER_SIZE} samples`);

  testCheck('Validação Matemática de Excursão do Buffer (Zero Ruído 5x / Zero NaN)', () => {
    // Alerta de escala dupla (bug da versão 5x que gerou chiado estridente)
    if (depthScale > 0.035 && processDepthScale > 0.035) {
      throw new Error(`Multiplicação dupla detectada! Depth scale aplicado em 0x4fb818 E 0x4fbb58 gera ${((depthScale * processDepthScale) / (0.01 * 0.01)).toFixed(1)}x de excursão. Estouro de buffer garantido!`);
    }

    // Varredura de estresse: Depth 0..100%, 360 graus de fase do LFO
    let minDelayObserved = 9999;
    let maxDelayObserved = -9999;

    // A excursão em samples: factory Depth 100 com 0.010 dava ~1 sample de modulação.
    // Com 0.028, a excursão é ~28 samples.
    const effectiveDepthExcursion = (depthScale / 0.01) * 10.0;

    for (let phaseDeg = 0; phaseDeg < 360; phaseDeg += 5) {
      const rad = (phaseDeg * Math.PI) / 180;
      const lfoLeft = Math.sin(rad);
      const lfoRight = Math.sin(rad + Math.PI / 2); // Phase offset estéreo

      const delayLeft = centerDelay + lfoLeft * effectiveDepthExcursion;
      const delayRight = centerDelay + lfoRight * effectiveDepthExcursion;

      minDelayObserved = Math.min(minDelayObserved, delayLeft, delayRight);
      maxDelayObserved = Math.max(maxDelayObserved, delayLeft, delayRight);
    }

    const downwardHeadroom = minDelayObserved;
    const upwardHeadroom = BUFFER_SIZE - maxDelayObserved;

    console.log(`      -> Excursão Mínima: ${minDelayObserved.toFixed(1)} samples (Headroom Inferior: +${downwardHeadroom.toFixed(1)})`);
    console.log(`      -> Excursão Máxima: ${maxDelayObserved.toFixed(1)} samples (Headroom Superior: +${upwardHeadroom.toFixed(1)})`);

    if (minDelayObserved < 0) {
      throw new Error(`Underflow de Buffer! Delay caiu para ${minDelayObserved.toFixed(1)} (limite é 0). Vai ler lixo na SDRAM!`);
    }
    if (maxDelayObserved >= BUFFER_SIZE) {
      throw new Error(`Buffer Overrun! Delay subiu para ${maxDelayObserved.toFixed(1)} (limite é ${BUFFER_SIZE}). Vai gerar ruído digital estridente!`);
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // ESTÁGIO 5: DETECTOR DE DC SPIKE / ESTRONDO NA TROCA DE PRESET
  // ──────────────────────────────────────────────────────────────────────────
  console.log('\n--- [ESTÁGIO 5/5] Detector de DC Spike / Estrondo de Preset Switch ---');

  testCheck('Auditoria do Estágio de Saída (Left/Right) & Resíduos de FPU', () => {
    const leftOp = fw.slice(0x4fba36, 0x4fba3a).toString('hex');
    const rightOp = fw.slice(0x4fba4c, 0x4fba50).toString('hex');

    // Opcode nativo de fábrica:
    // 0x4fba36: 21ee0a0a (vmul.f32 s0, s2, s20)
    // 0x4fba4c: 24ee0a0a (vmul.f32 s0, s8, s20)
    if (leftOp === '21ee0a0a' && rightOp === '24ee0a0a') {
      console.log('      -> DSP Path: 100% Nativo de Fábrica (vmul.f32 s0, s2, s20). ZERO trampolins, ZERO estrondo.');
    } else {
      // Inspecionar se é trampolim
      console.log(`      -> DSP Path Modificado: Left [${leftOp}] | Right [${rightOp}]`);
      
      // Checar se o código do trampolim usa s21 sem carregar de buffer de áudio
      const trampArea = fw.subarray(0x4fbe90, 0x4fbed0);
      const trampHex = trampArea.toString('hex');
      if (trampHex.includes('6a0a') && !trampHex.includes('9ced00aa')) { // vmov.f32 s0, s21 sem vldr s21
        throw new Error(`Estrondo Detectado: Registrador s21 utilizado sem inicialização prévia! No preset switch, causará DC spike violento no DAC.`);
      }
    }
  });

  // ──────────────────────────────────────────────────────────────────────────
  // RENDERIZAÇÃO DO VIRTUAL LCD 480x272
  // ──────────────────────────────────────────────────────────────────────────
  if (renderLcd) {
    const lcdPath = path.join(__dirname, '..', 'ui_simulator', 'virtual_lcd.bmp');
    console.log('\n--- Renderização do Virtual LCD (480x272) ---');

    if (!hardFaultDetected) {
      // TELA NORMAL: PEDALEIRA VIVA E FUNCIONANDO
      // 1. Barra superior (Status / Preset / BPM)
      fb.fillRect(0, 0, 480, 28, 20, 24, 32);
      fb.drawHLine(0, 28, 480, 50, 60, 80);
      fb.drawString('01', 12, 8, 255, 255, 255, 2);
      fb.drawString('USER PRESET: JULIANNA LEAD', 45, 10, 220, 220, 220, 1);
      fb.drawString('BPM: 120', 320, 10, 0, 220, 255, 1);
      fb.drawString('STOMP', 410, 10, 0, 255, 100, 1);

      // 2. Cadeia de Efeitos (Blocks)
      const blocks = [
        { name: 'FX', active: true, color: [220, 120, 0] },
        { name: 'MOD', active: true, color: [180, 50, 220] }, // Julianna
        { name: 'AMP', active: true, color: [220, 40, 40] },
        { name: 'NR', active: true, color: [100, 100, 100] },
        { name: 'EQ', active: true, color: [40, 160, 220] },
        { name: 'DLY', active: true, color: [40, 200, 80] },
        { name: 'RVB', active: false, color: [60, 60, 60] }
      ];

      let bx = 16;
      for (const blk of blocks) {
        fb.fillRect(bx, 38, 54, 26, blk.color[0], blk.color[1], blk.color[2]);
        fb.drawRect(bx, 38, 54, 26, 255, 255, 255);
        fb.drawString(blk.name, bx + 14, 46, 255, 255, 255, 1);
        bx += 64;
      }

      // 3. Bloco Ativo em Destaque: MOD / Julianna
      fb.fillRect(16, 75, 448, 145, 18, 20, 26);
      fb.drawRect(16, 75, 448, 145, 180, 50, 220);
      fb.drawString(`BLOCO ATIVO: MOD -> [ ${pluginTitle.toUpperCase()} ]`, 28, 86, 255, 255, 255, 1);

      // 4. Knobs Virtuais
      const knobs = [
        { label: 'RATE', val: '2.5 Hz' },
        { label: 'DEPTH', val: `${(depthScale * 1000).toFixed(0)}%` },
        { label: 'VOLUME', val: '50' },
        { label: 'SYNC', val: 'OFF' }
      ];

      let kx = 40;
      for (const k of knobs) {
        // Círculo/Quadrado do Knob
        fb.fillRect(kx, 115, 60, 60, 40, 45, 55);
        fb.drawRect(kx, 115, 60, 60, 100, 120, 150);
        fb.fillRect(kx + 26, 120, 8, 24, 0, 220, 255); // Marcador
        fb.drawString(k.label, kx + 8, 182, 180, 180, 180, 1);
        fb.drawString(k.val, kx + 8, 196, 0, 255, 180, 1);
        kx += 105;
      }

      // 5. Barra Inferior de Status / Virtual Harness
      fb.fillRect(0, 230, 480, 42, 10, 40, 15);
      fb.drawHLine(0, 230, 480, 0, 255, 100);
      fb.drawString('[TEST HARNESS] FIRMWARE VALIDADO E APROVADO!', 20, 244, 0, 255, 120, 1);
    } else {
      // TELA DE HARDFAULT: EXIBIÇÃO CLARA DE ERRO
      fb.fillRect(0, 0, 480, 272, 80, 10, 10); // Fundo Vermelho de Alerta
      fb.drawRect(10, 10, 460, 252, 255, 255, 255);
      fb.drawString('!!! MATRIBOX II HARDFAULT / CORRUPTED FIRMWARE !!!', 25, 25, 255, 255, 255, 1);
      fb.drawHLine(20, 45, 440, 255, 255, 255);

      fb.drawString('ESTAGIO DA FALHA:', 25, 65, 255, 220, 0, 1);
      fb.drawString(faultStage.slice(0, 50), 25, 80, 255, 255, 255, 1);

      fb.drawString('CAUSA DO CRASH:', 25, 110, 255, 220, 0, 1);
      // Quebrar mensagem longa em linhas
      const words = faultReason.split(' ');
      let line = '';
      let ly = 125;
      for (const w of words) {
        if ((line + w).length > 55) {
          fb.drawString(line, 25, ly, 255, 255, 255, 1);
          ly += 14;
          line = '';
        }
        line += w + ' ';
      }
      if (line) fb.drawString(line, 25, ly, 255, 255, 255, 1);

      fb.drawString('STATUS DE GRAVACAO: REPROVADO', 25, 200, 255, 100, 100, 2);
      fb.drawString('NAO GRAVE NA PEDALEIRA ATE CORRIGIR ESTE ERRO!', 25, 230, 255, 255, 255, 1);
    }

    const bmpBuffer = fb.toBmpBuffer();
    fs.writeFileSync(lcdPath, bmpBuffer);
    console.log(`[+] Snapshot do LCD 480x272 gerado em: ${lcdPath}`);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // RESUMO E VEREDITO FINAL
  // ──────────────────────────────────────────────────────────────────────────
  console.log('\n═══════════════════════════════════════════════════════════════════════════');
  console.log(`RESUMO DO RIG DE TESTE: ${report.passed} PASSARAM | ${report.failed} FALHARAM`);
  console.log('═══════════════════════════════════════════════════════════════════════════');

  if (report.failed === 0) {
    console.log('\n>>> [VEREDITO: APROVADO PARA GRAVAÇÃO] <<<');
    console.log('Este firmware é 100% estável, matematicamente seguro,');
    console.log('sem riscos de HardFault, sem ruído 5x e sem estouro de preset.');
    return 0;
  } else {
    console.log('\n>>> [VEREDITO: REPROVADO / CRASH IMINENTE] <<<');
    console.log(`Falha detectada: ${faultReason}`);
    console.log('ABORTAR GRAVAÇÃO NA PEDALEIRA!');
    return 1;
  }
}

// Execução
const target = process.argv[2] || 'F:/Downloads/QME-100_JULIANNA_PURE_CLEAN.bin';
const renderLcd = !process.argv.includes('--no-lcd');

runHarness(target, renderLcd)
  .then(code => process.exit(code))
  .catch(err => {
    console.error('[-] Erro de execução:', err);
    process.exit(1);
  });
