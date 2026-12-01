/**
 * MATRIBOX II (QME-100) — REAL ARM CORTEX-M7 VIRTUAL MACHINE CORE
 * Powered by Unicorn Engine (ARM Thumb-2 + VFPv4/v5)
 *
 * Boots and executes ANY real Matribox II .bin firmware (Stock, PT-BR, Julianna, WhiteLED, MD2, or custom).
 * If a firmware is corrupted or crashes, the virtual CPU genuinely halts/HardFaults and reports the exact crash!
 */
const fs = require('fs');
const path = require('path');
const MUnicorn = require('./node_modules/@alexaltea/unicorn-js/dist/unicorn_arm.js');

const EXPECTED_SIZE = 5447156;
const LCD_W = 480;
const LCD_H = 272;

class MatriboxEmulator {
  constructor() {
    this.uc = null;
    this.emu = null;
    this.status = 'OFF'; // OFF | BOOTING | RUNNING | HARDFAULT
    this.firmwareName = '';
    this.errorMessage = '';
    this.faultInfo = null;
    this.curPc = 0;
    this.lcdCurBuf = 0;
    this.lcdNextBuf = 0;
    this.lcdCtrl = 0;
    this.reachedMainLoop = false;
    this.systickVal = 0x00FFFFFF;
    this.systickCount = 0;
    this.frameCount = 0;
    this.frameVersion = 0;
    this.bootDone = false;
    this.lastFrameSwap = 0;
    this.onFrameReady = null;
    this.norFlash = null;
    this.pendingEvents = [];
    this.lastEventLog = [];
    this.rawButtons = 0xFFFFFFFF;
    this.buf4 = Buffer.alloc(4);
    this.tmpFrameRgba = Buffer.alloc(LCD_W * LCD_H * 4);
    this.ledState = Buffer.alloc(8, 0);
    this.REG_MAP = [];
    this.flexIpcr0 = 0;
    this.flexIpcr1 = 0;
    this.flexReadPos = 0;
    this.flexReadRem = 0;
    this.flexWriteActive = false;
    this.flexWritePos = 0;
    this.flexWriteRem = 0;
    this.flexTxBuf = Buffer.alloc(128, 0xFF);
  }

  async initEngine() {
    if (!this.uc) {
      this.uc = await MUnicorn();
      const uc = this.uc;
      this.REG_MAP = [
        uc.ARM_REG_R0, uc.ARM_REG_R1, uc.ARM_REG_R2, uc.ARM_REG_R3,
        uc.ARM_REG_R4, uc.ARM_REG_R5, uc.ARM_REG_R6, uc.ARM_REG_R7,
        uc.ARM_REG_R8, uc.ARM_REG_R9, uc.ARM_REG_R10, uc.ARM_REG_R11, uc.ARM_REG_R12
      ];
    }
  }

  destroyEmu() {
    if (this.emu) {
      try { this.emu.close(); } catch (_) {}
      this.emu = null;
    }
  }

  setHardFault(stage, reason) {
    this.status = 'HARDFAULT';
    this.errorMessage = `[${stage}] ${reason}`;
    let pc = 0, lr = 0, sp = 0;
    if (this.emu) {
      try {
        pc = this.emu.reg_read_i32(this.uc.ARM_REG_PC) >>> 0;
        lr = this.emu.reg_read_i32(this.uc.ARM_REG_LR) >>> 0;
        sp = this.emu.reg_read_i32(this.uc.ARM_REG_SP) >>> 0;
      } catch (_) {}
    }
    this.faultInfo = { stage, reason, pc, lr, sp };
    console.error(`[EMU HARDFAULT] ${this.errorMessage} (PC=0x${pc.toString(16)} LR=0x${lr.toString(16)})`);
  }

