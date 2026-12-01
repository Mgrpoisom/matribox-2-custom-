/**
 * MATRIBOX II (QME-100) — REAL ARM CORTEX-M7 EMULATOR PROBE (Unicorn Engine)
 * Executes the real NXP i.MX RT10xx firmware starting at Reset Vector 0x00000471.
 */
const fs = require('fs');
const path = require('path');
const MUnicorn = require('./node_modules/@alexaltea/unicorn-js/dist/unicorn_arm.js');

const FW_PATH = process.argv[2] || 'F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin';

async function main() {
  const uc = await MUnicorn();
  const fw = fs.readFileSync(FW_PATH);

  // Parse HTFW partitions
  const PAYLOAD_BASE = 0x80;
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const e = 0x40 + i * 16;
    const relOff = fw.readUInt32LE(e);
    const size = fw.readUInt32LE(e + 4);
    const flags = fw.readUInt32LE(e + 8);
    const tgt = fw.readUInt32LE(e + 12);
    parts.push({ i, relOff, size, flags, tgt, data: Buffer.from(fw.subarray(PAYLOAD_BASE + relOff, PAYLOAD_BASE + relOff + size)) });
  }

  const p0 = parts[0].data;
  const itcmSize = p0.readUInt32LE(0x0c);   // 0x33401
  const sdramStart = 0x20 + itcmSize;       // 0x33421
  const sdramSize = p0.readUInt32LE(0x18);  // 0x2e9bd9
  const itcm = Buffer.from(p0.subarray(0x20, sdramStart));
  const sdram = Buffer.from(p0.subarray(sdramStart, sdramStart + sdramSize));

  const initialSp = itcm.readUInt32LE(0x00);
  const resetVec = itcm.readUInt32LE(0x04);
  console.log(`[BOOT] Loaded ${path.basename(FW_PATH)}`);
  console.log(`[BOOT] ITCM: 0x00000000 (${itcm.length} B) | SDRAM: 0x80000000 (${sdram.length} B)`);
  console.log(`[BOOT] SP=0x${initialSp.toString(16)} Reset=0x${resetVec.toString(16)}`);

  // Use MODE_THUMB (ARMv7 with full single+double-precision VFPv4/v5 like Cortex-M7!)
  const emu = new uc.Unicorn(uc.ARCH_ARM, uc.MODE_THUMB);

  // Map NXP i.MX RT105x/RT106x Memory
  emu.mem_map(0x00000000, 0x00080000, uc.PROT_ALL); // 512KB ITCM
  emu.mem_map(0x20000000, 0x00080000, uc.PROT_ALL); // 512KB DTCM
  emu.mem_map(0x20200000, 0x00100000, uc.PROT_ALL); // 1MB OCRAM
  emu.mem_map(0x40000000, 0x00500000, uc.PROT_ALL); // 5MB Peripherals
  emu.mem_map(0x60000000, 0x01000000, uc.PROT_ALL); // 16MB FlexSPI XIP Flash
  emu.mem_map(0x80000000, 0x02000000, uc.PROT_ALL); // 32MB SEMC SDRAM
  emu.mem_map(0xE0000000, 0x00100000, uc.PROT_ALL); // 1MB Cortex-M PPB

  emu.mem_write(0x00000000, itcm);
  emu.mem_write(0x80000000, sdram);
  // Virtual 16MB NOR Flash buffer (also mapped at 0x60000000 for XIP)
  // EXACT MATRIBOX II FLASH MAP:
  //   0x4E0000 (128 KB): P2 = Factory Presets starting at 0x35c07c (magic 0x5AA5: 'Matribox II', 'Brit Drive', ...)
  //   0x500000 (1.8 MB): P3 = ALL 96 DSP Effects & Parameter Tables (including 'Julianna'!)
  //   0x700000..0x7FFFFF: User Presets/Settings storage -> starts 0xFF (erased)
  const norFlash = Buffer.alloc(0x1000000, 0xFF);
  parts[1].data.copy(norFlash, 0x480000);
  // Align P2 to the 0x5AA5 preset header (-8 bytes from 0x35c084 -> 0x35c07c)
  const p2Aligned = fw.subarray(0x35c07c, 0x35c07c + parts[2].size);
  p2Aligned.copy(norFlash, 0x4E0000);
  parts[3].data.copy(norFlash, 0x500000);
  emu.mem_write(0x60000000, norFlash);

  let flexIpcr0 = 0;
  let flexIpcr1 = 0;
  let flexReadPos = 0;
  let flexReadRem = 0;
  let flexWriteActive = false;
  let flexWritePos = 0;
  let flexWriteRem = 0;
  let flexTxBuf = Buffer.alloc(128, 0);

  function fillFlexSpiRxFifo() {
    const chunk = Buffer.alloc(128, 0xFF);
    const seq = (flexIpcr1 >>> 16) & 0xF;
    if (seq === 4 || (flexReadRem === 1 && flexReadPos === 0)) {
      // Read Status Register -> 0x00 (ready, not busy)
      chunk[0] = 0x00;
    } else if (flexReadPos < norFlash.length) {
      const n = Math.min(128, norFlash.length - flexReadPos);
      norFlash.copy(chunk, 0, flexReadPos, flexReadPos + n);
    }
    emu.mem_write(0x402A8100, chunk);
    buf4.writeUInt32LE(0x00000010, 0); // 16 * 8 = 128 bytes in RX FIFO
    emu.mem_write(0x402A80F0, buf4);
  }

  function flushFlexSpiTxChunk(bytesToCommit) {
    if (!flexWriteActive || flexWriteRem <= 0) return;
    const n = Math.min(bytesToCommit, flexWriteRem, norFlash.length - flexWritePos);
    if (n > 0) {
      flexTxBuf.copy(norFlash, flexWritePos, 0, n);
      emu.mem_write(0x60000000 + flexWritePos, Buffer.from(flexTxBuf.subarray(0, n)));
      flexWritePos += n;
      flexWriteRem -= n;
    }
    if (flexWriteRem <= 0) flexWriteActive = false;
  }

  // Stub Cortex-M-only MSR/MRS helpers when running in ARMv7-A VFPv5 Thumb-2 mode
  emu.mem_write(0x47a, Buffer.from([0x00, 0xbf, 0x00, 0xbf])); // msr msp, r2 -> nop; nop
  emu.mem_write(0xc18c, Buffer.from([0x00, 0x20, 0x70, 0x47])); // DisableGlobalIRQ -> movs r0, #0; bx lr
  emu.mem_write(0xc194, Buffer.from([0x70, 0x47, 0x00, 0xbf])); // EnableGlobalIRQ -> bx lr
  // Stub hardware-only MPU, PinMux, Backlight PWM, FlexSPI HW init, Audio DMA init, and Unique-ID check
  emu.mem_write(0x12c30, Buffer.from([0x70, 0x47])); // BOARD_ConfigMPU -> bx lr
  emu.mem_write(0x12e24, Buffer.from([0x70, 0x47])); // BOARD_InitPins -> bx lr
  emu.mem_write(0x120fc, Buffer.from([0x70, 0x47])); // Backlight_PWM_Init -> bx lr
  emu.mem_write(0x15cce, Buffer.from([0x70, 0x47])); // FLEXSPI_Init -> bx lr
  emu.mem_write(0x15fac, Buffer.from([0x70, 0x47])); // FLEXSPI_SetFlashConfig -> bx lr
  emu.mem_write(0x16190, Buffer.from([0x70, 0x47])); // FLEXSPI_UpdateLUT -> bx lr
  emu.mem_write(0x10b02, Buffer.from([0x00, 0x20, 0x70, 0x47])); // Hardware Unique-ID check -> movs r0, #0; bx lr
  emu.mem_write(0x249c, Buffer.from([0x70, 0x47]));  // Audio/DSP SAI DMA init -> bx lr (UI-only mode)
  emu.mem_write(0x10edc, Buffer.from([0x00, 0x20, 0x70, 0x47])); // ScanButtons -> bx lr (virtual buttons written directly to 0x20258c00!)
  emu.mem_write(0x1ad3a, Buffer.from([0x00, 0xbf])); // Semihosting bkpt #0xab -> nop

  // Pre-seed FlexSPI STS0 = 0x03 (SEQIDLE | ARBIDLE), IPRXFSTS = 0x10
  const buf4 = Buffer.alloc(4);
  buf4.writeUInt32LE(0x00000003, 0);
  emu.mem_write(0x402A80E0, buf4);
  buf4.writeUInt32LE(0x00000010, 0);
  emu.mem_write(0x402A80F0, buf4);
  // Pre-seed FlexSPI INTR = 0x61 (IPCMDDONE | IPRXWA | IPTXWE)
  buf4.writeUInt32LE(0x00000061, 0);
  emu.mem_write(0x402A8014, buf4);
  // Pre-seed CCM_ANALOG PLLs with LOCK bit (bit 31)
  buf4.writeUInt32LE(0x80002001, 0);
  for (let a = 0x400D8000; a <= 0x400D8180; a += 0x10) {
    emu.mem_write(a, buf4);
  }

  emu.reg_write_i32(uc.ARM_REG_SP, initialSp);
  // Enable VFP/NEON in ARMv7-A (CPACR c1_c0_2 = 0xF00000, FPEXC = 0x40000000)
  try { emu.reg_write_i32(uc.ARM_REG_C1_C0_2, 0x00F00000); } catch(_) {}
  try { emu.reg_write_i32(uc.ARM_REG_FPEXC, 0x40000000); } catch(_) {}

  // SysTick emulation
  let systickVal = 0x00FFFFFF;
  let systickCount = 0;
  function advanceSysTick(delta) {
    systickVal -= delta;
    if (systickVal <= 0) {
      systickVal = 0x00FFFFFF;
      systickCount++;
      buf4.writeUInt32LE(systickCount >>> 0, 0);
      emu.mem_write(0x20258ba4, buf4);
    }
    buf4.writeUInt32LE(systickVal >>> 0, 0);
    emu.mem_write(0xE000E018, buf4);
  }

  emu.hook_add(uc.HOOK_MEM_READ, (h, t, a) => {
    if ((Number(a) >>> 0) === 0xE000E018) advanceSysTick(0x00200000);
  }, null, 0xE000E010, 0xE000E01F);

  emu.hook_add(uc.HOOK_MEM_READ, () => {
    advanceSysTick(0x01000000);
  }, null, 0x20258ba4, 0x20258ba7);

  // Peripheral hooks
  const mmioReads = new Map();
  const mmioWrites = new Map();
  let lcdCurBuf = 0;
  let lcdNextBuf = 0;
  let lcdCtrl = 0;

  // Pre-seed GPIO1/GPIO3 = 0xFFFFFFFF and Raw Buttons [0x20258c00] = 0xFFFFFFFF (all released, active-low!)
  buf4.writeUInt32LE(0xFFFFFFFF, 0);
  emu.mem_write(0x401B8000, buf4);
  emu.mem_write(0x401C0000, buf4);
  emu.mem_write(0x20258c00, buf4);

  // Hook ONLY specific hardware ranges (5x faster than hooking all 5MB!)
  emu.hook_add(uc.HOOK_MEM_READ, (h, t, a) => {
    const addr = Number(a) >>> 0;
    if (addr >= 0x400D8000 && addr <= 0x400D81FF) {
      const cur = Buffer.from(emu.mem_read(addr, 4)).readUInt32LE(0);
      buf4.writeUInt32LE((cur | 0x80000000) >>> 0, 0);
      emu.mem_write(addr, buf4);
    } else if (addr === 0x400FC048) {
      buf4.writeUInt32LE(0, 0);
      emu.mem_write(addr, buf4);
    }
  }, null, 0x400D8000, 0x400FCFFF);

  emu.hook_add(uc.HOOK_MEM_READ, (h, t, a) => {
    const addr = Number(a) >>> 0;
    if (addr === 0x402A80E0) {
      buf4.writeUInt32LE(0x00000003, 0);
      emu.mem_write(addr, buf4);
    } else if (addr === 0x402A8014) {
      buf4.writeUInt32LE(0x00000061, 0);
      emu.mem_write(addr, buf4);
    } else if (addr === 0x402B8000) {
      buf4.writeUInt32LE(lcdCtrl >>> 0, 0);
      emu.mem_write(addr, buf4);
    } else if (addr === 0x402B8010) {
      buf4.writeUInt32LE(0x00000200, 0);
      emu.mem_write(addr, buf4);
    } else if (addr === 0x402E0140 || addr === 0x402E0340) {
      const cur = Buffer.from(emu.mem_read(addr, 4)).readUInt32LE(0);
      if (cur & 2) {
        buf4.writeUInt32LE((cur & ~2) >>> 0, 0);
        emu.mem_write(addr, buf4);
      }
    }
  }, null, 0x402A8000, 0x402E0FFF);

  emu.hook_add(uc.HOOK_MEM_WRITE, (h, t, a, s, v) => {
    const addr = Number(a) >>> 0;
    const val = Number(v) >>> 0;
    const pc = emu.reg_read_i32(uc.ARM_REG_PC) >>> 0;
    const key = `0x${addr.toString(16)}`;
    mmioWrites.set(key, { val, pc, count: ((mmioWrites.get(key)?.count) || 0) + 1 });

    // FlexSPI IPCR0 (addr), IPCR1 (size/seq), IPCMD (trigger), TFDR (TX FIFO), INTR (FIFO pop/push)
    if (addr === 0x402A80A0) flexIpcr0 = val;
    if (addr === 0x402A80A4) flexIpcr1 = val;
    if (addr === 0x402A80B0 && (val & 1)) {
      const seq = (flexIpcr1 >>> 16) & 0xF;
      const sz = flexIpcr1 & 0xFFFF;
      if (seq === 6) {
        // 4KB Sector Erase
        const base = flexIpcr0 & ~0xFFF;
        if (base + 0x1000 <= norFlash.length) {
          norFlash.fill(0xFF, base, base + 0x1000);
          emu.mem_write(0x60000000 + base, Buffer.alloc(0x1000, 0xFF));
        }
      } else if (seq === 9) {
        // Page Program (Write)
        flexWriteActive = true;
        flexWritePos = flexIpcr0;
        flexWriteRem = sz;
        flexTxBuf.fill(0xFF);
      } else {
        // Read (seq 2 or seq 4 status)
        flexReadPos = flexIpcr0;
        flexReadRem = sz;
        fillFlexSpiRxFifo();
      }
    }
    if (addr >= 0x402A8180 && addr < 0x402A8200 && flexWriteActive) {
      const off = addr - 0x402A8180;
      flexTxBuf.writeUInt32LE(val >>> 0, off);
      // Note: NXP SDK writes TFDR[0] and TFDR[1] (8 bytes) then writes INTR=0x40 (IPTXWE)
    }
    if (addr === 0x402A8014 && (val & 0x40) && flexWriteActive) {
      flushFlexSpiTxChunk(8);
    }
    if (addr === 0x402A8014 && (val & 0x20)) {
      flexReadPos += 8;
      if (flexReadRem > 8) flexReadRem -= 8; else flexReadRem = 0;
      fillFlexSpiRxFifo();
    }
    // Track eLCDIF writes (standard NXP SET=+4, CLR=+8, TOG=+C registers!)
    if (addr >= 0x402B8000 && addr <= 0x402B8FFF) {
      console.log(`*** [eLCDIF WRITE] addr=0x${addr.toString(16)} val=0x${val.toString(16)} PC=0x${pc.toString(16)}`);
      if (addr === 0x402B8000) {
        lcdCtrl = val;
        if (val & 0x80000000) lcdCtrl |= 0x40000000; // SFTRST sets CLKGATE
      } else if (addr === 0x402B8004) { // CTRL_SET
        lcdCtrl = (lcdCtrl | val) >>> 0;
        if (val & 0x80000000) lcdCtrl = (lcdCtrl | 0x40000000) >>> 0;
        buf4.writeUInt32LE(lcdCtrl >>> 0, 0);
        emu.mem_write(0x402B8000, buf4);
      } else if (addr === 0x402B8008) { // CTRL_CLR
        lcdCtrl = (lcdCtrl & ~val) >>> 0;
        buf4.writeUInt32LE(lcdCtrl >>> 0, 0);
        emu.mem_write(0x402B8000, buf4);
      } else if (addr === 0x402B800C) { // CTRL_TOG
        lcdCtrl = (lcdCtrl ^ val) >>> 0;
        buf4.writeUInt32LE(lcdCtrl >>> 0, 0);
        emu.mem_write(0x402B8000, buf4);
      }
      if (addr === 0x402B8040) lcdCurBuf = val;
      if (addr === 0x402B8050) lcdNextBuf = val;
    }
  }, null, 0x402A8000, 0x402B8FFF);

  // Track main() milestones (remove hook after reaching main loop 0x928 for max speed!)
  let reachedMainLoop = false;
  let mainHook = emu.hook_add(uc.HOOK_CODE, (h, a) => {
    const pc = Number(a) >>> 0;
    if (!reachedMainLoop) {
      console.log(`[MAIN] PC=0x${pc.toString(16)}`);
      if (pc === 0x928) {
        reachedMainLoop = true;
        console.log('[MAIN] >>> ENTERED REAL MATRIBOX II MAIN OS LOOP! <<<');
      }
    }
  }, null, 0x8f0, 0x928);

  // Capture abort()
  emu.hook_add(uc.HOOK_CODE, () => {
    const lr = emu.reg_read_i32(uc.ARM_REG_LR) >>> 0;
    console.log(`[ABORT!] Called from LR=0x${lr.toString(16)} R0=0x${(emu.reg_read_i32(uc.ARM_REG_R0)>>>0).toString(16)}`);
    emu.emu_stop();
  }, null, 0x19b28, 0x19b28);

  // Removed HOOK_BLOCK for 20x speed! Run in chunks of 20M instructions so we can monitor progress & dump LCD!
  emu.hook_add(uc.HOOK_MEM_UNMAPPED, (h, t, a, s) => {
    console.log(`[UNMAPPED] type=${t} addr=0x${(Number(a)>>>0).toString(16)} size=${s} PC=0x${(emu.reg_read_i32(uc.ARM_REG_PC)>>>0).toString(16)}`);
    return false;
  }, null, 1, 0);

  emu.hook_add(uc.HOOK_INTR, (h, intno) => {
    console.log(`[INTR] intno=${intno} PC=0x${(emu.reg_read_i32(uc.ARM_REG_PC)>>>0).toString(16)} LR=0x${(emu.reg_read_i32(uc.ARM_REG_LR)>>>0).toString(16)}`);
    emu.emu_stop();
  }, null, 1, 0);

  console.log('\n[RUN] Booting real Matribox II Cortex-M7 (full speed)...');
  let curPc = resetVec;
  let prevSlicePc = 0;
  const REG_MAP = [uc.ARM_REG_R0, uc.ARM_REG_R1, uc.ARM_REG_R2, uc.ARM_REG_R3, uc.ARM_REG_R4, uc.ARM_REG_R5, uc.ARM_REG_R6, uc.ARM_REG_R7, uc.ARM_REG_R8, uc.ARM_REG_R9, uc.ARM_REG_R10, uc.ARM_REG_R11, uc.ARM_REG_R12];
  for (let slice = 0; slice < 65; slice++) {
    try {
      emu.emu_start(curPc, 0, 0, 8000000);
    } catch (err) {
      const p = emu.reg_read_i32(uc.ARM_REG_PC) >>> 0;
      const hw = Buffer.from(emu.mem_read(p, 4));
      const h0 = hw.readUInt16LE(0), h1 = hw.readUInt16LE(2);
      // Auto-emulate Cortex-M MRS (0xF3EF) and MSR (0xF380..0xF38F) in ARMv7-A Thumb-2 mode
      if (h0 === 0xF3EF) {
        const rd = (h1 >>> 8) & 0xF;
        if (rd < REG_MAP.length) emu.reg_write_i32(REG_MAP[rd], 0);
        curPc = (p + 4) | 1;
        continue;
      } else if ((h0 & 0xFFF0) === 0xF380) {
        curPc = (p + 4) | 1;
        continue;
      }
      console.log(`[EMU ERR slice ${slice}] PC=0x${p.toString(16)} hw=${hw.toString('hex')}:`, err.message || err);
      break;
    }
    const p = emu.reg_read_i32(uc.ARM_REG_PC) >>> 0;
    const lr = emu.reg_read_i32(uc.ARM_REG_LR) >>> 0;
    if (slice % 10 === 0 || slice === 64) {
      console.log(`[SLICE ${slice}] PC=0x${p.toString(16)} LR=0x${lr.toString(16)} LCD_BUF=0x${lcdCurBuf.toString(16)}/${lcdNextBuf.toString(16)}`);
    }
    prevSlicePc = p;
    curPc = p | 1;
    // Advance SysTick fast so boot splash finishes smoothly (~150ms per slice)
    systickCount += 10;
    buf4.writeUInt32LE(systickCount >>> 0, 0);
    emu.mem_write(0x20258ba4, buf4);
  }

  console.log(`\n[DONE] PC=0x${(emu.reg_read_i32(uc.ARM_REG_PC)>>>0).toString(16)} LR=0x${(emu.reg_read_i32(uc.ARM_REG_LR)>>>0).toString(16)}`);
  console.log(`[LCD] CUR_BUF=0x${lcdCurBuf.toString(16)} NEXT_BUF=0x${lcdNextBuf.toString(16)} CTRL=0x${lcdCtrl.toString(16)}`);

  for (const [name, fbAddr] of [['buf0', lcdCurBuf], ['buf1', lcdNextBuf]]) {
    if (fbAddr >= 0x80000000 && fbAddr < 0x82000000) {
      const w = 480, h = 272;
      const raw = Buffer.from(emu.mem_read(fbAddr, w * h * 4));
      let nonZero = 0;
      for (let i = 0; i < raw.length; i++) if (raw[i] !== 0) nonZero++;
      console.log(`[LCD DUMP ${name}] 0x${fbAddr.toString(16)}: Non-zero bytes = ${nonZero} / ${raw.length}`);
      if (nonZero > 0) {
        const rowSize = Math.floor((24 * w + 31) / 32) * 4;
        const bmp = Buffer.alloc(54 + rowSize * h);
        bmp.write('BM', 0);
        bmp.writeUInt32LE(bmp.length, 2);
        bmp.writeUInt32LE(54, 10);
        bmp.writeUInt32LE(40, 14);
        bmp.writeInt32LE(w, 18);
        bmp.writeInt32LE(-h, 22);
        bmp.writeUInt16LE(1, 26);
        bmp.writeUInt16LE(24, 28);
        bmp.writeUInt32LE(rowSize * h, 34);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const o = (y * w + x) * 4;
            const d = 54 + y * rowSize + x * 3;
            bmp[d] = raw[o]; bmp[d + 1] = raw[o + 1]; bmp[d + 2] = raw[o + 2];
          }
        }
        const outBmp = path.join(__dirname, `real_lcd_${name}.bmp`);
        fs.writeFileSync(outBmp, bmp);
        console.log(`[LCD DUMP ${name}] SAVED REAL MATRIBOX II SCREEN -> ${outBmp}`);
      }
    }
  }

  console.log('\n--- Top MMIO Reads ---');
  for (const [k, v] of Array.from(mmioReads.entries()).sort((a,b) => b[1].count - a[1].count).slice(0, 15)) {
    console.log(`  ${k}: ${v.count}x (PC=0x${v.pc.toString(16)})`);
  }
}

main().catch(console.error);
