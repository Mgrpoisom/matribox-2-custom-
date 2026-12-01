"""
SONICAKE MATRIBOX II (QME-100) — ULTRA-FAST NATIVE C++ x64 ARM EMULATOR SERVER
Powered by Native Unicorn 2.1.4 x64 (QEMU TCG JIT + mmio_map zero-overhead RAM!)

Zero UC_HOOK_MEM_READ/WRITE on RAM -> ITCM, DTCM, OCRAM, Flash XIP, and SDRAM run at
full native x86-64 JIT speed (~150-300 MIPS, 30x-50x faster than WebAssembly)!
"""

import os
import sys
import json
import time
import struct
import threading
import urllib.parse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

from unicorn import (
    Uc, UcError,
    UC_ARCH_ARM, UC_MODE_THUMB, UC_PROT_ALL,
    UC_HOOK_CODE, UC_HOOK_MEM_UNMAPPED, UC_HOOK_INTR,
)
from unicorn.arm_const import (
    UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3,
    UC_ARM_REG_R4, UC_ARM_REG_R5, UC_ARM_REG_R6, UC_ARM_REG_R7,
    UC_ARM_REG_R8, UC_ARM_REG_R9, UC_ARM_REG_R10, UC_ARM_REG_R11, UC_ARM_REG_R12,
    UC_ARM_REG_SP, UC_ARM_REG_LR, UC_ARM_REG_PC,
    UC_ARM_REG_FPEXC, UC_ARM_REG_C1_C0_2,
)

PORT = 3456
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")
USER_FLASH_PATH = os.path.join(BASE_DIR, "user_flash.bin")
USER_FLASH_BASE = 0x700000
USER_FLASH_SIZE = 0x1000000 - USER_FLASH_BASE  # 9MB user presets & IRs
USER_GLOBALS_PATH = os.path.join(BASE_DIR, "user_globals.bin")
USER_GLOBALS_BASE = 0x4C0000
USER_GLOBALS_SIZE = 0x20000  # 128KB global settings & active preset/mode state
USER_SCENES_PATH = os.path.join(BASE_DIR, "user_scenes_v2.bin")
USER_SCENES_BASE = 0x380000
USER_SCENES_SIZE = 0xC6000   # 792KB (198 presets x 4KB) Scene Mode V2 inside real 8MB NOR Flash!
EXPECTED_SIZE = 5447156
LCD_W = 480
LCD_H = 272

REG_MAP = [
    UC_ARM_REG_R0, UC_ARM_REG_R1, UC_ARM_REG_R2, UC_ARM_REG_R3,
    UC_ARM_REG_R4, UC_ARM_REG_R5, UC_ARM_REG_R6, UC_ARM_REG_R7,
    UC_ARM_REG_R8, UC_ARM_REG_R9, UC_ARM_REG_R10, UC_ARM_REG_R11, UC_ARM_REG_R12,
]

DEFAULT_FW = (
    sys.argv[1]
    if len(sys.argv) > 1
    else r"F:\Downloads\QME-100_JULIANNA_PURE_CLEAN.bin"
)
if not os.path.exists(DEFAULT_FW):
    DEFAULT_FW = r"F:\a-projetos\matribox 2 custom\QME-100_FW_USB_V1.3.0.bin"