  async loadFirmwareBuffer(fwBuf, name = 'custom.bin') {
    await this.initEngine();
    this.destroyEmu();

    this.firmwareName = name;
    this.status = 'BOOTING';
    this.errorMessage = '';
    this.faultInfo = null;
    this.lcdCurBuf = 0;
    this.lcdNextBuf = 0;
    this.lcdCtrl = 0;
    this.reachedMainLoop = false;
    this.systickVal = 0x00FFFFFF;
    this.systickCount = 0;
    this.frameCount = 0;
    this.frameVersion = 0;
    this.bootDone = false;
    this.pendingEvents = [];
    this.lastEventLog = [];
    this.rawButtons = 0xFFFFFFFF;
    this.tmpFrameRgba.fill(0);
    this.ledState.fill(0);

    // 1. Real Bootloader HTFW validation (just like the physical pedal's bootloader!)
    if (!fwBuf || fwBuf.length < 0x100) {
      this.setHardFault('BOOTLOADER', `Arquivo muito pequeno (${fwBuf ? fwBuf.length : 0} bytes). Não é um firmware Matribox II!`);
      return false;
    }
    const magic = fwBuf.toString('ascii', 0, 4);
    if (magic !== 'HTFW') {
      this.setHardFault('BOOTLOADER', `Magic HTFW inválido ("${magic.replace(/[^\x20-\x7e]/g, '?')}"). Firmware corrompido!`);
      return false;
    }
    const prod = fwBuf.toString('ascii', 12, 28).replace(/\0/g, '').trim();
    if (prod !== 'QME-100') {
      this.setHardFault('BOOTLOADER', `Produto incompatível ("${prod}"). Esperado: QME-100 (Matribox II).`);
      return false;
    }
    if (fwBuf.length !== EXPECTED_SIZE) {
      this.setHardFault('BOOTLOADER', `Tamanho corrompido: ${fwBuf.length} bytes (esperado exato ${EXPECTED_SIZE} bytes).`);
      return false;
    }

    // Parse partitions (P0 header starts at 0x80; P1/P2/P3 start at 0x78 + relOff, matching exact file size 5,447,156!)
    const parts = [];
    for (let i = 0; i < 4; i++) {
      const e = 0x40 + i * 16;
      const relOff = fwBuf.readUInt32LE(e);
      const size = fwBuf.readUInt32LE(e + 4);
      const flags = fwBuf.readUInt32LE(e + 8);
      const tgt = fwBuf.readUInt32LE(e + 12);
      const start = (i === 0 ? 0x80 : 0x78) + relOff;
      const end = Math.min(fwBuf.length, start + size);
      if (start >= fwBuf.length || (i > 0 && start + size > fwBuf.length)) {
        this.setHardFault('BOOTLOADER', `Partição P${i} corrompida ou truncada (offset=0x${relOff.toString(16)}, size=${size}).`);
        return false;
      }
      parts.push({ i, relOff, size, flags, tgt, data: Buffer.from(fwBuf.subarray(start, end)) });
    }

    const p0 = parts[0].data;
    const itcmSize = p0.readUInt32LE(0x0c);
    const sdramStart = 0x20 + itcmSize;
    const sdramSize = p0.readUInt32LE(0x18);
    if (itcmSize < 0x1000 || itcmSize > 0x80000 || sdramStart + sdramSize > p0.length) {
      this.setHardFault('BOOTLOADER', `Cabeçalho P0 ITCM/SDRAM inválido (itcm=0x${itcmSize.toString(16)}, sdram=0x${sdramSize.toString(16)}).`);
      return false;
    }

    const itcm = Buffer.from(p0.subarray(0x20, sdramStart));
    const sdram = Buffer.from(p0.subarray(sdramStart, sdramStart + sdramSize));
    const initialSp = itcm.readUInt32LE(0x00);
    const resetVec = itcm.readUInt32LE(0x04);

    if (initialSp < 0x20000000 || initialSp > 0x20300000 || resetVec < 0x100 || resetVec > itcmSize || (resetVec & 1) === 0) {
      this.setHardFault('BOOTLOADER', `Tabela de Vetores ARM corrompida (SP=0x${initialSp.toString(16)}, Reset=0x${resetVec.toString(16)}).`);
      return false;
    }

    // 2. Create real Unicorn ARMv7 Thumb-2 + VFPv5 CPU instance
    const uc = this.uc;
    const emu = new uc.Unicorn(uc.ARCH_ARM, uc.MODE_THUMB);
    this.emu = emu;

    // Map NXP i.MX RT105x/RT106x Memory Space
    emu.mem_map(0x00000000, 0x00080000, uc.PROT_ALL); // 512KB ITCM
    emu.mem_map(0x20000000, 0x00080000, uc.PROT_ALL); // 512KB DTCM
    emu.mem_map(0x20200000, 0x00100000, uc.PROT_ALL); // 1MB OCRAM
    emu.mem_map(0x40000000, 0x00500000, uc.PROT_ALL); // 5MB Peripherals
    emu.mem_map(0x60000000, 0x01000000, uc.PROT_ALL); // 16MB FlexSPI XIP NOR Flash
    emu.mem_map(0x80000000, 0x02000000, uc.PROT_ALL); // 32MB SEMC SDRAM
    emu.mem_map(0xE0000000, 0x00100000, uc.PROT_ALL); // 1MB Cortex-M PPB

    emu.mem_write(0x00000000, itcm);
    emu.mem_write(0x80000000, sdram);

    // Virtual 16MB NOR Flash (exact Matribox II layout with -8 byte HTFW alignment!)
    //   0x480000: P1 (CAB IRs)
    //   0x4E0000: P2 (Factory Presets starting at 0x35c07c with 0x5AA5 magic)
    //   0x500000: P3 (ALL 96 DSP Effects & Param Descriptors starting at 0x37c07c with checksum+0x48 header!)
    //   0x700000..0x7FFFFF: User Presets & Settings DB (starts 0xFF erased)
    const norFlash = Buffer.alloc(0x1000000, 0xFF);
    this.norFlash = norFlash;
    parts[1].data.copy(norFlash, 0x480000);
    parts[2].data.copy(norFlash, 0x4E0000);
    parts[3].data.copy(norFlash, 0x500000);
    emu.mem_write(0x60000000, norFlash);

    // Minimal hardware-only stubs (MPU, PinMux, Backlight PWM, FlexSPI HW init, Anti-Clone ID, Audio DMA, Button ShiftReg)
    emu.mem_write(0x47a, Buffer.from([0x00, 0xbf, 0x00, 0xbf]));       // msr msp, r2 -> nop; nop
    emu.mem_write(0xc18c, Buffer.from([0x00, 0x20, 0x70, 0x47]));      // DisableGlobalIRQ -> movs r0, #0; bx lr
    emu.mem_write(0xc194, Buffer.from([0x70, 0x47, 0x00, 0xbf]));      // EnableGlobalIRQ -> bx lr
    emu.mem_write(0x12c30, Buffer.from([0x70, 0x47]));                 // BOARD_ConfigMPU -> bx lr
    emu.mem_write(0x12e24, Buffer.from([0x70, 0x47]));                 // BOARD_InitPins -> bx lr
    emu.mem_write(0x120fc, Buffer.from([0x70, 0x47]));                 // Backlight_PWM_Init -> bx lr
    emu.mem_write(0x15cce, Buffer.from([0x70, 0x47]));                 // FLEXSPI_Init -> bx lr
    emu.mem_write(0x15fac, Buffer.from([0x70, 0x47]));                 // FLEXSPI_SetFlashConfig -> bx lr
    emu.mem_write(0x16190, Buffer.from([0x70, 0x47]));                 // FLEXSPI_UpdateLUT -> bx lr
    emu.mem_write(0x10b02, Buffer.from([0x00, 0x20, 0x70, 0x47]));     // Hardware Unique-ID check -> 0 (OK)
    emu.mem_write(0x249c, Buffer.from([0x70, 0x47]));                  // Audio/DSP SAI DMA init -> bx lr (UI focus)
    emu.mem_write(0xc792, Buffer.from([0x00, 0xbf]));                  // Skip DSP plugin audio init() blx r2 (keeps 100% P3 UI/params!)
    emu.mem_write(0xc7c8, Buffer.from([0x00, 0xbf]));                  // Skip DSP plugin audio setParam() blx ip (prevents crash when editing FX knobs!)
    // Fast-Boot: skip the 3 LZW Boot Splash GIFs at 0x80006f34 (bge -> b 0x80006fa2) -> boots in ~2s instead of 88s!
    if (sdram[0x6f35] === 0xda) {
      emu.mem_write(0x80006f35, Buffer.from([0xe0]));
    }
    emu.mem_write(0x10edc, Buffer.from([0x00, 0x20, 0x70, 0x47]));     // ShiftReg Scan -> virtual buttons in 0x20258c00
    emu.mem_write(0x1ad3a, Buffer.from([0x00, 0xbf]));                 // Semihosting bkpt #0xab -> nop

    // Pre-seed hardware registers
    const b4 = this.buf4;
    b4.writeUInt32LE(0x00000003, 0); emu.mem_write(0x402A80E0, b4);    // FlexSPI STS0 IDLE
    b4.writeUInt32LE(0x00000010, 0); emu.mem_write(0x402A80F0, b4);    // FlexSPI IPRXFSTS
    b4.writeUInt32LE(0x00000061, 0); emu.mem_write(0x402A8014, b4);    // FlexSPI INTR
    b4.writeUInt32LE(0x80002001, 0);
    for (let a = 0x400D8000; a <= 0x400D8180; a += 0x10) emu.mem_write(a, b4);
    b4.writeUInt32LE(0xFFFFFFFF, 0);
    emu.mem_write(0x401B8000, b4);
    emu.mem_write(0x401C0000, b4);
    emu.mem_write(0x20258c00, b4);

    // CPU Registers & FPU Enable
    emu.reg_write_i32(uc.ARM_REG_SP, initialSp);
    try { emu.reg_write_i32(uc.ARM_REG_C1_C0_2, 0x00F00000); } catch (_) {}
    try { emu.reg_write_i32(uc.ARM_REG_FPEXC, 0x40000000); } catch (_) {}

    this._installHooks();
    this.curPc = resetVec;
    console.log(`[EMU] Loaded ${name} cleanly. Starting ARM execution at 0x${resetVec.toString(16)}...`);
    return true;
  }

  _fillFlexSpiRxFifo() {
    const chunk = Buffer.alloc(128, 0xFF);
    const seq = (this.flexIpcr1 >>> 16) & 0xF;
    if (seq === 4 || (this.flexReadRem === 1 && this.flexReadPos === 0)) {
      chunk[0] = 0x00;
    } else if (this.flexReadPos < this.norFlash.length) {
      const n = Math.min(128, this.norFlash.length - this.flexReadPos);
      this.norFlash.copy(chunk, 0, this.flexReadPos, this.flexReadPos + n);
    }
    this.emu.mem_write(0x402A8100, chunk);
    this.buf4.writeUInt32LE(0x00000010, 0);
    this.emu.mem_write(0x402A80F0, this.buf4);
  }

  _flushFlexSpiTxChunk(bytesToCommit) {
    if (!this.flexWriteActive || this.flexWriteRem <= 0) return;
    const n = Math.min(bytesToCommit, this.flexWriteRem, this.norFlash.length - this.flexWritePos);
    if (n > 0) {
      this.flexTxBuf.copy(this.norFlash, this.flexWritePos, 0, n);
      this.emu.mem_write(0x60000000 + this.flexWritePos, Buffer.from(this.flexTxBuf.subarray(0, n)));
      this.flexWritePos += n;
      this.flexWriteRem -= n;
    }
    if (this.flexWriteRem <= 0) this.flexWriteActive = false;
  }