class NativeMatriboxVM:
    def __init__(self):
        self.lock = threading.Lock()
        self.wake_event = threading.Event()
        self.emu = None
        self.status = "OFF"
        self.firmware_name = ""
        self.error_message = ""
        self.fault_info = None
        self.cur_pc = 0
        self.last_pc = 0
        self.last_lr = 0
        self.last_sp = 0
        self.lcd_cur_buf = 0
        self.lcd_next_buf = 0
        self.lcd_ctrl = 0
        self.reached_main_loop = False
        self.boot_done = False
        self.skip_boot_gif = False
        self.systick_val = 0x00FFFFFF
        self.systick_count = 0
        self.frame_count = 0
        self.gif_frame_count = 0
        self.last_gif_ts = 0.0
        self.main_hook_handle = None
        self.gif_hook_handle = None
        self.gif_timer_hook_handle = None
        self.frame_version = 0
        self.nor_flash = None
        self.pending_events = []
        self.last_event_log = []
        self.frame_rgba = bytearray(LCD_W * LCD_H * 4)
        self.led_colors = [0] * 20
        self.user_flash_dirty = False
        self.user_flash_dirty_ts = 0.0
        self.last_realtime_ts = 0.0

        # Back-store dictionaries for MMIO peripherals (0x40000000 & 0xE0000000)
        self.periph_regs = {}
        self.ppb_regs = {}
        self.flex_ipcr0 = 0
        self.flex_ipcr1 = 0
        self.flex_read_pos = 0
        self.flex_read_rem = 0
        self.flex_rx_fifo = bytearray([0xFF] * 128)
        self.flex_write_active = False
        self.flex_write_pos = 0
        self.flex_write_rem = 0
        self.flex_tx_buf = bytearray([0xFF] * 128)

        self.main_hook_handle = None
        self.gif_hook_handle = None
        self.gif_timer_hook_handle = None
        self.gif_frame_count = 0
        self.last_gif_ts = 0.0
        self.pending_load = None
        self.burst_ticks = 0
        self.running = True

    def set_hardfault(self, stage, reason):
        self.status = "HARDFAULT"
        self.error_message = f"[{stage}] {reason}"
        pc = lr = sp = 0
        if self.emu is not None:
            try:
                pc = self.emu.reg_read(UC_ARM_REG_PC) & 0xFFFFFFFF
                lr = self.emu.reg_read(UC_ARM_REG_LR) & 0xFFFFFFFF
                sp = self.emu.reg_read(UC_ARM_REG_SP) & 0xFFFFFFFF
            except Exception:
                pass
        self.last_pc = pc
        self.last_lr = lr
        self.last_sp = sp
        self.fault_info = {"stage": stage, "reason": reason, "pc": pc, "lr": lr, "sp": sp}
        self.frame_version += 1
        print(f"[NATIVE HARDFAULT] {self.error_message} (PC=0x{pc:x} LR=0x{lr:x})", flush=True)

    def _fill_flexspi_rx(self):
        chunk = bytearray([0xFF] * 128)
        seq = (self.flex_ipcr1 >> 16) & 0xF
        if seq == 4 or (self.flex_read_rem == 1 and self.flex_read_pos == 0):
            chunk[0] = 0x00
        elif self.flex_read_pos < len(self.nor_flash):
            n = min(128, len(self.nor_flash) - self.flex_read_pos)
            chunk[0:n] = self.nor_flash[self.flex_read_pos : self.flex_read_pos + n]
        self.flex_rx_fifo = chunk

    def _is_user_flash_addr(self, addr):
        return (
            (USER_GLOBALS_BASE <= addr < USER_GLOBALS_BASE + USER_GLOBALS_SIZE)
            or (USER_SCENES_BASE <= addr < USER_SCENES_BASE + USER_SCENES_SIZE)
            or (addr >= USER_FLASH_BASE)
        )

    def _save_user_flash(self):
        if not self.user_flash_dirty or self.nor_flash is None:
            return
        try:
            tmp_g = USER_GLOBALS_PATH + ".tmp"
            with open(tmp_g, "wb") as f:
                f.write(self.nor_flash[USER_GLOBALS_BASE : USER_GLOBALS_BASE + USER_GLOBALS_SIZE])
            os.replace(tmp_g, USER_GLOBALS_PATH)

            tmp_p = USER_FLASH_PATH + ".tmp"
            with open(tmp_p, "wb") as f:
                f.write(self.nor_flash[USER_FLASH_BASE : USER_FLASH_BASE + USER_FLASH_SIZE])
            os.replace(tmp_p, USER_FLASH_PATH)
            tmp_s = USER_SCENES_PATH + ".tmp"
            with open(tmp_s, "wb") as f:
                f.write(self.nor_flash[USER_SCENES_BASE : USER_SCENES_BASE + USER_SCENES_SIZE])
            os.replace(tmp_s, USER_SCENES_PATH)
            self.user_flash_dirty = False
            print("[USER FLASH] Presets e configuracoes globais salvos!", flush=True)
        except Exception as e:
            print(f"[USER FLASH] Erro ao salvar: {e}", flush=True)

    def _flush_flexspi_tx(self, count_bytes):
        if not self.flex_write_active or self.flex_write_rem <= 0:
            return
        n = min(count_bytes, self.flex_write_rem, len(self.nor_flash) - self.flex_write_pos)
        if n > 0:
            data = bytes(self.flex_tx_buf[0:n])
            self.nor_flash[self.flex_write_pos : self.flex_write_pos + n] = data
            self.emu.mem_write(0x60000000 + self.flex_write_pos, data)
            if self._is_user_flash_addr(self.flex_write_pos):
                self.user_flash_dirty = True
                self.user_flash_dirty_ts = time.monotonic()
            self.flex_write_pos += n
            self.flex_write_rem -= n
        if self.flex_write_rem <= 0:
            self.flex_write_active = False

    def _copy_framebuffer(self):
        fb_addr = self.lcd_cur_buf or self.lcd_next_buf
        if not self.emu or fb_addr < 0x80000000 or fb_addr >= 0x82000000:
            return
        try:
            raw = self.emu.mem_read(fb_addr, LCD_W * LCD_H * 4)
            rgba = bytearray(len(raw))
            rgba[0::4] = raw[2::4]  # R
            rgba[1::4] = raw[1::4]  # G
            rgba[2::4] = raw[0::4]  # B
            rgba[3::4] = b"\xff" * (LCD_W * LCD_H)
            with self.lock:
                self.frame_rgba = rgba
                self.frame_version += 1
        except Exception:
            pass

    def _mmio_read(self, uc, offset, size, user_data):
        addr = 0x40000000 + offset
        # CCM_ANALOG PLLs: always LOCKED (bit 31)
        if 0x400D8000 <= addr <= 0x400D81FF:
            return self.periph_regs.get(addr, 0x80002001) | 0x80000000
        # CCM_CDHIPR: not busy
        if addr == 0x400FC048:
            return 0
        # FlexSPI
        if 0x402A8000 <= addr <= 0x402A8FFF:
            if addr == 0x402A80E0:
                return 0x00000003  # STS0: SEQIDLE | ARBIDLE
            if addr == 0x402A80F0:
                return 0x00000010  # IPRXFSTS: 128 bytes ready
            if addr == 0x402A8014:
                return 0x00000061  # INTR: IPCMDDONE | IPRXWA | IPTXWE
            if 0x402A8100 <= addr < 0x402A8180:
                o = addr - 0x402A8100
                return struct.unpack_from("<I", self.flex_rx_fifo, o)[0]
            return self.periph_regs.get(addr, 0)
        # eLCDIF
        if 0x402B8000 <= addr <= 0x402B8FFF:
            if addr == 0x402B8000:
                return self.lcd_ctrl & 0xFFFFFFFF
            if addr == 0x402B8010:
                return 0x00000200  # CUR_FRAME_DONE_IRQ
            return self.periph_regs.get(addr, 0)
        # USB1/USB2 USBCMD: auto-clear RST bit 1
        if addr in (0x402E0140, 0x402E0340):
            return self.periph_regs.get(addr, 0) & ~2
        # GPIO1/GPIO3: active-low released (all 1s)
        if addr in (0x401B8000, 0x401C0000):
            return 0xFFFFFFFF
        return self.periph_regs.get(addr, 0)

    def _mmio_write(self, uc, offset, size, val, user_data):
        addr = 0x40000000 + offset
        val &= 0xFFFFFFFF
        self.periph_regs[addr] = val

        # FlexSPI
        if 0x402A8000 <= addr <= 0x402A8FFF:
            if addr == 0x402A80A0:
                self.flex_ipcr0 = val
            elif addr == 0x402A80A4:
                self.flex_ipcr1 = val
            elif addr == 0x402A80B0 and (val & 1):
                seq = (self.flex_ipcr1 >> 16) & 0xF
                sz = self.flex_ipcr1 & 0xFFFF
                if seq == 6:
                    base = self.flex_ipcr0 & ~0xFFF
                    if base + 0x1000 <= len(self.nor_flash):
                        self.nor_flash[base : base + 0x1000] = b"\xFF" * 0x1000
                        uc.mem_write(0x60000000 + base, b"\xFF" * 0x1000)
                        if self._is_user_flash_addr(base):
                            self.user_flash_dirty = True
                            self.user_flash_dirty_ts = time.monotonic()
                elif seq == 9:
                    self.flex_write_active = True
                    self.flex_write_pos = self.flex_ipcr0
                    self.flex_write_rem = sz
                    self.flex_tx_buf[:] = b"\xFF" * 128
                else:
                    self.flex_read_pos = self.flex_ipcr0
                    self.flex_read_rem = sz
                    self._fill_flexspi_rx()
            elif 0x402A8180 <= addr < 0x402A8200 and self.flex_write_active:
                struct.pack_into("<I", self.flex_tx_buf, addr - 0x402A8180, val)
            elif addr == 0x402A8014:
                if (val & 0x40) and self.flex_write_active:
                    self._flush_flexspi_tx(8)
                if val & 0x20:
                    self.flex_read_pos += 8
                    self.flex_read_rem = max(0, self.flex_read_rem - 8)
                    self._fill_flexspi_rx()
            return

        # eLCDIF
        if 0x402B8000 <= addr <= 0x402B8060:
            if addr == 0x402B8000:
                self.lcd_ctrl = val | (0x40000000 if (val & 0x80000000) else 0)
            elif addr == 0x402B8004:
                self.lcd_ctrl = (self.lcd_ctrl | val) & 0xFFFFFFFF
                if val & 0x80000000:
                    self.lcd_ctrl |= 0x40000000
            elif addr == 0x402B8008:
                self.lcd_ctrl = (self.lcd_ctrl & ~val) & 0xFFFFFFFF
            elif addr == 0x402B800C:
                self.lcd_ctrl = (self.lcd_ctrl ^ val) & 0xFFFFFFFF
            elif addr == 0x402B8040:
                self.lcd_cur_buf = val
            elif addr == 0x402B8050:
                self.lcd_next_buf = val
                self.lcd_cur_buf = val
                self.frame_count += 1
                if self.reached_main_loop:
                    try:
                        scr = uc.mem_read(0x802E92B4, 1)[0]
                        if scr >= 1:
                            self.boot_done = True
                    except Exception:
                        pass
                self._copy_framebuffer()

    def _ppb_read(self, uc, offset, size, user_data):
        addr = 0xE0000000 + offset
        if addr == 0xE000E018:
            # SysTick->VAL decrement + wrap
            self.systick_val -= 0x00200000
            if self.systick_val <= 0:
                self.systick_val = 0x00FFFFFF
                self.systick_count = (self.systick_count + 1) & 0xFFFFFFFF
                uc.mem_write(0x20258BA4, struct.pack("<I", self.systick_count))
            return self.systick_val & 0xFFFFFFFF
        return self.ppb_regs.get(addr, 0)

    def _ppb_write(self, uc, offset, size, val, user_data):
        addr = 0xE0000000 + offset
        self.ppb_regs[addr] = val & 0xFFFFFFFF

    def _load_firmware_internal(self, fw_bytes, name, skip_gif=False):
        self._save_user_flash()
        self.firmware_name = name
        self.status = "BOOTING"
        self.error_message = ""
        self.fault_info = None
        self.lcd_cur_buf = 0
        self.lcd_next_buf = 0
        self.lcd_ctrl = 0
        self.reached_main_loop = False
        self.boot_done = False
        self.skip_boot_gif = skip_gif
        self.systick_val = 0x00FFFFFF
        self.systick_count = 0
        self.last_realtime_ts = 0.0
        self.frame_count = 0
        self.gif_frame_count = 0
        self.last_gif_ts = 0.0
        self.main_hook_handle = None
        self.gif_hook_handle = None
        self.gif_timer_hook_handle = None
        self.led_colors = [0] * 20
        self.periph_regs.clear()
        self.ppb_regs.clear()
        self.pending_events.clear()
        self.last_event_log.clear()
        self.burst_ticks = 0
        with self.lock:
            self.frame_rgba = bytearray(LCD_W * LCD_H * 4)
            self.frame_version += 1

        if not fw_bytes or len(fw_bytes) < 0x100:
            self.set_hardfault("BOOTLOADER", f"Arquivo muito pequeno ({len(fw_bytes) if fw_bytes else 0} bytes).")
            return False
        if fw_bytes[0:4] != b"HTFW":
            self.set_hardfault("BOOTLOADER", "Magic HTFW inválido! Arquivo não é um firmware Matribox II.")
            return False
        prod = fw_bytes[12:28].split(b"\x00")[0].decode("ascii", errors="replace").strip()
        if prod != "QME-100":
            self.set_hardfault("BOOTLOADER", f'Produto incompatível ("{prod}"). Esperado: QME-100.')
            return False
        if len(fw_bytes) != EXPECTED_SIZE:
            self.set_hardfault("BOOTLOADER", f"Tamanho corrompido: {len(fw_bytes)} bytes (esperado {EXPECTED_SIZE}).")
            return False

        parts = []
        for i in range(4):
            e = 0x40 + i * 16
            rel_off, size, flags, tgt = struct.unpack_from("<IIII", fw_bytes, e)
            start = (0x80 if i == 0 else 0x78) + rel_off
            end = min(len(fw_bytes), start + size)
            if start >= len(fw_bytes) or (i > 0 and start + size > len(fw_bytes)):
                self.set_hardfault("BOOTLOADER", f"Partição P{i} corrompida/truncada.")
                return False
            parts.append(fw_bytes[start:end])

        p0 = parts[0]
        itcm_size = struct.unpack_from("<I", p0, 0x0C)[0]
        sdram_start = 0x20 + itcm_size
        sdram_size = struct.unpack_from("<I", p0, 0x18)[0]
        if itcm_size < 0x1000 or itcm_size > 0x80000 or sdram_start + sdram_size > len(p0):
            self.set_hardfault("BOOTLOADER", "Cabeçalho ITCM/SDRAM inválido.")
            return False

        itcm = p0[0x20:sdram_start]
        sdram = bytearray(p0[sdram_start : sdram_start + sdram_size])
        initial_sp, reset_vec = struct.unpack_from("<II", itcm, 0)
        if initial_sp < 0x20000000 or initial_sp > 0x20300000 or reset_vec < 0x100 or (reset_vec & 1) == 0:
            self.set_hardfault("BOOTLOADER", f"Tabela de vetores ARM corrompida (SP=0x{initial_sp:x}, Reset=0x{reset_vec:x}).")
            return False

        # Release previous Unicorn instance cleanly on CPU thread before creating a new one
        if self.emu is not None:
            old_emu = self.emu
            self.emu = None
            del old_emu
        self.last_pc = reset_vec
        self.last_lr = 0
        self.last_sp = initial_sp

        # Native C++ x64 ARMv7 Thumb-2 + FULL VFPv4/v5 Single & Double Precision!
        emu = Uc(UC_ARCH_ARM, UC_MODE_THUMB)
        self.emu = emu

        # ZERO-HOOK RAM REGIONS (runs at full native x86-64 JIT speed!)
        emu.mem_map(0x00000000, 0x00080000, UC_PROT_ALL)  # 512KB ITCM
        emu.mem_map(0x20000000, 0x00080000, UC_PROT_ALL)  # 512KB DTCM
        emu.mem_map(0x20200000, 0x00100000, UC_PROT_ALL)  # 1MB OCRAM
        emu.mem_map(0x60000000, 0x01000000, UC_PROT_ALL)  # 16MB FlexSPI NOR Flash XIP
        emu.mem_map(0x80000000, 0x02000000, UC_PROT_ALL)  # 32MB SEMC SDRAM

        # Hardware MMIO mapped via mmio_map (ZERO slowdowns on RAM!)
        emu.mmio_map(0x40000000, 0x00500000, self._mmio_read, None, self._mmio_write, None)
        emu.mmio_map(0xE0000000, 0x00100000, self._ppb_read, None, self._ppb_write, None)

        emu.mem_write(0x00000000, itcm)
        if skip_gif and len(sdram) > 0x6F36 and sdram[0x6F35] == 0xDA:
            sdram[0x6F35] = 0xE0
        emu.mem_write(0x80000000, bytes(sdram))

        # 16MB NOR Flash (P1/P2/P3 from new firmware + persistent user_flash.bin at 0x700000+!)
        nor = bytearray([0xFF] * 0x1000000)
        nor[0x480000 : 0x480000 + len(parts[1])] = parts[1]
        nor[0x4E0000 : 0x4E0000 + len(parts[2])] = parts[2]
        nor[0x500000 : 0x500000 + len(parts[3])] = parts[3]
        if os.path.exists(USER_GLOBALS_PATH):
            try:
                with open(USER_GLOBALS_PATH, "rb") as gf:
                    gsaved = gf.read(USER_GLOBALS_SIZE)
                nor[USER_GLOBALS_BASE : USER_GLOBALS_BASE + len(gsaved)] = gsaved
            except Exception as e:
                print(f"[USER FLASH] Aviso ao ler user_globals.bin: {e}", flush=True)
        if os.path.exists(USER_FLASH_PATH):
            try:
                with open(USER_FLASH_PATH, "rb") as uf:
                    saved = uf.read(USER_FLASH_SIZE)
                nor[USER_FLASH_BASE : USER_FLASH_BASE + len(saved)] = saved
                print(f"[USER FLASH] Carregado presets e configuracoes globais salvos!", flush=True)
            except Exception as e:
                print(f"[USER FLASH] Aviso ao ler user_flash.bin: {e}", flush=True)
        if os.path.exists(USER_SCENES_PATH):
            try:
                with open(USER_SCENES_PATH, "rb") as sf:
                    ssaved = sf.read(USER_SCENES_SIZE)
                nor[USER_SCENES_BASE : USER_SCENES_BASE + len(ssaved)] = ssaved
                print(f"[USER FLASH] Carregado Scene Mode V2 (0x380000)!", flush=True)
            except Exception as e:
                print(f"[USER FLASH] Aviso ao ler user_scenes_v2.bin: {e}", flush=True)
        self.nor_flash = nor
        emu.mem_write(0x60000000, bytes(nor))

        # Minimal hardware-only stubs (note: delay_ms 0xc202 -> instant return during boot!)
        emu.mem_write(0x47A, b"\x00\xBF\x00\xBF")        # msr msp, r2 -> nop; nop
        emu.mem_write(0xC18C, b"\x00\x20\x70\x47")       # DisableGlobalIRQ -> 0
        emu.mem_write(0xC194, b"\x70\x47\x00\xBF")       # EnableGlobalIRQ -> bx lr
        emu.mem_write(0xC202, b"\x70\x47")               # delay_ms() -> instant return!
        emu.mem_write(0x12C30, b"\x70\x47")              # BOARD_ConfigMPU -> bx lr
        emu.mem_write(0x12E24, b"\x70\x47")              # BOARD_InitPins -> bx lr
        emu.mem_write(0x120FC, b"\x70\x47")              # Backlight_PWM_Init -> bx lr
        emu.mem_write(0x15CCE, b"\x70\x47")              # FLEXSPI_Init -> bx lr
        emu.mem_write(0x15FAC, b"\x70\x47")              # FLEXSPI_SetFlashConfig -> bx lr
        emu.mem_write(0x16190, b"\x70\x47")              # FLEXSPI_UpdateLUT -> bx lr
        emu.mem_write(0x10B02, b"\x00\x20\x70\x47")      # Anti-Clone HW Unique-ID -> 0 (OK)
        emu.mem_write(0x249C, b"\x70\x47")               # Audio/DSP SAI DMA init -> bx lr
        emu.mem_write(0xC792, b"\x00\xBF")               # Skip DSP plugin audio init()
        emu.mem_write(0xC7C8, b"\x00\xBF")               # Skip DSP plugin audio setParam()
        emu.mem_write(0x10EDC, b"\x00\x20\x70\x47")      # ShiftReg button scan -> virtual
        emu.mem_write(0x1AD3A, b"\x00\xBF")              # Semihosting bkpt -> nop

        emu.mem_write(0x20258C00, struct.pack("<I", 0xFFFFFFFF))
        emu.reg_write(UC_ARM_REG_SP, initial_sp)
        try:
            emu.reg_write(UC_ARM_REG_C1_C0_2, 0x00F00000)
        except Exception:
            pass
        try:
            emu.reg_write(UC_ARM_REG_FPEXC, 0x40000000)
        except Exception:
            pass

        # Minimal hooks (ONLY 0x928 one-shot, 0x19B28 abort, unmapped, intr — ZERO RAM hooks!)
        def on_main_loop(uc, addr, size, user_data):
            if not self.reached_main_loop:
                self.reached_main_loop = True
                self.status = "RUNNING"
                print("[NATIVE C++ x64] >>> REAL MATRIBOX II OS ENTERED MAIN LOOP! <<<", flush=True)

        def on_abort(uc, addr, size, user_data):
            lr = uc.reg_read(UC_ARM_REG_LR) & 0xFFFFFFFF
            self.set_hardfault("FIRMWARE ABORT", f"assert()/abort() em LR=0x{lr:x}")
            uc.emu_stop()

        def on_unmapped(uc, access, addr, size, val, user_data):
            self.set_hardfault("MEM FAULT", f"Acesso inválido em 0x{addr:x} (size={size})")
            return False

        def on_intr(uc, intno, user_data):
            self.set_hardfault("CPU EXCEPTION", f"Exceção ARM #{intno}")
            uc.emu_stop()

        def on_set_led(uc, addr, size, user_data):
            lid = uc.reg_read(UC_ARM_REG_R0) & 0xFF
            col = uc.reg_read(UC_ARM_REG_R1) & 0x7
            if lid < 20:
                self.led_colors[lid] = col

        self.main_hook_handle = emu.hook_add(UC_HOOK_CODE, on_main_loop, begin=0x928, end=0x928)
        emu.hook_add(UC_HOOK_CODE, on_set_led, begin=0x10DB4, end=0x10DB4)
        # Tear-free VSync hook for boot GIF: fires ONLY at 0x80006F56 right after
        # GUI_GIF_DrawSub() completes all 272 scanlines of each frame!
        if len(sdram) > 0x6F9C and sdram[0x6F52:0x6F56] == b"\x11\xf0\x9b\xf8":
            def on_gif_frame_done(uc, addr, size, user_data):
                self.gif_frame_count += 1
                self.frame_count += 1
                self._copy_framebuffer()
                # Smooth 30 FPS ceiling so fast frames (Sonicake logo) match bokeh pacing
                now = time.perf_counter()
                dt = now - self.last_gif_ts
                if self.last_gif_ts > 0.0 and dt < 0.032:
                    time.sleep(0.032 - dt)
                self.last_gif_ts = time.perf_counter()

            def on_gif_timer_set(uc, addr, size, user_data):
                # Advance SysTick right after GUI_TIMER_Restart so CPU never wastes
                # millions of instructions spinning in the inter-frame idle wait loop!
                self.systick_count = (self.systick_count + 120) & 0xFFFFFFFF
                uc.mem_write(0x20258BA4, struct.pack("<I", self.systick_count))

            self.gif_hook_handle = emu.hook_add(UC_HOOK_CODE, on_gif_frame_done, begin=0x80006F56, end=0x80006F56)
            self.gif_timer_hook_handle = emu.hook_add(UC_HOOK_CODE, on_gif_timer_set, begin=0x80006F98, end=0x80006F98)
        emu.hook_add(UC_HOOK_CODE, on_abort, begin=0x19B28, end=0x19B28)
        emu.hook_add(UC_HOOK_MEM_UNMAPPED, on_unmapped)
        emu.hook_add(UC_HOOK_INTR, on_intr)

        self.cur_pc = reset_vec
        print(f"[NATIVE C++ x64] Loaded {name} -> starting ARM JIT at 0x{reset_vec:x}", flush=True)
        return True

    def _flush_events(self):
        if not self.emu or not self.reached_main_loop:
            return
        with self.lock:
            if not self.pending_events:
                return
            evs = list(self.pending_events)
            self.pending_events.clear()

        q_addr = 0x802E92C0
        hdr = bytearray(self.emu.mem_read(q_addr, 8))
        buf_ptr = struct.unpack_from("<I", hdr, 0)[0]
        count = hdr[4]
        cap = hdr[5]
        w_idx = hdr[7]
        if buf_ptr < 0x20000000 or cap == 0 or cap > 128:
            return
        for ev in evs:
            if count >= cap:
                break
            ev_bytes = struct.pack("<BBHi", ev["type"] & 0xFF, ev["id"] & 0xFF, ev["sub"] & 0xFFFF, int(ev["value"]))
            self.emu.mem_write(buf_ptr + w_idx * 8, ev_bytes)
            w_idx = (w_idx + 1) % cap
            count += 1
        hdr[4] = count
        hdr[7] = w_idx
        self.emu.mem_write(q_addr, bytes(hdr))

    def request_load(self, fw_bytes, name, skip_gif=False):
        with self.lock:
            self.pending_load = (fw_bytes, name, skip_gif)
        self.wake_event.set()

    def queue_event(self, ev_type, ev_id, sub=0, value=0):
        ev = {"t": int(time.time() * 1000), "type": ev_type, "id": ev_id, "sub": sub, "value": value}
        with self.lock:
            self.pending_events.append(ev)
            self.last_event_log.append(ev)
            if len(self.last_event_log) > 15:
                self.last_event_log.pop(0)
            self.burst_ticks = 10
        self.wake_event.set()

    def step_once(self, insns):
        if not self.emu or self.status not in ("BOOTING", "RUNNING"):
            return
        self._flush_events()
        budget = insns
        guard = 0
        while budget > 0 and guard < 12 and self.status in ("BOOTING", "RUNNING"):
            guard += 1
            try:
                self.emu.emu_start(self.cur_pc, 0, count=budget)
                self.cur_pc = (self.emu.reg_read(UC_ARM_REG_PC) & 0xFFFFFFFF) | 1
                break
            except UcError as e:
                p = self.emu.reg_read(UC_ARM_REG_PC) & 0xFFFFFFFF
                # Auto-handle Cortex-M MRS (0xF3EF) and MSR (0xF38x)
                try:
                    hw = self.emu.mem_read(p, 4)
                    h0, h1 = struct.unpack("<HH", hw)
                    if h0 == 0xF3EF:
                        rd = (h1 >> 8) & 0xF
                        if rd < len(REG_MAP):
                            self.emu.reg_write(REG_MAP[rd], 0)
                        self.cur_pc = (p + 4) | 1
                        budget //= 2
                        continue
                    elif (h0 & 0xFFF0) == 0xF380:
                        self.cur_pc = (p + 4) | 1
                        budget //= 2
                        continue
                except Exception:
                    pass
                if self.status != "HARDFAULT":
                    self.set_hardfault("ARM EXECUTION ERROR", str(e))
                return

        # Delete one-shot hooks once no longer needed for maximum JIT speed!
        if self.reached_main_loop and self.main_hook_handle is not None:
            try:
                self.emu.hook_del(self.main_hook_handle)
            except Exception:
                pass
            self.main_hook_handle = None
        if self.boot_done and self.gif_hook_handle is not None:
            try:
                self.emu.hook_del(self.gif_hook_handle)
            except Exception:
                pass
            self.gif_hook_handle = None
        if self.boot_done and self.gif_timer_hook_handle is not None:
            try:
                self.emu.hook_del(self.gif_timer_hook_handle)
            except Exception:
                pass
            self.gif_timer_hook_handle = None

        if self.boot_done:
            now_rt = time.monotonic()
            if self.last_realtime_ts == 0.0:
                tick_step = 20
            else:
                tick_step = max(1, min(60, int((now_rt - self.last_realtime_ts) * 1000)))
            self.last_realtime_ts = now_rt
        else:
            tick_step = 120 if self.skip_boot_gif else 35
        self.systick_count = (self.systick_count + tick_step) & 0xFFFFFFFF
        try:
            self.emu.mem_write(0x20258BA4, struct.pack("<I", self.systick_count))
            # Hardware 10ms timer ISR -> exact Led_Blink_Tick(dt_ms) (ITCM 0x010E26) on 0x20261770!
            if self.boot_done and tick_step > 0:
                tbl = bytearray(self.emu.mem_read(0x20261770, 20 * 8))
                dirty_tbl = False
                for i in range(20):
                    off = i * 8
                    cnt = struct.unpack_from("<H", tbl, off + 2)[0]
                    if cnt == 0:
                        continue
                    bpm = struct.unpack_from("<H", tbl, off + 4)[0]
                    if bpm == 0:
                        continue
                    half_ms = max(20, 30000 // bpm)  # Exact firmware constant 0x7530 / BPM!
                    elapsed = struct.unpack_from("<H", tbl, off + 6)[0] + tick_step
                    if elapsed >= half_ms:
                        elapsed %= half_ms
                        if tbl[off + 1] == 0:
                            self.led_colors[i] = 0
                            tbl[off + 1] = 1
                        else:
                            self.led_colors[i] = tbl[off] & 7
                            tbl[off + 1] = 0
                        if cnt != 0xFFFF:
                            cnt -= 1
                            struct.pack_into("<H", tbl, off + 2, cnt)
                    struct.pack_into("<H", tbl, off + 6, elapsed & 0xFFFF)
                    dirty_tbl = True
                if dirty_tbl:
                    self.emu.mem_write(0x20261770, bytes(tbl))
            self.last_pc = self.emu.reg_read(UC_ARM_REG_PC) & 0xFFFFFFFF
            self.last_lr = self.emu.reg_read(UC_ARM_REG_LR) & 0xFFFFFFFF
            self.last_sp = self.emu.reg_read(UC_ARM_REG_SP) & 0xFFFFFFFF
        except Exception:
            pass
        if self.user_flash_dirty and (time.monotonic() - self.user_flash_dirty_ts) >= 0.4:
            self._save_user_flash()

    def run_cpu_thread(self):
        while self.running:
            load_job = None
            with self.lock:
                if self.pending_load is not None:
                    load_job = self.pending_load
                    self.pending_load = None
            if load_job is not None:
                self._load_firmware_internal(*load_job)

            if self.status in ("BOOTING", "RUNNING"):
                if not self.boot_done:
                    # Tear-free: framebuffer is ONLY copied on complete GIF frames (0x80006F56)
                    # or real eLCDIF NEXT_BUF swaps (0x402B8050) — NEVER mid-scanline!
                    self.step_once(4000000)
                elif self.burst_ticks > 0 or self.pending_events:
                    prev_f = self.frame_count
                    self.step_once(1500000)
                    with self.lock:
                        if self.burst_ticks > 0:
                            self.burst_ticks -= 1
                        if self.frame_count > prev_f:
                            self.burst_ticks = min(self.burst_ticks, 1)
                else:
                    self.step_once(300000)
                    self.wake_event.wait(0.020)
                    self.wake_event.clear()
            else:
                self.wake_event.wait(0.05)
                self.wake_event.clear()

    def get_telemetry(self):
        # Thread-safe: NEVER call Unicorn C++ APIs from HTTP threads!
        with self.lock:
            pc = self.last_pc
            lr = self.last_lr
            sp = self.last_sp
            status = self.status
            fw_name = self.firmware_name
            err_msg = self.error_message
            fault = self.fault_info
            reached = self.reached_main_loop
            boot_done = self.boot_done
            lcd_buf = self.lcd_cur_buf or self.lcd_next_buf
            fc = self.frame_count
            fv = self.frame_version
            leds = bytes(self.led_colors).hex()
            evs = list(self.last_event_log[-5:])
        return {
            "engine": "Native C++ x64 Unicorn 2.1.4 (mmio_map JIT)",
            "status": status,
            "firmwareName": fw_name,
            "errorMessage": err_msg,
            "faultInfo": fault,
            "reachedMainLoop": reached,
            "bootDone": boot_done,
            "pc": f"0x{pc:x}",
            "lr": f"0x{lr:x}",
            "sp": f"0x{sp:x}",
            "lcdBuf": f"0x{lcd_buf:x}",
            "frameCount": fc,
            "frameVersion": fv,
            "ledsHex": leds,
            "lastEvents": evs,
        }


def discover_firmwares():
    results = []
    dirs = [
        ("Downloads", r"F:\Downloads"),
        ("Repo Mod", r"F:\a-projetos\matribox 2 custom\firmware\modified"),
        ("Repo Stock", r"F:\a-projetos\matribox 2 custom"),
    ]
    seen = set()
    for label, d in dirs:
        if not os.path.isdir(d):
            continue
        try:
            for f in os.listdir(d):
                if not f.lower().endswith(".bin") or f.startswith("temp_"):
                    continue
                full = os.path.join(d, f)
                if full in seen or not os.path.isfile(full):
                    continue
                seen.add(full)
                mtime = os.path.getmtime(full)
                date_str = time.strftime("%d/%m/%Y %H:%M", time.localtime(mtime))
                results.append({
                    "label": f"[{label}] {date_str} — {f}",
                    "name": f,
                    "path": full,
                    "size": os.path.getsize(full),
                    "mtime": mtime,
                    "dateStr": date_str,
                })
        except Exception:
            pass
    # Mais recentes primeiro!
    results.sort(key=lambda item: item["mtime"], reverse=True)
    return results


vm = NativeMatriboxVM()


class ReuseThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    def _send_json(self, obj, code=200):
        data = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        p = parsed.path

        if p in ("/", "/index.html"):
            with open(os.path.join(PUBLIC_DIR, "index.html"), "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if p == "/matribox_hd.jpg":
            with open(os.path.join(PUBLIC_DIR, "matribox_hd.jpg"), "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        if p == "/api/firmwares":
            self._send_json({"current": vm.firmware_name, "list": discover_firmwares()})
            return

        if p == "/api/telemetry":
            self._send_json(vm.get_telemetry())
            return

        if p == "/api/frame":
            qs = urllib.parse.parse_qs(parsed.query)
            client_v = int(qs.get("v", ["-1"])[0])
            with vm.lock:
                cur_v = vm.frame_version
                frame_bytes = None if client_v == cur_v else bytes(vm.frame_rgba)
            tel = vm.get_telemetry()

            if frame_bytes is None:
                self.send_response(204)
                self.send_header("Cache-Control", "no-store")
                self.send_header("X-Emu-Ver", str(cur_v))
                self.send_header("X-Emu-Status", tel["status"])
                self.send_header("X-Emu-Frames", str(tel["frameCount"]))
                self.send_header("X-Emu-PC", tel["pc"])
                self.send_header("X-Emu-LcdBuf", tel["lcdBuf"])
                self.send_header("X-Emu-Leds", tel["ledsHex"])
                self.send_header("X-Emu-Fw", urllib.parse.quote(tel["firmwareName"]))
                self.send_header("X-Emu-Error", urllib.parse.quote(tel["errorMessage"]))
                self.end_headers()
                return

            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(frame_bytes)))
            self.send_header("X-Emu-Ver", str(cur_v))
            self.send_header("X-Emu-Status", tel["status"])
            self.send_header("X-Emu-Frames", str(tel["frameCount"]))
            self.send_header("X-Emu-PC", tel["pc"])
            self.send_header("X-Emu-LcdBuf", tel["lcdBuf"])
            self.send_header("X-Emu-Leds", tel["ledsHex"])
            self.send_header("X-Emu-Fw", urllib.parse.quote(tel["firmwareName"]))
            self.send_header("X-Emu-Error", urllib.parse.quote(tel["errorMessage"]))
            self.end_headers()
            self.wfile.write(frame_bytes)
            return

        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        p = parsed.path
        clen = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(clen) if clen > 0 else b""

        if p == "/api/event":
            ev = json.loads(body.decode("utf-8"))
            vm.queue_event(int(ev.get("type", 0)), int(ev.get("id", 0)), int(ev.get("sub", 0)), int(ev.get("value", 0)))
            self._send_json({"ok": True})
            return

        if p == "/api/load-path":
            data = json.loads(body.decode("utf-8"))
            fpath = data.get("path", "")
            if not fpath or not os.path.exists(fpath):
                self._send_json({"ok": False, "error": "Arquivo não encontrado"}, 404)
                return
            with open(fpath, "rb") as f:
                fw_bytes = f.read()
            vm.request_load(fw_bytes, os.path.basename(fpath), skip_gif=bool(data.get("skipGif", False)))
            self._send_json({"ok": True, "name": os.path.basename(fpath)})
            return

        if p == "/api/upload":
            name = urllib.parse.unquote(self.headers.get("X-Filename", "uploaded_custom.bin"))
            vm.request_load(body, name, skip_gif=False)
            self._send_json({"ok": True, "name": name})
            return

        if p == "/api/corrupt-test":
            with open(DEFAULT_FW, "rb") as f:
                buf = bytearray(f.read())
            buf[0xA0 + 0x910 : 0xA0 + 0x930] = b"\xDE" * 0x20
            vm.request_load(bytes(buf), "[TESTE CORROMPIDO] BAD_FIRMWARE.bin", skip_gif=True)
            self._send_json({"ok": True})
            return

        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()


if __name__ == "__main__":
    if os.path.exists(DEFAULT_FW):
        with open(DEFAULT_FW, "rb") as f:
            vm.request_load(f.read(), os.path.basename(DEFAULT_FW), skip_gif=False)

    t = threading.Thread(target=vm.run_cpu_thread, daemon=True)
    t.start()

    srv = ReuseThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print("=========================================================================", flush=True)
    print("  SONICAKE MATRIBOX II — NATIVE C++ x64 ARM ENGINE (mmio_map FULL JIT)  ", flush=True)
    print(f"  URL: http://127.0.0.1:{PORT}                                          ", flush=True)
    print("=========================================================================", flush=True)
    srv.serve_forever()