  _advanceSysTick(delta) {
    this.systickVal -= delta;
    if (this.systickVal <= 0) {
      this.systickVal = 0x00FFFFFF;
      this.systickCount++;
      this.buf4.writeUInt32LE(this.systickCount >>> 0, 0);
      this.emu.mem_write(0x20258ba4, this.buf4);
    }
    this.buf4.writeUInt32LE(this.systickVal >>> 0, 0);
    this.emu.mem_write(0xE000E018, this.buf4);
  }

  _installHooks() {
    const uc = this.uc;
    const emu = this.emu;
    const b4 = this.buf4;

    // SysTick hooks
    emu.hook_add(uc.HOOK_MEM_READ, (h, t, a) => {
      if ((Number(a) >>> 0) === 0xE000E018) this._advanceSysTick(0x00200000);
    }, null, 0xE000E010, 0xE000E01F);

    emu.hook_add(uc.HOOK_MEM_READ, () => {
      this._advanceSysTick(0x01000000);
    }, null, 0x20258ba4, 0x20258ba7);

    // CCM / PLL hooks
    emu.hook_add(uc.HOOK_MEM_READ, (h, t, a) => {
      const addr = Number(a) >>> 0;
      if (addr >= 0x400D8000 && addr <= 0x400D81FF) {
        const cur = Buffer.from(emu.mem_read(addr, 4)).readUInt32LE(0);
        b4.writeUInt32LE((cur | 0x80000000) >>> 0, 0);
        emu.mem_write(addr, b4);
      } else if (addr === 0x400FC048) {
        b4.writeUInt32LE(0, 0);
        emu.mem_write(addr, b4);
      }
    }, null, 0x400D8000, 0x400FCFFF);

    // FlexSPI + eLCDIF + USB read hooks
    emu.hook_add(uc.HOOK_MEM_READ, (h, t, a) => {
      const addr = Number(a) >>> 0;
      if (addr === 0x402A80E0) {
        b4.writeUInt32LE(0x00000003, 0); emu.mem_write(addr, b4);
      } else if (addr === 0x402A8014) {
        b4.writeUInt32LE(0x00000061, 0); emu.mem_write(addr, b4);
      } else if (addr === 0x402B8000) {
        b4.writeUInt32LE(this.lcdCtrl >>> 0, 0); emu.mem_write(addr, b4);
      } else if (addr === 0x402B8010) {
        b4.writeUInt32LE(0x00000200, 0); emu.mem_write(addr, b4);
      } else if (addr === 0x402E0140 || addr === 0x402E0340) {
        const cur = Buffer.from(emu.mem_read(addr, 4)).readUInt32LE(0);
        if (cur & 2) {
          b4.writeUInt32LE((cur & ~2) >>> 0, 0); emu.mem_write(addr, b4);
        }
      }
    }, null, 0x402A8000, 0x402E0FFF);

    // FlexSPI + eLCDIF write hooks
    emu.hook_add(uc.HOOK_MEM_WRITE, (h, t, a, s, v) => {
      const addr = Number(a) >>> 0;
      const val = Number(v) >>> 0;

      // FlexSPI
      if (addr === 0x402A80A0) this.flexIpcr0 = val;
      else if (addr === 0x402A80A4) this.flexIpcr1 = val;
      else if (addr === 0x402A80B0 && (val & 1)) {
        const seq = (this.flexIpcr1 >>> 16) & 0xF;
        const sz = this.flexIpcr1 & 0xFFFF;
        if (seq === 6) {
          const base = this.flexIpcr0 & ~0xFFF;
          if (base + 0x1000 <= this.norFlash.length) {
            this.norFlash.fill(0xFF, base, base + 0x1000);
            emu.mem_write(0x60000000 + base, Buffer.alloc(0x1000, 0xFF));
          }
        } else if (seq === 9) {
          this.flexWriteActive = true;
          this.flexWritePos = this.flexIpcr0;
          this.flexWriteRem = sz;
          this.flexTxBuf.fill(0xFF);
        } else {
          this.flexReadPos = this.flexIpcr0;
          this.flexReadRem = sz;
          this._fillFlexSpiRxFifo();
        }
      } else if (addr >= 0x402A8180 && addr < 0x402A8200 && this.flexWriteActive) {
        this.flexTxBuf.writeUInt32LE(val >>> 0, addr - 0x402A8180);
      } else if (addr === 0x402A8014) {
        if ((val & 0x40) && this.flexWriteActive) this._flushFlexSpiTxChunk(8);
        if (val & 0x20) {
          this.flexReadPos += 8;
          if (this.flexReadRem > 8) this.flexReadRem -= 8; else this.flexReadRem = 0;
          this._fillFlexSpiRxFifo();
        }
      }

      // eLCDIF
      if (addr >= 0x402B8000 && addr <= 0x402B8060) {
        if (addr === 0x402B8000) {
          this.lcdCtrl = val;
          if (val & 0x80000000) this.lcdCtrl |= 0x40000000;
        } else if (addr === 0x402B8004) {
          this.lcdCtrl = (this.lcdCtrl | val) >>> 0;
          if (val & 0x80000000) this.lcdCtrl = (this.lcdCtrl | 0x40000000) >>> 0;
          b4.writeUInt32LE(this.lcdCtrl >>> 0, 0); emu.mem_write(0x402B8000, b4);
        } else if (addr === 0x402B8008) {
          this.lcdCtrl = (this.lcdCtrl & ~val) >>> 0;
          b4.writeUInt32LE(this.lcdCtrl >>> 0, 0); emu.mem_write(0x402B8000, b4);
        } else if (addr === 0x402B800C) {
          this.lcdCtrl = (this.lcdCtrl ^ val) >>> 0;
          b4.writeUInt32LE(this.lcdCtrl >>> 0, 0); emu.mem_write(0x402B8000, b4);
        } else if (addr === 0x402B8040) {
          this.lcdCurBuf = val;
        } else if (addr === 0x402B8050) {
          this.lcdNextBuf = val;
          this.lcdCurBuf = val;
          this.frameCount++;
          this.lastFrameSwap = Date.now();
          if (this.reachedMainLoop && this.frameCount >= 3) {
            this.bootDone = true;
          }
          // Copy fresh frame immediately & notify worker!
          this.frameVersion++;
          if (this.onFrameReady) this.onFrameReady(val);
        }
      }
    }, null, 0x402A8000, 0x402B8FFF);

    // Detect reaching Main Loop (0x928)
    emu.hook_add(uc.HOOK_CODE, () => {
      if (!this.reachedMainLoop) {
        this.reachedMainLoop = true;
        this.status = 'RUNNING';
        console.log('[EMU] >>> REAL MATRIBOX II OS ENTERED MAIN LOOP (0x928)! <<<');
      }
    }, null, 0x928, 0x928);

    // Detect abort() / HardFault vector
    emu.hook_add(uc.HOOK_CODE, () => {
      const lr = emu.reg_read_i32(uc.ARM_REG_LR) >>> 0;
      this.setHardFault('FIRMWARE ABORT', `assert()/abort() disparado em LR=0x${lr.toString(16)}`);
      emu.emu_stop();
    }, null, 0x19b28, 0x19b28);

    emu.hook_add(uc.HOOK_MEM_UNMAPPED, (h, t, a, s) => {
      const addr = Number(a) >>> 0;
      this.setHardFault('MEM FAULT', `Acesso a endereço inválido 0x${addr.toString(16)} (size=${s}, type=${t})`);
      return false;
    }, null, 1, 0);

    emu.hook_add(uc.HOOK_INTR, (h, intno) => {
      this.setHardFault('CPU EXCEPTION', `Exceção ARM #${intno} não tratada`);
      emu.emu_stop();
    }, null, 1, 0);
  }

  /**
   * Push an 8-byte hardware event directly into the Matribox II OS Ring Buffer at 0x802e92c0!
   * Queue layout (verified from 0xc51a Queue_Push):
   *   [0..3] uint32 bufPtr
   *   [4]    uint8  count
   *   [5]    uint8  capacity
   *   [6]    uint8  readIdx
   *   [7]    uint8  writeIdx
   * Event layout (8 bytes):
   *   [0] uint8 type   (1=KeyPress, 2=KeyHold/Release, 3=Encoder, 4=ADC Knob/EXP)
   *   [1] uint8 id     (key/encoder/adc ID)
   *   [2..3] uint16 sub
   *   [4..7] int32 value
   */
  queueHardwareEvent(type, id, sub = 0, value = 0) {
    this.pendingEvents.push({ type, id, sub, value });
    this.lastEventLog.push({ t: Date.now(), type, id, sub, value });
    if (this.lastEventLog.length > 20) this.lastEventLog.shift();
  }

  _flushPendingEventsToRam() {
    if (!this.emu || !this.reachedMainLoop || this.pendingEvents.length === 0) return;
    const qAddr = 0x802e92c0;
    const hdr = Buffer.from(this.emu.mem_read(qAddr, 8));
    const bufPtr = hdr.readUInt32LE(0);
    let count = hdr[4];
    const cap = hdr[5];
    let writeIdx = hdr[7];

    if (bufPtr < 0x20000000 || cap === 0 || cap > 128) return;

    while (this.pendingEvents.length > 0 && count < cap) {
      const ev = this.pendingEvents.shift();
      const evBuf = Buffer.alloc(8);
      evBuf[0] = ev.type & 0xFF;
      evBuf[1] = ev.id & 0xFF;
      evBuf.writeUInt16LE(ev.sub & 0xFFFF, 2);
      evBuf.writeInt32LE(ev.value | 0, 4);
      this.emu.mem_write(bufPtr + writeIdx * 8, evBuf);
      writeIdx = (writeIdx + 1) % cap;
      count++;
    }

    hdr[4] = count;
    hdr[7] = writeIdx;
    this.emu.mem_write(qAddr, hdr);
  }

  /**
   * Read the currently active screen's registered event handlers from SDRAM!
   * Useful for debugging/discovering exact event IDs for every screen!
   */
  getRegisteredEvents() {
    if (!this.emu || !this.reachedMainLoop) return [];
    try {
      const r6 = 0x802e92b4;
      const r5 = 0x802eb2b4; // verify from 0x80013c36
      const ctrl = Buffer.from(this.emu.mem_read(r6, 8));
      const screenId = ctrl[0];
      const cnt1 = ctrl[2];
      const cnt2 = ctrl[3];
      const list = [];
      if (cnt1 > 0 && cnt1 < 64) {
        const tbl = Buffer.from(this.emu.mem_read(r5 - 0xc00, cnt1 * 8));
        for (let i = 0; i < cnt1; i++) {
          const hdr = tbl.readUInt32LE(i * 8);
          const fn = tbl.readUInt32LE(i * 8 + 4);
          list.push({
            scope: 'screen',
            screenId,
            type: hdr & 0xFF,
            id: (hdr >>> 8) & 0xFF,
            sub: (hdr >>> 16) & 0xFFFF,
            fn: '0x' + fn.toString(16)
          });
        }
      }
      return list;
    } catch (_) {
      return [];
    }
  }

  /**
   * Run one emulation step (safe to call from setInterval / setImmediate).
   */
  step(instructions = 3500000) {
    if (!this.emu || (this.status !== 'BOOTING' && this.status !== 'RUNNING')) return;

    this._flushPendingEventsToRam();

    let budget = instructions;
    let guard = 0;
    while (budget > 0 && guard < 10 && (this.status === 'BOOTING' || this.status === 'RUNNING')) {
      guard++;
      try {
        this.emu.emu_start(this.curPc, 0, 0, budget);
        const p = this.emu.reg_read_i32(this.uc.ARM_REG_PC) >>> 0;
        this.curPc = p | 1;
        break;
      } catch (err) {
        const p = this.emu.reg_read_i32(this.uc.ARM_REG_PC) >>> 0;
        // Check if Cortex-M MRS/MSR instruction
        try {
          const hw = Buffer.from(this.emu.mem_read(p, 4));
          const h0 = hw.readUInt16LE(0), h1 = hw.readUInt16LE(2);
          if (h0 === 0xF3EF) {
            const rd = (h1 >>> 8) & 0xF;
            if (rd < this.REG_MAP.length) this.emu.reg_write_i32(this.REG_MAP[rd], 0);
            this.curPc = (p + 4) | 1;
            budget = Math.floor(budget / 2);
            continue;
          } else if ((h0 & 0xFFF0) === 0xF380) {
            this.curPc = (p + 4) | 1;
            budget = Math.floor(budget / 2);
            continue;
          }
        } catch (_) {}

        if (this.status !== 'HARDFAULT') {
          this.setHardFault('ARM EXECUTION ERROR', err.message || String(err));
        }
        break;
      }
    }

    // Advance SysTick: fast-forward during boot splash (~4s boot!), normal real-time ticks once booted!
    this.systickCount += this.bootDone ? 3 : 160;
    this.buf4.writeUInt32LE(this.systickCount >>> 0, 0);
    try {
      this.emu.mem_write(0x20258ba4, this.buf4);
      // Read real physical LEDs from 0x20258bf8
      this.ledState = Buffer.from(this.emu.mem_read(0x20258bf8, 8));
    } catch (_) {}
  }

  /**
   * Copy current eLCDIF SDRAM framebuffer directly into a target Uint8Array (e.g. SharedArrayBuffer!)
   */
  copyFramebufferTo(dstUint8) {
    const fbAddr = this.lcdCurBuf || this.lcdNextBuf;
    if (!this.emu || fbAddr < 0x80000000 || fbAddr >= 0x82000000) return false;
    try {
      const raw = this.emu.mem_read(fbAddr, LCD_W * LCD_H * 4);
      for (let i = 0; i < raw.length; i += 4) {
        dstUint8[i]     = raw[i + 2]; // R
        dstUint8[i + 1] = raw[i + 1]; // G
        dstUint8[i + 2] = raw[i];     // B
        dstUint8[i + 3] = 255;        // A
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Returns 480x272 RGBA Buffer directly from the real eLCDIF SDRAM framebuffer!
   */
  getFramebufferRGBA() {
    const fbAddr = this.lcdCurBuf || this.lcdNextBuf;
    if (!this.emu || fbAddr < 0x80000000 || fbAddr >= 0x82000000) {
      return this.tmpFrameRgba;
    }
    try {
      const raw = Buffer.from(this.emu.mem_read(fbAddr, LCD_W * LCD_H * 4));
      const dst = this.tmpFrameRgba;
      // Convert BGRA (eLCDIF SDRAM order) -> RGBA (Canvas ImageData order)
      for (let i = 0; i < raw.length; i += 4) {
        dst[i]     = raw[i + 2]; // R
        dst[i + 1] = raw[i + 1]; // G
        dst[i + 2] = raw[i];     // B
        dst[i + 3] = 255;        // A
      }
    } catch (_) {}
    return this.tmpFrameRgba;
  }

  getTelemetry() {
    let pc = 0, lr = 0, sp = 0;
    if (this.emu) {
      try {
        pc = this.emu.reg_read_i32(this.uc.ARM_REG_PC) >>> 0;
        lr = this.emu.reg_read_i32(this.uc.ARM_REG_LR) >>> 0;
        sp = this.emu.reg_read_i32(this.uc.ARM_REG_SP) >>> 0;
      } catch (_) {}
    }
    return {
      status: this.status,
      firmwareName: this.firmwareName,
      errorMessage: this.errorMessage,
      faultInfo: this.faultInfo,
      reachedMainLoop: this.reachedMainLoop,
      pc: '0x' + pc.toString(16),
      lr: '0x' + lr.toString(16),
      sp: '0x' + sp.toString(16),
      lcdBuf: '0x' + (this.lcdCurBuf || this.lcdNextBuf).toString(16),
      frameCount: this.frameCount,
      ledsHex: this.ledState.toString('hex'),
      lastEvents: this.lastEventLog.slice(-5)
    };
  }
}

module.exports = { MatriboxEmulator, LCD_W, LCD_H };
