"""
SONICAKE MATRIBOX II (QME-100) — DARK STUDIO PRO + QUAD CORTEX 6-SCENE MODE V1
Base (read-only): F:\\Downloads\\QME-100_DARK_STUDIO_UI_V2.bin
  - Built on top of Dark Studio Pro UI V2 (golden Julianna DSP + WhiteLED + Cyan Boot + Quad Cortex theme)
  - ZERO file size changes (5,447,156 bytes exact), ZERO audio DSP edits!
  - Code cave: 0x802E2800..0x802E34FF (3,328 bytes of unused Italian strings; MPU RASR=0x0310003B -> RWX!)
  - Persistent 6-Scene Storage: inside the 67 free tail bytes of EVERY 1024-byte preset (0x3BD..0x3FF)!

Features:
  1. GLOBAL -> Footswitch -> Current FS Mode: Preset Mode | Stomp Mode | Scene Mode
  2. Chain Screen Knob 3 (empty slot next to Preset VOL & BPM): Scene A..F selector
     - Auto-snapshots current blocks + Preset VOL as you switch scenes while editing
     - Pressing SAVE -> PARA saves all 6 scenes permanently inside the preset's Flash!
  3. Main Screen in Scene Mode:
     - Displays "Scene Mode" + compact preset title + 6 Quad Cortex Scene Squares [A][B][C] / [D][E][F]
     - Crisp White Pulsing BPM Dot right next to BPM (pulses at exact 30000/BPM ms in ALL modes!)
  4. 3 Footswitches in Scene Mode (Click + Hold = all 6 Scenes, zero audio dropout!):
     - FS A (◄): Click = Scene A | Hold = Scene D
     - FS B (►): Click = Scene B | Hold = Scene E
     - FS C (CTRL): Click = Scene C | Hold = Scene F
     - Combo B+C: Tap Tempo (updates real BPM!) | Combo A+B: Tuner (or Global assign)
     - 3 RGB Footswitch LEDs: Active Cyan (A/B/C), Active White (D/E/F)!
"""

import os
import re
import shutil
import struct
from capstone import Cs, CS_ARCH_ARM, CS_MODE_THUMB
from keystone import Ks, KS_ARCH_ARM, KS_MODE_THUMB, KS_MODE_V8

BASE_FW = r"F:\Downloads\QME-100_DARK_STUDIO_UI_V2.bin"
OUT_MOD = r"F:\a-projetos\matribox 2 custom\firmware\modified\QME-100_DARK_STUDIO_SCENE_V2.bin"
OUT_DL = r"F:\Downloads\QME-100_DARK_STUDIO_SCENE_V2.bin"
EXPECTED_SIZE = 5447156

CAVE_ADDR = 0x802E3A00
CAVE_MAX = 0xD00  # 3,328 bytes (0x802E3A00..0x802E46FF: 100% CJK strings -> ZERO English or Portuguese hits!)
CAVE2_ADDR = 0x802E2494
CAVE2_MAX = 0x874 # 2,164 bytes (0x802E2494..0x802E2D07: 100% German/Italian -> ZERO English or Portuguese hits!)
CAVE3_ADDR = 0x802E0FC4
CAVE3_MAX = 0x7FC # 2,044 bytes (0x802E0FC4..0x802E17BF: 100% Simplified Chinese -> ZERO EN/PT/kbd hits!)

ks = Ks(KS_ARCH_ARM, KS_MODE_THUMB | KS_MODE_V8)
cs = Cs(CS_ARCH_ARM, CS_MODE_THUMB)


def encode_t2_branch(pc, target, is_bl=True):
    diff = target - (pc + 4)
    assert -(1 << 24) <= diff < (1 << 24) and (diff & 1) == 0, f"Out of range: {pc:#x} -> {target:#x}"
    s = (diff >> 24) & 1
    i1 = (diff >> 23) & 1
    i2 = (diff >> 22) & 1
    j1 = ((~i1) ^ s) & 1
    j2 = ((~i2) ^ s) & 1
    imm10 = (diff >> 12) & 0x3FF
    imm11 = (diff >> 1) & 0x7FF
    hw1 = 0xF000 | (s << 10) | imm10
    hw2 = (0xD000 if is_bl else 0x9000) | (j1 << 13) | (j2 << 11) | imm11
    return struct.pack("<HH", hw1, hw2)


def asm(src, addr):
    """Assemble Thumb-2 with exact movw/movt expansion and bit-exact external BL/B.W patching."""
    def repl_ldr(m):
        reg = m.group(1)
        val = int(m.group(2), 16)
        lo = val & 0xFFFF
        hi = (val >> 16) & 0xFFFF
        if hi == 0:
            return f"movw {reg}, #{lo:#x}"
        return f"movw {reg}, #{lo:#x}\n    movt {reg}, #{hi:#x}"
    src = re.sub(r"ldr\s+(r\d+|sb|sl|fp|ip),\s*=(0x[0-9a-fA-F]+)", repl_ldr, src)

    relocs = []
    def repl_br(m):
        op, addr_s = m.group(1), m.group(2)
        val = int(addr_s, 16)
        is_bl = (op == "bl")
        relocs.append((is_bl, val))
        # Emit unique 4-byte sentinel instructions (bl .+4 = 00f000f8, b.w .+4 = 00f000b8)
        return ".hword 0xf000, 0xf800" if is_bl else ".hword 0xf000, 0xb800"
    src = re.sub(r"\b(bl|b\.w)\s+#(0x80[0-9a-fA-F]+)", repl_br, src)

    enc, _ = Ks(KS_ARCH_ARM, KS_MODE_THUMB | KS_MODE_V8).asm(src, addr)
    out = bytearray(enc)
    if relocs:
        # Patch each sentinel in exact order!
        ri = 0
        for ins in cs.disasm(bytes(out), addr):
            o = ins.address - addr
            if o + 4 <= len(out):
                hw = bytes(out[o : o + 4])
                if hw in (b"\x00\xf0\x00\xf8", b"\x00\xf0\x00\xb8"):
                    is_bl, target = relocs[ri]
                    assert is_bl == (hw == b"\x00\xf0\x00\xf8")
                    out[o : o + 4] = encode_t2_branch(ins.address, target, is_bl)
                    ri += 1
        assert ri == len(relocs), f"Patched {ri}/{len(relocs)} external branches!"
    return bytes(out)


# Build the entire ARM Thumb-2 Scene Engine as ONE unified assembly block at CAVE_ADDR!
# Fixed 9-slot jump table at CAVE_ADDR + slot*4:
#   Slot 0 (0x802E2800): Hook_GlobalFS_Knob1
#   Slot 1 (0x802E2804): Hook_GetModeStr
#   Slot 2 (0x802E2808): Hook_MainInit_ModeStr
#   Slot 3 (0x802E280C): Hook_ChainKnob3_Draw
#   Slot 4 (0x802E2810): Hook_ChainKnob3_Turn
#   Slot 5 (0x802E2814): Hook_Footswitch_Dispatch
#   Slot 6 (0x802E2818): Hook_LedUpdater
#   Slot 7 (0x802E281C): Hook_MainScreen_Tick
#   Slot 8 (0x802E2820): Hook_MainScreen_Paint
SCENE_ENGINE_ASM = r"""
.syntax unified
.thumb

/* Fixed 23-slot branch table (each b.w = 4 bytes) */
    b.w Hook_GlobalFS_Knob1       /* +0x00 (0x802E2800) */
    b.w Hook_GetModeStr           /* +0x04 (0x802E2804) */
    b.w Hook_MainInit_ModeStr     /* +0x08 (0x802E2808) */
    b.w Hook_ChainKnob3_Draw      /* +0x0C (0x802E280C) */
    b.w Hook_ChainKnob3_Turn      /* +0x10 (0x802E2810) */
    b.w Hook_Footswitch_Dispatch  /* +0x14 (0x802E2814) */
    b.w Hook_LedUpdater           /* +0x18 (0x802E2818) */
    b.w Hook_MainScreen_Tick      /* +0x1C (0x802E281C) */
    b.w Hook_MainScreen_Paint1    /* +0x20 (0x802E2820) Style 1 (Chain Grid) */
    b.w Hook_MainScreen_Paint0    /* +0x24 (0x802E2824) Style 0 (Full-Width Quad Cortex!) */
    b.w Hook_ChainScreen_Paint    /* +0x28 (0x802E2828) Chain Screen [A..F] Scene Badge */
    b.w Hook_ChainScreen_Tick     /* +0x2C (0x802E282C) Chain Screen 30ms refresh on FS Scene switch! */
    b.w Hook_FSEdit_Knob3_Draw    /* +0x30 (0x802E2830) FS Edit Knob 3 -> Edit Mode (Preset/Stomp/Scene) */
    b.w Hook_FSEdit_Knob3_Turn    /* +0x34 (0x802E2834) FS Edit Knob 3 Turn -> switch Preset/Stomp/Scene */
    b.w Hook_FSEdit_InitTitle     /* +0x38 (0x802E2838) FS Edit Init Title + sync g_fs_edit_mode */
    b.w Hook_FSEdit_CardText      /* +0x3C (0x802E283C) FS Edit Card labels (Tick, table in r7) */
    b.w Hook_FSEdit_CardText_R8   /* +0x40 (0x802E2840) FS Edit Card labels (Knob1/2 redraw, table in r8) */
    b.w Hook_GetFSAssign          /* +0x44 (0x802E2844) GetFSAssign(mode=2, slots 0..5 + A+B/B+C) */
    b.w Hook_SetFSAssign          /* +0x48 (0x802E2848) SetFSAssign(mode=2, slots 0..5 + A+B/B+C) */
    b.w Hook_FSEdit_Knob1_Turn    /* +0x4C (0x802E284C) FS Edit Knob 1 Turn -> custom Scene A..F */
    b.w Hook_FSEdit_Knob2_Turn    /* +0x50 (0x802E2850) FS Edit Knob 2 Turn -> custom Scene A..F */
    b.w Hook_FSEdit_Knob1_Str     /* +0x54 (0x802E3A54) FS Edit Knob 1 Text -> Scene A..F */
    b.w Hook_FSEdit_Knob2_Str     /* +0x58 (0x802E3A58) FS Edit Knob 2 Text -> Scene A..F */
    b.w Hook_FSEdit_Ajuste_Exit   /* +0x5C (0x802E3A5C) FS Edit Ajuste -> hide Knob3 (+ Knob1/2 in Scene) */
    b.w Hook_Scene_Switch_Helper  /* +0x60 (0x802E3A60) Helper for Cave 2: Snapshot + Apply(r0=scene) */
    b.w QW_DrawStr                /* +0x64 (0x802E3A64) Helper for Cave 3: crisp 5x7 font renderer */

/* ============================================================================
   CORE HELPERS: Init / Snapshot / Apply / UpdateLeds
   OCRAM Scratch (0x2025AFF0..0x2025AFFF):
     +0: g_cur_scene (0..5)
     +1: g_last_beat (0..1)
     +2: g_last_mode_resized (0xFF init)
     +3: g_scene_dirty_redraw
     +4: g_last_preset_idx (uint16)
   Active Preset OCRAM (0x2025A754..0x2025AB13 = 0x3C0 / 960 bytes saved to Flash!):
     0x2025A772: uint16 preset_vol (0..100)
     0x2025A774: uint16 bpm (40..250)
     0x2025A778: uint16 bypass_mask
     0x2025A894 (+0x140, unused SEND slot tail, 100% inside 960B Flash payload!):
       0x2025A894: uint8  scene_magic ('S' = 0x53)
       0x2025A895: uint8  default_scene (0..5)
       0x2025A896: uint8  scene_flags
       0x2025A897: uint8  pad
       0x2025A898: SceneSlot[6], 4 bytes each { uint16 mask, uint8 vol, uint8 valid } (24B -> ends 0x2025A8AF!)
   ============================================================================ */

Scene_InitPresetIfNeeded:
    push {r0-r3, lr}
    bl   #0x802E0FE0        /* V2_EnsureLoaded */
    pop  {r0-r3, pc}

Scene_SnapshotCurrent:
    push {r0-r3, lr}
    bl   #0x802E0FE4        /* V2_SnapshotCurrent */
    pop  {r0-r3, pc}

Scene_UpdateLeds:
    push {r0-r6, lr}
    ldr  r4, =0x2025AFF0
    ldrb r5, [r4]           /* r5 = g_cur_scene (0..5) */
    cmp  r5, #6
    blo  .led_ok
    movs r5, #0
.led_ok:
    /* Find which custom slot (0..5: 0=A Tap,1=A Hold,2=B Tap,3=B Hold,4=C Tap,5=C Hold) matches g_cur_scene! */
    adds r5, r5, #1         /* target value = 1..6 */
    movs r6, #0xFF          /* r6 = matched footswitch (0..2), 0xFF if none */
    movs r4, #6             /* r4 = color (6=Cyan for Tap, 7=White for Hold) */
    movs r3, #0
.led_find_loop:
    push {r3, r4, r5, r6}
    movs r0, #2
    mov  r1, r3
    bl   Hook_GetFSAssign   /* returns 1..6 for slot r3 */
    pop  {r3, r4, r5, r6}
    cmp  r0, r5
    beq  .led_found
    adds r3, r3, #1
    cmp  r3, #6
    blo  .led_find_loop
    b    .led_col_ok
.led_found:
    lsrs r6, r3, #1         /* footswitch index = slot / 2 (0,1,2) */
    tst  r3, #1
    ite  eq
    moveq r4, #6            /* Tap -> Cyan */
    movne r4, #7            /* Hold -> White */
.led_col_ok:
    /* Set LED 9 (FS A / CTRL 1), 10 (FS B), 11 (FS C / CTRL 3) via 0x80017F06(led, col, 0, 0) */
    movs r0, #9
    movs r1, #0
    ldr  r2, =0x2025AFF7
    ldrb r2, [r2]           /* g_scene_tap_fs: 0=off, 1=CTRL1(FS A), 3=CTRL3(FS C) */
    cmp  r2, #1
    bne  .led9_normal
    ldr  r2, =0x2025AFF1
    ldrb r2, [r2]
    cmp  r2, #0
    it   eq
    moveq r1, #7            /* Bright White pulse on CTRL 1 LED! */
    b    .led9_set
.led9_normal:
    cmp  r6, #0
    it   eq
    moveq r1, r4
.led9_set:
    movs r2, #0
    movs r3, #0
    bl   #0x80017F06

    movs r0, #10
    movs r1, #0
    cmp  r6, #1
    it   eq
    moveq r1, r4
    movs r2, #0
    movs r3, #0
    bl   #0x80017F06

    movs r0, #11
    movs r1, #0
    ldr  r2, =0x2025AFF7
    ldrb r2, [r2]
    cmp  r2, #3
    bne  .led11_normal
    ldr  r2, =0x2025AFF1
    ldrb r2, [r2]           /* g_last_beat: 0=ON, 1=OFF */
    cmp  r2, #0
    it   eq
    moveq r1, #7            /* Bright White pulse on CTRL 3 LED! */
    b    .led11_set
.led11_normal:
    cmp  r6, #2
    it   eq
    moveq r1, r4
.led11_set:
    movs r2, #0
    movs r3, #0
    bl   #0x80017F06
    pop  {r0-r6, pc}

/* Scene_Apply(r0 = scene_idx 0..5) -> V2 Smart Diff + Spillover! */
Scene_Apply:
    push {r4, lr}
    bl   #0x802E0FE8        /* V2_ApplyScene(r0) */
    ldr  r0, =0x2025AFF0
    movs r1, #1
    strb r1, [r0, #3]       /* g_scene_dirty_redraw = 1 */
    bl   #0x800001EC
    cmp  r0, #2
    bne  .app_done
    bl   Scene_UpdateLeds
.app_done:
    pop  {r4, pc}

/* ============================================================================
   HOOK 0: GLOBAL -> Footswitch Knob 1 (0x80001C9C) - Cycle 0 <-> 1 <-> 2
   ============================================================================ */
Hook_GlobalFS_Knob1:
    bl   #0x800001EC        /* r0 = cur mode (0,1,2) */
    ldr  r1, [r4, #4]       /* r1 = encoder delta */
    cmp  r1, #0
    bgt  .gfs_inc
    blt  .gfs_dec
    b.w  #0x80001E7C
.gfs_inc:
    cmp  r0, #2
    bhs  .gfs_done
    adds r0, r0, #1
    bl   #0x800001F0        /* SetGlobalFSMode(r0) */
    b.w  #0x80001E7C
.gfs_dec:
    cmp  r0, #0
    beq  .gfs_done
    subs r0, r0, #1
    bl   #0x800001F0
.gfs_done:
    b.w  #0x80001E7C

/* ============================================================================
   HOOK 1 & 2: Get Mode String (0="Preset Mode", 1="Stomp Mode", 2="Scene Mode")
   ============================================================================ */
Hook_GetModeStr:
    cmp  r0, #2
    beq  .ret_scene_str
    adds r0, r0, #0x71
    b.w  #0x80017D30
.ret_scene_str:
    adr  r0, str_scene_mode
    bx   lr

Hook_MainInit_ModeStr:
    push {r1, r2, r3, lr}
    /* Every time Main Screen is created/re-entered (e.g. EXIT from Chain/Edit):
       1) Force layout re-apply & clear PARA scene-focus mode (0x2025AFF5 = 0)
       2) Auto-snapshot current scene edits if still on same preset in Scene Mode! */
    ldr  r1, =0x2025AFF2
    movs r2, #0xFF
    strb r2, [r1]
    ldr  r1, =0x2025AFFC
    ldrb r2, [r1]           /* If returning from Chain Screen (state == 2), set 1; keep 1 as 1 (both Init & Enter run!), 0 stays 0! */
    cmp  r2, #2
    it   eq
    moveq r2, #1
    strb r2, [r1]           /* 0x2025AFFC = g_para_scene_focus */
    movs r2, #0
    strb r2, [r1, #1]       /* 0x2025AFFD = g_save_is_scene_rename = 0 (SAVE on Main = Preset Name!) */
    bl   #0x800001EC
    cmp  r0, #2
    bne  .minit_done
    bl   Scene_SnapshotCurrent
    movs r0, #2
.minit_done:
    pop  {r1, r2, r3, lr}
    b    Hook_GetModeStr

/* ============================================================================
   HOOK 3: CHAIN SCREEN KNOB 3 DRAW (0x8000E4FA)
   Entry: r0 = hKnob3 (0x814), s16 = 0.0
   ============================================================================ */
Hook_ChainKnob3_Draw:
    mov  r4, r0
    bl   Scene_InitPresetIfNeeded

    /* Color = Primary Accent (Cyan, color idx 4) & Dark BG (idx 0) */
    movs r0, #4
    bl   #0x800050C8
    mov  r2, r0
    movs r1, #2
    mov  r0, r4
    bl   #0x80017EAC

    movs r0, #0
    bl   #0x800050C8
    mov  r2, r0
    movs r1, #3
    mov  r0, r4
    bl   #0x80017EAC

    /* Range = 0.0 .. 5.0 */
    vmov.f32 s0, s16
    vmov.f32 s1, #5.0
    mov  r0, r4
    bl   #0x80017D8A

    /* Value = (float)g_cur_scene */
    ldr  r1, =0x2025AFF0
    ldrb r1, [r1]
    cmp  r1, #6
    it   hs
    movhs r1, #0
    vmov s0, r1
    vcvt.f32.u32 s0, s0
    mov  r0, r4
    bl   #0x80017D26

    /* Value text = "Scene A".."Scene F" (8-byte stride!) */
    ldr  r1, =0x2025AFF0
    ldrb r2, [r1]
    cmp  r2, #6
    it   hs
    movhs r2, #0
    adr  r1, str_scene_names
    add  r1, r1, r2, lsl #3
    mov  r0, r4
    bl   #0x80017D3A

    /* Label = "Scene" */
    adr  r1, str_scene_lbl
    mov  r0, r4
    bl   #0x80017D94

    mov  r0, r4
    b.w  #0x8000E654

/* ============================================================================
   HOOK 4: CHAIN SCREEN KNOB 3 TURN (0x8000EBC4)
   Entry: r0 = selected item ([r4,#0x77]), r4 = screen obj, r7 = event ptr
   ============================================================================ */
Hook_ChainKnob3_Turn:
    cmp  r0, #0
    bne  .ck3_orig
    /* Item 0 ("Preset Settings") selected: Knob 3 switches & edits Scenes A..F! */
    bl   Scene_SnapshotCurrent
    ldr  r1, =0x2025AFF0
    ldrb r2, [r1]           /* r2 = cur_scene (0..5) */
    ldr  r3, [r7, #4]       /* r3 = delta */
    cmp  r3, #0
    bgt  .ck3_inc
    blt  .ck3_dec
    b.w  #0x8000EC1C
.ck3_inc:
    cmp  r2, #5
    bhs  .ck3_apply
    adds r2, r2, #1
    b    .ck3_apply
.ck3_dec:
    cmp  r2, #0
    beq  .ck3_apply
    subs r2, r2, #1
.ck3_apply:
    mov  r0, r2
    bl   Scene_Apply
    /* Refresh Chain Screen widgets (Preset VOL + Scene Knob 3 + Scene Badge) */
    ldr  r0, [r4, #0x68]
    movs r1, #0
    bl   #0x8000E352
    ldr  r0, [r4, #0x68]
    bl   #0x80017D44        /* WM_InvalidateWindow(hChainWin) to repaint [A..F] badge! */
    b.w  #0x8000EC1C
.ck3_orig:
    subs r0, r0, #1
    uxtb r0, r0
    b.w  #0x8000EBCC

/* ============================================================================
   HOOK 5: FOOTSWITCH & COMBO DISPATCH (0x8000545C)
   In Scene Mode (mode == 2):
     FS A (16): Click -> A (0) | Hold -> D (3)
     FS B (17): Click -> B (1) | Hold -> E (4)
     FS C (18): Click -> C (2) | Hold -> F (5)
     Combo B+C (0x91): Tap Tempo! (Calls 0x800055F2)
     Combo A+B (0x90): Stock Tuner (or Global assign)
   ============================================================================ */
Hook_Footswitch_Dispatch:
    push.w {r4, r5, r6, r7, r8, sb, sl, lr}
    mov  r4, r0
    mov  r5, r1
    movs r7, #1
    bl   #0x800001EC        /* GetGlobalFSMode() */
    cmp  r0, #2
    bne  .fs_orig

    ldrb r0, [r5, #1]       /* btn_id */
    ldrh r1, [r5, #2]       /* sub: 1=Down, 3=Click, 4=Hold, 5=Release */

    /* Check Combos A+B (0x90 -> slot 0x14) and B+C (0x91 -> slot 0x15) using user's configured assign! */
    cmp  r0, #0x90
    beq  .fs_combo
    cmp  r0, #0x91
    beq  .fs_combo
    b    .fs_chk_abc

.fs_combo:
    mov  r6, r0             /* save 0x90 (A+B) or 0x91 (B+C) */
    cmp  r0, #0x90
    ite  eq
    moveq r1, #0x14
    movne r1, #0x15
    movs r0, #2
    bl   Hook_GetFSAssign   /* r0 = configured assign_id for Scene A+B or B+C! */
    cmp  r0, #8             /* assign_id == 8 (Tap Tempo)? */
    bne  .fs_combo_other
    /* Toggle Temporary Tap Tempo Mode on CTRL 1 (if A+B) or CTRL 3 (if B+C) on Click (sub==3)! */
    ldrh r1, [r5, #2]
    cmp  r1, #3
    bne  .fs_ret_done
    cmp  r6, #0x90
    ite  eq
    moveq r0, #1            /* A+B -> Tap Mode on CTRL 1 (FS A) */
    movne r0, #3            /* B+C -> Tap Mode on CTRL 3 (FS C) */
    ldr  r2, =0x2025AFF7
    ldrb r3, [r2]
    cmp  r3, r0
    ite  eq
    moveq r3, #0            /* already active on this FS -> turn OFF */
    movne r3, r0            /* activate on CTRL 1 or CTRL 3 */
    strb r3, [r2]
    bl   Scene_UpdateLeds
    b.w  #0x800056D8
.fs_combo_other:
    /* Dispatch user's configured combo function (TUNER, LOOPER, DRUM, EXP 1 A/B) via official engine! */
    mov  sb, r0
    movs r1, #0
    b.w  #0x8000550A

.fs_chk_abc:
    sub  r2, r0, #0x10      /* 16->0 (A/CTRL1), 17->1 (B/CTRL2), 18->2 (C/CTRL3) */
    cmp  r2, #3
    bhs  .fs_orig

    /* Check if this footswitch (r2+1 == 1 or 3) is currently in Temporary Tap Tempo Mode (0x2025AFF7)! */
    adds r0, r2, #1         /* 1=CTRL1, 2=CTRL2, 3=CTRL3 */
    ldr  r3, =0x2025AFF7
    ldrb r3, [r3]
    cmp  r3, r0
    bne  .fs_normal_abc
    cmp  r1, #1             /* sub == 1 (DOWN) -> instant zero-latency Tap Tempo! */
    bne  .fs_ret_done
    b.w  #0x800055F2

.fs_normal_abc:
    /* Map footswitch r2 (0=A,1=B,2=C) + Tap/Hold to custom slot (0..5) -> Scene A..F! */
    lsls r2, r2, #1         /* Tap slot = fs*2 (0, 2, 4) */
    cmp  r1, #3             /* Short Click -> Tap slot */
    beq  .fs_lookup_slot
    cmp  r1, #4             /* Hold -> Hold slot (fs*2 + 1) */
    bne  .fs_ret_done
    adds r2, r2, #1
.fs_lookup_slot:
    movs r0, #2
    mov  r1, r2
    bl   Hook_GetFSAssign   /* returns 1..6 (Scene A..F) */
    subs r2, r0, #1         /* 0..5 */
    cmp  r2, #6
    it   hs
    movhs r2, #0
.fs_do_scene:
    push {r2}
    bl   Scene_SnapshotCurrent
    pop  {r2}
    mov  r0, r2
    bl   Scene_Apply
.fs_ret_done:
    b.w  #0x800056D8

.fs_orig:
    ldrb r0, [r5, #1]
    mov  r1, r5
    b.w  #0x80005468

/* ============================================================================
   HOOK 6: FOOTSWITCH LED UPDATER (0x80005FFE)
   ============================================================================ */
Hook_LedUpdater:
    bl   #0x800001EC
    cmp  r0, #2
    bne  .led_orig
    bl   Scene_UpdateLeds
    movs r0, #0
    strb r0, [r4, #0x17]
    b.w  #0x80006104
.led_orig:
    ldr  r0, =0x802E95B8
    mov  sb, r0
    movs r5, #0
    b.w  #0x80006006

/* ============================================================================
   HOOK 7: MAIN SCREEN 30ms PERIODIC TICK (called at 0x8000DA50 via bl)
   r4 = Main Screen object ([r4, #0x68] = hMainWin). Returns mode in r0!
   ============================================================================ */
Hook_MainScreen_Tick:
    push {r4-r7, lr}
    bl   #0x800001EC
    mov  r5, r0             /* r5 = mode (0,1,2) */

    /* 1) Preset change detection -> restore preset's default_scene */
    bl   #0x800002AC        /* r0 = GetCurPresetIdx() */
    ldr  r6, =0x2025AFF0
    ldrh r1, [r6, #4]       /* g_last_preset_idx */
    cmp  r0, r1
    beq  .tick_chk_mode
    strh r0, [r6, #4]
    cmp  r5, #2
    bne  .tick_no_scene
    bl   #0x802E0FF0        /* V2_InvalidateAndLoad(): load new preset's 6 V2 scenes from NOR Flash! */
    b    .tick_mark_dirty
.tick_no_scene:
    movs r3, #0
    strb r3, [r6, #0]
.tick_mark_dirty:
    movs r3, #1
    strb r3, [r6, #3]       /* g_scene_dirty_redraw = 1 */
    cmp  r5, #2
    bne  .tick_chk_mode
    bl   Scene_UpdateLeds

    /* 2) Update Main Screen widgets on entering/leaving Scene Mode (for BOTH Style 0 and Style 1!) */
.tick_chk_mode:
    /* Main window re-created (e.g. EXIT from Chain/Edit)? -> force re-apply Scene layout! */
    ldr  r6, =0x2025AFF0
    ldr  r0, [r4, #0x68]
    ldr  r1, [r6, #8]
    cmp  r0, r1
    beq  .tick_same_win
    str  r0, [r6, #8]
    movs r1, #0xFF
    strb r1, [r6, #2]
.tick_same_win:
    mov  r0, r5             /* pass mode (0=Preset, 1=Stomp, 2=Scene) into GetDisplayStyle(mode)! */
    bl   #0x8000017C        /* r0 = GetDisplayStyle(mode) (0=Full-Width, 1=Chain Grid) */
    orr  r7, r5, r0, lsl #4 /* packed state = (style << 4) | mode */
    ldrb r1, [r6, #2]       /* g_last_mode_resized */
    cmp  r1, r7
    beq  .tick_bpm_dot
    strb r7, [r6, #2]
    mov  r7, r0             /* r7 = style (0 or 1) */

    /* Always apply exact native layout for target style (0=Full-Width, 1=Chain Grid) first! */
    ldr  r0, [r4, #0x68]
    mov  r1, r7
    bl   #0x8000C77A        /* ApplyMainScreenStyle(hMainWin, style) */

    /* Hand off Scene Mode enter/exit layout (show/hide bottom knobs + compact 1-row top bar!) to CAVE2 */
    mov  r0, r4
    mov  r1, r5
    bl   #0x802E2494        /* CAVE2 +0x00: QC_ApplySceneLayout(r0=this, r1=mode) */
    cmp  r5, #2
    bne  .tick_force_inv
    bl   Scene_InitPresetIfNeeded
    bl   Scene_UpdateLeds

.tick_force_inv:
    movs r0, #1
    strb r0, [r6, #3]

    /* 3) White Pulsing BPM LED inside widget 0x808 (replaces BPM icon in BOTH Style 0 & Style 1!) */
.tick_bpm_dot:
    ldr  r0, =0x2025A774
    ldrh r1, [r0]           /* r1 = BPM */
    cmp  r1, #40
    it   lo
    movlo r1, #120
    movw r0, #30000
    udiv r2, r0, r1         /* r2 = half_period_ms = 30000 / BPM */
    cmp  r2, #20
    it   lo
    movlo r2, #250
    ldr  r0, =0x20258BA4
    ldr  r0, [r0]           /* r0 = ms_ticks */
    udiv r0, r0, r2
    ands r0, r0, #1         /* r0 = beat (0=ON, 1=OFF) */
    ldrb r1, [r6, #1]       /* g_last_beat */
    cmp  r0, r1
    beq  .tick_chk_dirty
    strb r0, [r6, #1]
    mov  r7, r0             /* save beat (0=ON, 1=OFF) */
    ldr  r0, [r4, #0x68]
    movw r1, #0x808
    bl   #0x80017D12        /* hBpm = WM_GetDialogItem(hMainWin, 0x808) */
    cmp  r0, #0
    beq  .tick_chk_dirty
    cmp  r7, #0
    bne  .bpm_bmp_off
    ldr  r2, =0x800E4754    /* GUI_BITMAP: White Glowing BPM Dot ON */
    b    .bpm_bmp_set
.bpm_bmp_off:
    ldr  r2, =0x800E473C    /* GUI_BITMAP: Dark Studio BPM Dot OFF */
.bpm_bmp_set:
    movs r1, #0
    bl   #0x80017DE4        /* BUTTON_SetBitmap(hBpm, 0, pBmp) */
    /* If in Scene Mode + Temporary Tap Mode active -> also blink CTRL 3 LED White on beat! */
    cmp  r5, #2
    bne  .tick_chk_dirty
    ldr  r0, =0x2025AFF7
    ldrb r0, [r0]
    cmp  r0, #0
    beq  .tick_chk_dirty
    bl   Scene_UpdateLeds
.tick_chk_dirty:
    ldrb r2, [r6, #3]       /* g_scene_dirty_redraw */
    cmp  r2, #0
    beq  .tick_ret
    movs r0, #0
    strb r0, [r6, #3]
    ldr  r0, [r4, #0x68]
    bl   #0x80017D44        /* WM_InvalidateWindow(hMainWin) */
.tick_ret:
    mov  r0, r5             /* return mode in r0! */
    pop  {r4-r7, pc}

/* ============================================================================
   HOOK 8 & 9: MAIN SCREEN WM_PAINT (Style 1 @ 0x8000D674, Style 0 @ 0x8000D6BA)
   (In Scene Mode, 0x8000D61C jumps straight to Cave 2 QC_MainScreen_Paint!)
   ============================================================================ */
Hook_MainScreen_Paint0:
    movw r0, #0x1A3
    movs r1, #0x13
    movs r2, #0x4B
    bl   #0x800181D6
    b    .paint_exit

Hook_MainScreen_Paint1:
    movs r2, #0x59
    movs r1, #0x13
    movs r0, #0x96
    bl   #0x800181D6

.paint_exit:
    add  sp, #8
    vpop {d8}
    pop.w {r4, r5, r6, r7, r8, sb, sl, pc}

/* ============================================================================
   HOOK 10: CHAIN SCREEN WM_PAINT (0x8000ECA8) -> Always show active Scene [A..F] badge!
   Draws a crisp Quad Cortex Cyan badge (x=290..326, y=19..49) right next to [Preset Settings]
   so you ALWAYS know which Scene (A..F) you are editing while navigating blocks!
   ============================================================================ */
Hook_ChainScreen_Paint:
    sub  sp, #8
    bl   #0x800001EC
    cmp  r0, #2
    bne  .paint_exit
    /* Mark that pressing SAVE from inside Chain Screen (PARA) will rename the active Scene! */
    ldr  r0, =0x2025AFFD
    movs r1, #1
    strb r1, [r0]

    /* Fill Cyan rounded badge: x0=302, y0=22, x1=328, y1=48, r=5 (never overlaps long preset names + '*') */
    ldr  r0, =0x0038BDF8
    bl   #0x80017F7E
    movs r0, #5
    str  r0, [sp]
    movw r0, #302
    movs r1, #22
    movw r2, #328
    movs r3, #48
    bl   #0x80018118

    /* White 1px rounded border */
    movs r0, #1
    bl   #0x80017F74
    ldr  r0, =0x00FFFFFF
    bl   #0x80017F7E
    movs r0, #5
    str  r0, [sp]
    movw r0, #302
    movs r1, #22
    movw r2, #328
    movs r3, #48
    bl   #0x80017F88

    /* Black crisp 5x7x2 letter A..F centered at (310, 28) */
    ldr  r0, =0x000A1018
    bl   #0x80017F7E
    ldr  r0, =0x2025AFF0
    ldrb r4, [r0]
    cmp  r4, #6
    it   hs
    movhs r4, #0
    adr  r7, font_5x7_AF
    movs r0, #7
    mul  r0, r4, r0
    add  r7, r7, r0
    movw r6, #310
    movs r5, #28

    movs sb, #0
.cbg_row:
    ldrb sl, [r7, sb]
    movs r0, #0
.cbg_col:
    push {r0, r1}
    rsb  r1, r0, #4
    lsr  r2, sl, r1
    tst  r2, #1
    beq  .cbg_next
    lsl  r2, r0, #1
    adds r2, r2, r6
    lsl  r3, sb, #1
    adds r3, r3, r5
    push {r2, r3}
    mov  r0, r3
    mov  r1, r2
    adds r2, r2, #1
    bl   #0x800181E0
    pop  {r2, r3}
    adds r0, r3, #1
    mov  r1, r2
    adds r2, r2, #1
    bl   #0x800181E0
.cbg_next:
    pop  {r0, r1}
    adds r0, r0, #1
    cmp  r0, #5
    blo  .cbg_col
    adds sb, sb, #1
    cmp  sb, #7
    blo  .cbg_row
    b    .paint_exit

/* ============================================================================
   HOOK 11: CHAIN SCREEN 30ms TICK (0x8000F02A)
   When a Footswitch switches Scene (A..F) while inside PARA (Chain Screen),
   immediately refresh Knob 3 ("Scene A..F"), Preset VOL, blocks & [A..F] badge!
   ============================================================================ */
Hook_ChainScreen_Tick:
    push.w {r4, r5, r6, r7, r8, sb, sl, lr}
    mov  r4, r0
    mov  r5, r1
    ldr  r2, =0x2025AFF3
    ldrb r3, [r2]
    cmp  r3, #0
    beq  .ctick_ret
    movs r3, #0
    strb r3, [r2]
    movs r5, #1             /* force block & widget refresh! */
    ldrb r0, [r4, #0x77]
    cmp  r0, #0
    bne  .ctick_inv
    ldr  r0, [r4, #0x68]
    movs r1, #0
    bl   #0x8000E352        /* refresh Preset VOL + Knob 3 Scene A..F */
.ctick_inv:
    ldr  r0, [r4, #0x68]
    bl   #0x80017D44        /* WM_InvalidateWindow(hChainWin) -> repaint [A..F] badge! */
.ctick_ret:
    mov  r0, r4
    b.w  #0x8000F032

/* ============================================================================
   HOOKS 12..15: FOOTSWITCH EDIT SCREEN KNOB 3 -> EDIT MODE (Preset / Stomp / Scene!)
   OCRAM 0x2025AFF6 = g_fs_edit_mode (0=Preset, 1=Stomp, 2=Scene)
   ============================================================================ */
Hook_FSEdit_Knob3_Draw:
    /* Entry from 0x8000B346 (item < 5): r0 = hKnob3 (0x82C), r5 = hWin, s16 = 0.0 */
    mov  r4, r0
    /* Ensure Knobs 1, 2, 3 are visible when returning from Ajuste (item == 5)! */
    bl   #0x80017D80        /* WM_ShowWindow(0x82C) */
    mov  r0, r5
    movw r1, #0x82A
    bl   #0x80017D12
    bl   #0x80017D80        /* WM_ShowWindow(0x82A) */
    mov  r0, r5
    movw r1, #0x82B
    bl   #0x80017D12
    bl   #0x80017D80        /* WM_ShowWindow(0x82B) */
    /* Color = Primary Accent Cyan (idx 4) & Dark BG (idx 0) */
    movs r0, #4
    bl   #0x800050C8
    mov  r2, r0
    movs r1, #2
    mov  r0, r4
    bl   #0x80017EAC
    movs r0, #0
    bl   #0x800050C8
    mov  r2, r0
    movs r1, #3
    mov  r0, r4
    bl   #0x80017EAC
    /* Range = 0.0 .. 2.0 (0%=Preset, 50%=Stomp, 100%=Scene!) */
    vmov.f32 s0, s16
    vmov.f32 s1, #2.0
    mov  r0, r4
    bl   #0x80017D8A
    /* Value = (float)g_fs_edit_mode */
    ldr  r1, =0x2025AFF6
    ldrb r1, [r1]
    cmp  r1, #3
    it   hs
    movhs r1, #0
    vmov s0, r1
    vcvt.f32.u32 s0, s0
    mov  r0, r4
    bl   #0x80017D26
    /* Value text = "Preset Mode" / "Stomp Mode" / "Scene Mode" */
    ldr  r1, =0x2025AFF6
    ldrb r0, [r1]
    bl   Hook_GetModeStr
    mov  r1, r0
    mov  r0, r4
    bl   #0x80017D3A
    /* Label = "Edit Mode" */
    adr  r1, str_edit_mode_lbl
    mov  r0, r4
    bl   #0x80017D94
    mov  r0, r4
    bl   #0x80017D44
    b.w  #0x8000B36A

Hook_FSEdit_Knob3_Turn:
    /* Entry from 0x8000B89A: r0 = this, r1 = event ([r1,#4] = delta) */
    push {r4, r5, r6, lr}
    mov  r4, r0
    mov  r5, r1
    ldrb r2, [r4, #0x70]
    cmp  r2, #0
    bne  .fsek3_ret
    ldrb r2, [r4, #0x71]
    cmp  r2, #5             /* item 5 ("Setting"): keep original Reset button! */
    bne  .fsek3_switch_mode
    movs r2, #0
    strb r2, [r4, #0x76]
    movs r1, #1
    strb r1, [r4, #0x77]
    strb r1, [r4, #0x70]
    ldr  r0, [r4, #0x68]
    bl   #0x8000B1A8
    b    .fsek3_ret

.fsek3_switch_mode:
    ldrb r6, [r4, #0x78]    /* cur edit_mode (0, 1, 2) */
    ldr  r1, [r5, #4]       /* delta */
    cmp  r1, #0
    bgt  .fsek3_inc
    blt  .fsek3_dec
    b    .fsek3_ret
.fsek3_inc:
    cmp  r6, #2
    bhs  .fsek3_ret
    adds r6, r6, #1
    b    .fsek3_apply
.fsek3_dec:
    cmp  r6, #0
    beq  .fsek3_ret
    subs r6, r6, #1
.fsek3_apply:
    strb r6, [r4, #0x78]
    ldr  r0, =0x2025AFF6
    strb r6, [r0]
    movs r0, #1
    strb r0, [r4, #0x97]    /* force full redraw of A/B/C/A+B/B+C cards! */

    /* Update top title bar (0x847) to "Footswitch - Edit Preset/Stomp/Scene Mode" */
    ldr  r0, [r4, #0x68]
    movw r1, #0x847
    bl   #0x80017D12
    cmp  r6, #0
    beq  .fsek3_t0
    cmp  r6, #1
    beq  .fsek3_t1
    adr  r1, str_title_scene
    b    .fsek3_set_t
.fsek3_t0:
    adr  r1, str_title_preset
    b    .fsek3_set_t
.fsek3_t1:
    adr  r1, str_title_stomp
.fsek3_set_t:
    push {r0}
    bl   #0x80017E5C        /* TEXT_SetText(hTitle, str) */
    pop  {r0}
    bl   #0x80017D44        /* WM_InvalidateWindow(hTitle) */

    /* Refresh Knob 3 ("Edit Mode") widget */
    ldr  r0, [r4, #0x68]
    ldrb r1, [r4, #0x71]
    bl   #0x8000B24C

.fsek3_ret:
    movs r0, #0
    pop  {r4, r5, r6, pc}

Hook_FSEdit_InitTitle:
    /* Called at 0x8000BF34 (bl): r6 = [r4, #0x78] (edit_mode 0..2). Returns mode title suffix in r0! */
    push {r1, lr}
    ldr  r1, =0x2025AFF6
    strb r6, [r1]
    cmp  r6, #2
    beq  .fsei_scene
    adds r0, r6, #0x73
    bl   #0x80017D30
    pop  {r1, pc}
.fsei_scene:
    adr  r0, str_edit_scene_suffix
    pop  {r1, pc}

Hook_FSEdit_CardText:
    /* Called at 0x8000C00C (bl): r4 = this, r5 = card slot idx, r6 = assign val, r7 = str_id_table. */
    push {r1, lr}
    ldrb r0, [r4, #0x78]
    cmp  r0, #2
    bne  .fsec_orig_r7
    cmp  r5, #6             /* Only A/B/C Tap/Hold (0..5) are fixed Scene A..F! A+B/B+C use real assign! */
    blo  .fsec_scene
.fsec_orig_r7:
    ldrh r0, [r7, r6, lsl #1]
    bl   #0x80017D30
    pop  {r1, pc}

Hook_FSEdit_CardText_R8:
    /* Called at 0x8000B6D0 & 0x8000B840 (bl): same, but str_id_table is in r8! */
    push {r1, lr}
    ldrb r0, [r4, #0x78]
    cmp  r0, #2
    bne  .fsec_orig_r8
    cmp  r5, #6
    blo  .fsec_scene
.fsec_orig_r8:
    ldrh.w r0, [r8, r6, lsl #1]
    bl   #0x80017D30
    pop  {r1, pc}

.fsec_scene:
    /* r6 holds custom Scene value 1..6 (from Hook_GetFSAssign(2, r5)) -> "Scene A".."Scene F"! */
    subs r0, r6, #1
    cmp  r0, #6
    it   hs
    movhs r0, #0
    adr  r1, str_scene_names
    add  r0, r1, r0, lsl #3
    pop  {r1, pc}

/* ============================================================================
   HOOKS 17 & 18: GetFSAssign (0x800001F8) & SetFSAssign (0x800001FC)
   For mode==2 (Scene Mode):
     - Slots 0..5 (A/B/C Tap/Hold) -> stored in unused Flash Global (mode=0, slots 12..17)!
       Value 0 (virgin) returns smart default {1,4,2,5,3,6} (A,D,B,E,C,F); 1..6 = Scene A..F!
     - Slots 0x14/0x15 (A+B / B+C) -> stored in unused Flash Global (mode=0, slots 0x18/0x19)!
   ============================================================================ */
Hook_GetFSAssign:
    cmp  r0, #2
    bne  .gfsa_orig
    cmp  r1, #6
    blo  .gfsa_abc
    cmp  r1, #0x14
    beq  .gfsa_ab
    cmp  r1, #0x15
    beq  .gfsa_bc
    movs r0, #0
    bx   lr
.gfsa_abc:
    push {r1, lr}
    movs r0, #0
    adds r1, r1, #12
    bl   #0x80017916
    pop  {r1, lr}
    cmp  r0, #1
    blo  .gfsa_def
    cmp  r0, #6
    bhi  .gfsa_def
    bx   lr
.gfsa_def:
    adr  r2, scene_default_slots
    ldrb r0, [r2, r1]
    bx   lr
.gfsa_ab:
    movs r0, #0
    movs r1, #0x18
    b.w  #0x80017916
.gfsa_bc:
    movs r0, #0
    movs r1, #0x19
    b.w  #0x80017916
.gfsa_orig:
    b.w  #0x80017916

Hook_SetFSAssign:
    cmp  r0, #2
    bne  .sfsa_orig
    cmp  r1, #6
    blo  .sfsa_abc
    cmp  r1, #0x14
    beq  .sfsa_ab
    cmp  r1, #0x15
    beq  .sfsa_bc
    bx   lr
.sfsa_abc:
    movs r0, #0
    adds r1, r1, #12
    b.w  #0x80017920
.sfsa_ab:
    movs r0, #0
    movs r1, #0x18
    b.w  #0x80017920
.sfsa_bc:
    movs r0, #0
    movs r1, #0x19
    b.w  #0x80017920
.sfsa_orig:
    b.w  #0x80017920

/* ============================================================================
   HOOKS 19..22: FS EDIT KNOB 1 & 2 CUSTOM SCENE A..F SELECTOR
   ============================================================================ */
Hook_FSEdit_Knob1_Turn:
    push.w {r4, r5, r6, r7, r8, sb, sl, lr}
    mov  r4, r0
    mov  r5, r1
    ldrb r0, [r4, #0x70]
    cmp  r0, #0
    bne  .fsek1_orig
    ldrb r0, [r4, #0x78]
    cmp  r0, #2
    bne  .fsek1_orig
    ldrb r6, [r4, #0x71]
    cmp  r6, #3             /* items 0..2 (A, B, C) -> custom Scene A..F */
    blo  .fsek1_abc_scene
    cmp  r6, #5             /* items 3..4 (A+B, B+C) -> filtered 6-item combo list! */
    bhs  .fsek1_orig
    /* Filtered combo list: {7=TUNER, 8=Tap Tempo, 5=LOOPER, 6=DRUM, 20=EXP1 A/B, 0=None} */
    adds r6, r6, #0x11      /* 3->0x14 (A+B), 4->0x15 (B+C) */
    movs r0, #2
    mov  r1, r6
    bl   Hook_GetFSAssign   /* r0 = cur assign_id */
    adr  r7, scene_combo_list
    movs r3, #0
.fsek1_find:
    ldrb r1, [r7, r3]
    cmp  r1, r0
    beq  .fsek1_found
    adds r3, r3, #1
    cmp  r3, #6
    blo  .fsek1_find
    movs r3, #0             /* fallback to index 0 (TUNER) if unknown/dirty */
.fsek1_found:
    ldr  r2, [r5, #4]       /* delta */
    cmp  r2, #0
    bgt  .fsek1_c_inc
    blt  .fsek1_c_dec
    b    .fsek12_done
.fsek1_c_inc:
    cmp  r3, #5
    bhs  .fsek1_c_save
    adds r3, r3, #1
    b    .fsek1_c_save
.fsek1_c_dec:
    cmp  r3, #0
    beq  .fsek1_c_save
    subs r3, r3, #1
.fsek1_c_save:
    ldrb r2, [r7, r3]       /* new assign_id */
    mov  r1, r6
    movs r0, #2
    bl   Hook_SetFSAssign
    movs r0, #1
    strb r0, [r4, #0x97]
    b    .fsek12_done
.fsek1_abc_scene:
    lsls r6, r6, #1         /* slot = item*2 (Tap: 0, 2, 4) */
    b    .fsek12_scene_turn
.fsek1_orig:
    mov  r1, r5
    ldrb r0, [r4, #0x70]
    b.w  #0x8000B5B6

Hook_FSEdit_Knob2_Turn:
    push.w {r4, r5, r6, r7, r8, sb, sl, lr}
    mov  r4, r0
    mov  r5, r1
    ldrb r0, [r4, #0x70]
    cmp  r0, #0
    bne  .fsek2_orig
    ldrb r0, [r4, #0x78]
    cmp  r0, #2
    bne  .fsek2_orig
    ldrb r6, [r4, #0x71]
    cmp  r6, #3
    bhs  .fsek2_orig
    lsls r6, r6, #1
    adds r6, r6, #1         /* slot = item*2 + 1 (Hold: 1, 3, 5) */
    b    .fsek12_scene_turn
.fsek2_orig:
    mov  r1, r5
    ldrb r0, [r4, #0x70]
    b.w  #0x8000B728

.fsek12_scene_turn:
    movs r0, #2
    mov  r1, r6
    bl   Hook_GetFSAssign   /* r0 = cur scene (1..6) */
    ldr  r2, [r5, #4]       /* delta */
    cmp  r2, #0
    bgt  .fsek12_inc
    blt  .fsek12_dec
    b    .fsek12_done
.fsek12_inc:
    cmp  r0, #6
    bhs  .fsek12_done
    adds r0, r0, #1
    b    .fsek12_save
.fsek12_dec:
    cmp  r0, #1
    bls  .fsek12_done
    subs r0, r0, #1
.fsek12_save:
    mov  r2, r0
    mov  r1, r6
    movs r0, #2
    bl   Hook_SetFSAssign   /* persists to Flash Global! */
    movs r0, #1
    strb r0, [r4, #0x97]    /* force full redraw of cards + Knobs 1/2! */
.fsek12_done:
    movs r0, #0
    pop.w {r4, r5, r6, r7, r8, sb, sl, pc}

Hook_FSEdit_Knob1_Str:
    /* Called at 0x8000C0D8 (bl): r1 = assign val, r4 = this, r7 = str_id_table.
       Must also set s16 = (float)slider_val (range 0..19)! */
    push {r1, r2, r3, lr}
    ldrb r0, [r4, #0x78]
    cmp  r0, #2
    bne  .fsek1s_orig
    ldrb r0, [r4, #0x71]
    cmp  r0, #3
    blo  .fsek1s_scene_abc
    cmp  r0, #5
    bhs  .fsek1s_orig
    /* Scene Mode A+B / B+C: map assign_id (r1) to linear 0..5 index -> bar 0,4,8,12,15,19 (0%..100%)! */
    adr  r2, scene_combo_list
    movs r3, #0
.fsek1s_cfind:
    ldrb r0, [r2, r3]
    cmp  r0, r1
    beq  .fsek1s_cfound
    adds r3, r3, #1
    cmp  r3, #6
    blo  .fsek1s_cfind
    movs r3, #0
.fsek1s_cfound:
    adr  r2, slider_6_steps
    ldrb r2, [r2, r3]
    vmov s0, r2
    vcvt.f32.u32 s16, s0
    ldrh r0, [r7, r1, lsl #1]
    bl   #0x80017D30
    pop  {r1, r2, r3, pc}
.fsek1s_scene_abc:
    subs r0, r1, #1         /* 0..5 */
    cmp  r0, #6
    it   hs
    movhs r0, #0
    adr  r2, slider_6_steps
    ldrb r2, [r2, r0]
    vmov s0, r2
    vcvt.f32.u32 s16, s0
    adr  r2, str_scene_names
    add  r0, r2, r0, lsl #3
    pop  {r1, r2, r3, pc}
.fsek1s_orig:
    ldrh r0, [r7, r1, lsl #1]
    vcvt.f32.u32 s16, s0
    bl   #0x80017D30
    pop  {r1, r2, r3, pc}

Hook_FSEdit_Knob2_Str:
    /* Called at 0x8000C154 (bl): r2 = assign val (1..6 in Scene Mode), r4 = this, r7 = str_id_table. */
    push {r1, r2, lr}
    ldrb r0, [r4, #0x78]
    cmp  r0, #2
    bne  .fsek2s_orig
    ldrb r0, [r4, #0x71]
    cmp  r0, #3
    bhs  .fsek2s_orig
    subs r0, r2, #1         /* 0..5 */
    cmp  r0, #6
    it   hs
    movhs r0, #0
    lsls r1, r0, #2
    vmov s0, r1
    vcvt.f32.u32 s16, s0
    adr  r1, str_scene_names
    add  r0, r1, r0, lsl #3
    pop  {r1, r2, pc}
.fsek2s_orig:
    ldrh r0, [r7, r2, lsl #1]
    vcvt.f32.u32 s16, s0
    bl   #0x80017D30
    pop  {r1, r2, pc}

Hook_FSEdit_Ajuste_Exit:
    /* Entry from 0x8000B402 (item == 5 Ajuste): r4 = hHighlight (0x835), r5 = hWin */
    mov  r0, r4
    bl   #0x80017D44        /* WM_InvalidateWindow(0x835) */
    /* Always hide Knob 3 (0x82C) so Reset button (0x836) NEVER overlaps Edit Mode text! */
    mov  r0, r5
    movw r1, #0x82C
    bl   #0x80017D12
    bl   #0x80017D6C        /* WM_HideWindow(0x82C) */
    /* In Scene Mode (g_fs_edit_mode == 2): also hide Knobs 1 & 2 (unused Bank/Display)! */
    ldr  r0, =0x2025AFF6
    ldrb r0, [r0]
    cmp  r0, #2
    bne  .fsae_done
    mov  r0, r5
    movw r1, #0x82A
    bl   #0x80017D12
    bl   #0x80017D6C        /* WM_HideWindow(0x82A) */
    mov  r0, r5
    movw r1, #0x82B
    bl   #0x80017D12
    bl   #0x80017D6C        /* WM_HideWindow(0x82B) */
.fsae_done:
    b.w  #0x8000B36A

Hook_Scene_Switch_Helper:
    push {r0, lr}
    bl   Scene_SnapshotCurrent
    pop  {r0}
    bl   Scene_Apply
    pop  {pc}

/* ============================================================================
   CONSTANT DATA TABLES
   ============================================================================ */
.align 2
mod_id_table:
    .byte 0, 1, 2, 5, 6, 7, 8, 9, 10, 11, 0, 0
scene_default_slots:
    /* Default Scene mapping: A Tap=1(A), A Hold=4(D), B Tap=2(B), B Hold=5(E), C Tap=3(C), C Hold=6(F) */
    .byte 1, 4, 2, 5, 3, 6, 0, 0
scene_combo_list:
    /* Clean 6-item Combo list for Scene A+B / B+C: TUNER(7), Tap Tempo(8), LOOPER(5), DRUM(6), EXP1 A/B(20), None(0) */
    .byte 7, 8, 5, 6, 20, 0, 0, 0
slider_6_steps:
    /* Exact linear 0%..100% steps across emWin 0..19 slider range */
    .byte 0, 4, 8, 12, 15, 19, 0, 0

.align 2
font_5x7_AF:
    /* 'A' */
    .byte 0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11
    /* 'B' */
    .byte 0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E
    /* 'C' */
    .byte 0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E
    /* 'D' */
    .byte 0x1E, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1E
    /* 'E' */
    .byte 0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F
    /* 'F' */
    .byte 0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10

.align 2
str_scene_mode:
    .asciz "Scene Mode"
.align 2
str_scene_lbl:
    .asciz "Scene"
.align 2
str_scene_names:
    .asciz "Scene A"
    .asciz "Scene B"
    .asciz "Scene C"
    .asciz "Scene D"
    .asciz "Scene E"
    .asciz "Scene F"
.align 2
str_edit_mode_lbl:
    .asciz "Edit Mode"
.align 2
str_edit_scene_suffix:
    .asciz "Edit Scene Mode"
.align 2
str_title_preset:
    .asciz "Footswitch - Edit Preset Mode"
.align 2
str_title_stomp:
    .asciz "Footswitch - Edit Stomp Mode"
.align 2
str_title_scene:
    .asciz "Footswitch - Edit Scene Mode"
.align 2
str_tuner:
    .asciz "TUNER"
.align 2
str_tap_tempo:
    .asciz "Tap Tempo"
.align 2
str_dash:
    .asciz "---"

.align 2
QW_DrawStr:
    /* Native HD anti-aliased emWin font renderer!
       r0 = str, r1 = x, r2 = y, r3 = font_idx (5=small HD, 2=medium HD) */
    push {r4-r6, lr}
    sub  sp, #8             /* GUI_RECT { int16 x0, y0, x1, y1 } */
    mov  r4, r0             /* str */
    strh r1, [sp, #0]       /* x0 */
    strh r2, [sp, #2]       /* y0 */
    movw r5, #478
    strh r5, [sp, #4]       /* x1 */
    adds r5, r2, #32
    strh r5, [sp, #6]       /* y1 */
    mov  r0, r3
    bl   #0x80017E02        /* GetFont(font_idx) */
    bl   #0x80017F2E        /* GUI_SetFont(pFont) */
    movs r0, #2             /* GUI_TM_TRANS (100% transparent text background!) */
    movw ip, #0x12D3
    movt ip, #0x0002
    blx  ip                 /* GUI_SetTextMode(GUI_TM_TRANS) */
    mov  r0, r4             /* str */
    mov  r1, sp             /* &rect */
    movs r2, #0             /* GUI_TA_LEFT | GUI_TA_TOP */
    movs r3, #64            /* MaxNumChars */
    movw ip, #0xE8B5
    movt ip, #0x0001
    blx  ip                 /* GUI__DispStringInRect */
    add  sp, #8
    pop  {r4-r6, pc}
"""


# ==============================================================================
# CAVE 2 (0x802E2494..0x802E2D07 = 2,164 bytes, 100% German/Italian, ZERO EN/PT!)
# Quad Cortex Full-Screen Scene UI:
#   +0x00 (0x802E2494): QC_ApplySceneLayout(r0=this, r1=mode)
#   +0x04 (0x802E2498): QC_MainScreen_Paint (hooked at 0x8000D61C)
#   +0x08 (0x802E249C): QC_MainScreen_Knobs (hooked at 0x8000CDC0)
# ==============================================================================
CAVE2_ASM = r"""
.syntax unified
.thumb

    b.w QC_ApplySceneLayout      /* +0x00 (0x802E2494) */
    b.w QC_MainScreen_Paint      /* +0x04 (0x802E2498) */
    b.w QC_MainScreen_Knobs      /* +0x08 (0x802E249C) */
    b.w QC_Para_Turn             /* +0x0C (0x802E24A0) */
    b.w QC_Para_Click            /* +0x10 (0x802E24A4) */
    b.w QC_Save_Name_Hook        /* +0x14 (0x802E24A8) Save typed name to active Scene when from PARA! */
    b.w QC_Dispatch_Exit_Hook    /* +0x18 (0x802E24AC) EXIT clears PARA Scene focus cleanly! */
    b.w QC_Save_LoadName_Hook    /* +0x1C (0x802E24B0) Pre-fill SaveScreen with active Scene name when from PARA! */
    b.w QC_Save_CursorRight_Hook /* +0x20 (0x802E24B4) Cap SaveScreen cursor at 7 chars (Scene) or 11 chars (Preset)! */
    b.w QC_InitApplyStyle        /* +0x24 (0x802E24B8) Apply 1-row Scene layout inside WM_INIT_DIALOG (ZERO boot glitch!) */

/* ----------------------------------------------------------------------------
   Helper: SetWidgetRect(r0=hWin, r1=id, r2=x, r3=y, [sp]=w, [sp+4]=h)
   Actually even cleaner: read rect table {uint16 id, x, y, w, h} in a loop!
   ---------------------------------------------------------------------------- */
QC_ApplySceneLayout:
    ldr  r0, [r0, #0x68]    /* r0 = hMainWin */
QC_ApplySceneLayout_Win:
    push {r4-r7, lr}
    sub  sp, #8
    mov  r4, r0             /* r4 = hMainWin */
    mov  r5, r1             /* r5 = mode (0,1,2) */
    cmp  r5, #2
    beq  .qc_enter

    /* Leaving Scene Mode -> restore bottom knobs (0x801..0x803) & mode label (0x80B)! */
    movs r6, #0
.qc_show_knobs:
    mov  r0, r4
    movw r1, #0x801
    add  r1, r1, r6
    bl   #0x80017D12
    bl   #0x80017D80        /* WM_ShowWindow */
    adds r6, r6, #1
    cmp  r6, #3
    blo  .qc_show_knobs

    mov  r0, r4
    movw r1, #0x80B
    bl   #0x80017D12
    bl   #0x80017D80

    /* Restore original large font on 0x804 (0x80017E0C) and 0x809/0x80A (TEXT_SetFont 0x80017E3E) */
    mov  r0, r4
    movw r1, #0x804
    bl   #0x80017D12
    ldr  r1, =0x802162C0
    bl   #0x80017E0C
    mov  r0, r4
    movw r1, #0x809
    bl   #0x80017D12
    ldr  r1, =0x802162C0
    bl   #0x80017E3E
    mov  r0, r4
    movw r1, #0x80A
    bl   #0x80017D12
    ldr  r1, =0x802162C0
    bl   #0x80017E3E
    b    .qc_lay_done

.qc_enter:
    /* Entering Scene Mode -> hide bottom knobs (0x801..0x803), 0x80B, CTRL1-3 (0x810..0x812), A+B/B+C (0x81A..0x81B)! */
    adr  r6, qc_hide_list
    movs r7, #0
.qc_hide_loop:
    ldrh r1, [r6, r7]
    cmp  r1, #0
    beq  .qc_reposition
    mov  r0, r4
    bl   #0x80017D12
    bl   #0x80017D6C        /* WM_HideWindow */
    adds r7, r7, #2
    b    .qc_hide_loop

.qc_reposition:
    /* Reposition top bar widgets into a sleek single row (y=18..48):
       [10 C] [Preset Name]  [EXP] [DRUM] [VOL] [LED BPM] */
    adr  r6, qc_top_rects
    movs r7, #0
.qc_rect_loop:
    ldrh r1, [r6, #0]       /* widget id */
    cmp  r1, #0
    beq  .qc_set_fonts
    mov  r0, r4
    bl   #0x80017D12        /* r0 = hItem */
    ldrh r1, [r6, #8]       /* h */
    str  r1, [sp]
    ldrh r3, [r6, #6]       /* w */
    ldrh r2, [r6, #4]       /* y */
    ldrh r1, [r6, #2]       /* x */
    bl   #0x80017D1C        /* WM_SetWindowRect(hItem, x, y, w, h) */
    adds r6, r6, #10
    b    .qc_rect_loop

.qc_set_fonts:
    /* Use clean compact font (idx 2) on 0x804 (0x80017E0C) and 0x809/0x80A (TEXT_SetFont 0x80017E3E)! */
    movs r0, #2
    bl   #0x80017E02        /* r0 = pFont2 */
    mov  r7, r0
    mov  r0, r4
    movw r1, #0x804
    bl   #0x80017D12
    mov  r1, r7
    bl   #0x80017E0C
    mov  r0, r4
    movw r1, #0x809
    bl   #0x80017D12
    mov  r1, r7
    bl   #0x80017E3E
    mov  r0, r4
    movw r1, #0x80A
    bl   #0x80017D12
    mov  r1, r7
    bl   #0x80017E3E

.qc_lay_done:
    add  sp, #8
    pop  {r4-r7, pc}

/* ----------------------------------------------------------------------------
   QC_MainScreen_Paint (hooked at 0x8000D61C)
   When mode != 2: jumps right back to 0x8000D624 with r0 = GetDisplayStyle(mode).
   When mode == 2: paints sleek 1-row header border + 6 GIANT Quad Cortex Scene
   Cards (150x98px) with individual QC colors, 10x watermark A..F & centered name!
   ---------------------------------------------------------------------------- */
QC_MainScreen_Paint:
    bl   #0x800001EC        /* GetGlobalFSMode() */
    cmp  r0, #2
    beq  .qcp_scene
    bl   #0x8000017C        /* GetDisplayStyle(mode) */
    b.w  #0x8000D624        /* continue stock WM_PAINT! */

.qcp_scene:
    /* 1) Sleek 1-row header rounded frame (x=4..475, y=16..50, r=6, border #263348) */
    movs r0, #1
    bl   #0x80017F74
    ldr  r0, =0x00263348
    bl   #0x80017F7E
    movs r0, #6
    str  r0, [sp]
    movs r0, #4
    movs r1, #16
    movw r2, #475
    movs r3, #50
    bl   #0x80017F88

    /* 2) Draw 6 Giant Quad Cortex Scene Cards (3x2, 150x98px each, y=56..260)! */
    ldr  r0, =0x2025AFF0
    ldrb r8, [r0]           /* r8 = active scene (0..5) */
    movs r4, #0             /* r4 = scene idx i = 0..5 */

.qcp_loop:
    /* Compute col (r6 = i % 3) and row (r5 = i / 3) */
    movs r5, #0
    mov  r6, r4
    cmp  r6, #3
    blo  .qcp_rc_ok
    movs r5, #1
    subs r6, r6, #3
.qcp_rc_ok:
    movs r0, #156
    mul  r6, r6, r0
    adds r6, r6, #8         /* x0 = 8 + col * 156 */
    movs r0, #104
    mul  r5, r5, r0
    adds r5, r5, #56        /* y0 = 56 + row * 104 */

    /* Dark Studio Blue/Cyan Theme:
       Inactive: bg=#141B27, wm=#1E2B40, border=#2A3A52, text=#E2E8F0
       Active  : bg=#38BDF8, wm=#229ED9, border=#FFFFFF (3px when PARA-focus active!), text=#0A1018 */
    cmp  r4, r8
    bne  .qcp_bg_inact
    ldr  r0, =0x0038BDF8    /* Active vibrant Electric Cyan */
    b    .qcp_bg_fill
.qcp_bg_inact:
    ldr  r0, =0x00141B27    /* Inactive Dark Studio Carbon Blue */
.qcp_bg_fill:
    bl   #0x80017F7E
    movs r0, #8
    str  r0, [sp]
    mov  r0, r6
    mov  r1, r5
    adds r2, r6, #150
    adds r3, r5, #98
    bl   #0x80018118        /* GUI_FillRoundedRect(x0, y0, x0+150, y0+98, r=8) */

    /* Card border: active card has NO white border normally; white border lights up ONLY when PARA focus is ON! */
    cmp  r4, r8
    bne  .qcp_bd_inact
    ldr  r0, =0x2025AFFC    /* g_para_scene_focus */
    ldrb r0, [r0]
    cmp  r0, #0
    beq  .qcp_bd_skip       /* Normal Scene Mode: clean cyan fill, NO white border! */
    movs r0, #3             /* PARA focus ON: crisp 3px white border lights up! */
    bl   #0x80017F74
    ldr  r0, =0x00FFFFFF
    b    .qcp_bd_draw
.qcp_bd_inact:
    movs r0, #1
    bl   #0x80017F74
    ldr  r0, =0x002A3A52
.qcp_bd_draw:
    bl   #0x80017F7E
    movs r0, #8
    str  r0, [sp]
    mov  r0, r6
    mov  r1, r5
    adds r2, r6, #150
    adds r3, r5, #98
    bl   #0x80017F88
.qcp_bd_skip:

    /* Smooth Vector-Rounded Watermark Letter (A..F = 48x68px centered at x0+51, y0+15, ZERO pixel art!)
       Uses compact stroke descriptors: {uint8 is_bg, x, y, w, h, r} with GUI_FillRoundedRect! */
    /* Native 60px HD Anti-Aliased Watermark Letter A..F (0x802D98A4 - exact same HD font family!) */
    cmp  r4, r8
    bne  .vec_wm_inact
    ldr  r0, =0x00229ED9    /* Deep Cyan watermark on active card */
    b    .vec_set_col
.vec_wm_inact:
    ldr  r0, =0x001F2E44    /* Subtle Steel Blue watermark on inactive card */
.vec_set_col:
    bl   #0x80017F7E
    sub  sp, #12            /* [sp+0..7] = GUI_RECT, [sp+8..11] = "A\0" */
    strh r6, [sp, #0]
    strh r5, [sp, #2]
    adds r0, r6, #150
    strh r0, [sp, #4]
    adds r0, r5, #98
    strh r0, [sp, #6]
    adds r0, r4, #0x41      /* 'A' + r4 */
    strb r0, [sp, #8]
    movs r0, #0
    strb r0, [sp, #9]
    ldr  r0, =0x80280000    /* Custom 76px 2.55x native HD AA4 font (A..F upscaled from 0x802162C0!) */
    bl   #0x80017F2E        /* GUI_SetFont */
    movs r0, #2             /* GUI_TM_TRANS */
    movw ip, #0x12D3
    movt ip, #0x0002
    blx  ip                 /* GUI_SetTextMode(GUI_TM_TRANS) */
    adds r0, sp, #8         /* "A".."F" */
    mov  r1, sp             /* &card_rect */
    movs r2, #0x0E          /* GUI_TA_HCENTER | GUI_TA_VCENTER */
    movs r3, #2
    movw ip, #0xE8B5
    movt ip, #0x0001
    blx  ip                 /* GUI__DispStringInRect */
    add  sp, #12

    /* Foreground Centered Scene Name (2x crisp font = 10x14px/char, 12px pitch)!
       Active = Black #0A1018, Inactive = Ice White #E2E8F0 */
    cmp  r4, r8
    bne  .qcp_txt_white
    ldr  r0, =0x000A1018
    b    .qcp_txt_col
.qcp_txt_white:
    ldr  r0, =0x00E2E8F0
.qcp_txt_col:
    bl   #0x80017F7E

    /* Resolve Scene Name from V2_CACHE_RAM (0x81DF0000):
       Header magic == "SCV2" (0x32564353), slot = 0x81DF0010 + r4*652, flags bit 0 == custom name! */
    ldr  r0, =0x81DF0000
    ldr  r1, [r0, #0]
    ldr  r2, =0x32564353    /* "SCV2" */
    cmp  r1, r2
    bne  .qcp_def_name
    movw r1, #652
    mul  r1, r4, r1
    adds r0, r0, #16
    add  r0, r0, r1         /* r0 = &V2_Slot[r4] */
    ldrb r1, [r0, #6]       /* flags */
    tst  r1, #1
    beq  .qcp_def_name
    adds r7, r0, #8         /* r7 = slot.name[8] */
    ldrb r0, [r7]
    cmp  r0, #0x20
    blo  .qcp_def_name
    cmp  r0, #0x7E
    bhi  .qcp_def_name
    b    .qcp_have_name
.qcp_def_name:
    adr  r7, qc_default_names
    add  r7, r7, r4, lsl #3
.qcp_have_name:
    /* Draw centered Scene Name using NATIVE HD anti-aliased emWin font (GetFont(2))! */
    sub  sp, #8             /* GUI_RECT { x0, y0, x1, y1 } */
    strh r6, [sp, #0]
    strh r5, [sp, #2]
    adds r0, r6, #150
    strh r0, [sp, #4]
    adds r0, r5, #98
    strh r0, [sp, #6]
    movs r0, #2
    bl   #0x80017E02        /* GetFont(2) = crisp HD font */
    bl   #0x80017F2E        /* GUI_SetFont */
    movs r0, #2             /* GUI_TM_TRANS (100% transparent text background!) */
    movw ip, #0x12D3
    movt ip, #0x0002
    blx  ip                 /* GUI_SetTextMode(GUI_TM_TRANS) */
    mov  r0, r7             /* Scene name str */
    mov  r1, sp             /* &card_rect */
    movs r2, #0x0E          /* GUI_TA_HCENTER | GUI_TA_VCENTER */
    movs r3, #16
    movw ip, #0xE8B5
    movt ip, #0x0001
    blx  ip                 /* GUI__DispStringInRect */
    add  sp, #8

    adds r4, r4, #1
    cmp  r4, #6
    blo  .qcp_loop

    /* Exit WM_PAINT cleanly! */
    add  sp, #8
    vpop {d8}
    pop.w {r4, r5, r6, r7, r8, sb, sl, pc}

/* ----------------------------------------------------------------------------
   QC_MainScreen_Knobs (hooked at 0x8000CDC0)
   In Scene Mode (mode == 2):
     - Knob 1 (id=1): Switch Scene A..F (0..5)
     - Knob 2 (id=2): Rename active Scene (SCENE A..F / CLEAN / CRUNCH / DRIVE / LEAD / SOLO / ...)
     - Knob 3 (id=3): Adjust Preset VOL of active Scene (0..100)
   In Preset/Stomp Mode: falls through to original 0x8000CDC8!
   ---------------------------------------------------------------------------- */
QC_MainScreen_Knobs:
    push {r4, r5, r6, lr}
    mov  r4, r1             /* r4 = event ptr */
    vpush {d8}
    push {r0}
    bl   #0x800001EC        /* GetGlobalFSMode() */
    cmp  r0, #2
    pop  {r0}
    bne  .qck_orig

    ldrb r5, [r4, #1]       /* knob id: 1, 2, 3 */
    ldr  r6, [r4, #4]       /* delta */
    cmp  r6, #0
    beq  .qck_ret

    cmp  r5, #3
    beq  .qck_vol
    b    .qck_ret

.qck_vol:
    /* Knob 3: Adjust Preset VOL (0..100) + update active Scene slot! */
    ldr  r1, =0x2025A772
    ldrh r0, [r1]
    adds r0, r0, r6
    cmp  r0, #0
    it   lt
    movlt r0, #0
    cmp  r0, #100
    it   gt
    movgt r0, #100
    push {r0}
    bl   #0x80000314        /* SetPresetVol(vol) */
    pop  {r0}
    ldr  r1, =0x2025AFF0
    ldrb r2, [r1]
    cmp  r2, #6
    it   hs
    movhs r2, #0
    ldr  r3, =0x2025A898
    add  r3, r3, r2, lsl #2
    strb r0, [r3, #2]       /* save vol in active scene slot */

.qck_ret:
    movs r0, #0
    vpop {d8}
    pop  {r4, r5, r6, pc}

.qck_orig:
    mov  r1, r4
    b.w  #0x8000CDC8

/* ----------------------------------------------------------------------------
   QC_Para_Turn (0x8000CD16) & QC_Para_Click (0x8000CF7C)
   In Scene Mode (mode == 2):
     - 1st PARA Click -> enter Scene Selection Focus (0x2025AFF5 = 1, thick 3px border!)
     - Turning PARA while focused -> switch Scene A..F live (hard stop 0..5!)
     - 2nd PARA Click -> clear focus & open individual Scene Chain Screen!
   ---------------------------------------------------------------------------- */
QC_Para_Turn:
    push {r4, lr}
    mov  r4, r1             /* event ptr */
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qcpt_orig
    ldr  r2, =0x2025AFFC    /* g_para_scene_focus */
    ldrb r2, [r2]
    cmp  r2, #0
    beq  .qcpt_orig
    ldr  r1, =0x2025AFF0
    ldrb r0, [r1]           /* cur scene 0..5 */
    ldr  r3, [r4, #4]       /* delta */
    cmp  r3, #0
    bgt  .qcpt_inc
    blt  .qcpt_dec
    movs r0, #0
    pop  {r4, pc}
.qcpt_inc:
    cmp  r0, #5
    bhs  .qcpt_done
    adds r0, r0, #1
    b    .qcpt_apply
.qcpt_dec:
    cmp  r0, #0
    beq  .qcpt_done
    subs r0, r0, #1
.qcpt_apply:
    bl   #0x802E3A60        /* CAVE1 +0x60: Hook_Scene_Switch_Helper(r0=scene) */
.qcpt_done:
    movs r0, #0
    pop  {r4, pc}
.qcpt_orig:
    bl   #0x800002AC        /* original GetCurPresetIdx() */
    b.w  #0x8000CD1E

QC_Para_Click:
    push {r4, lr}
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qcpc_open_chain
    ldr  r1, =0x2025AFFC    /* g_para_scene_focus */
    ldrb r2, [r1]
    cmp  r2, #0
    bne  .qcpc_clear_and_open
    /* 1st Click -> activate PARA Scene Selection Focus + INSTANT white border repaint! */
    movs r2, #1
    strb r2, [r1]
    ldr  r1, =0x2025AFF8    /* g_last_hmain */
    ldr  r0, [r1]
    cmp  r0, #0
    beq  .qcpc_ret0
    bl   #0x80017D44        /* WM_InvalidateWindow(hMainWin) -> instant 3px white border! */
.qcpc_ret0:
    movs r0, #0
    pop  {r4, pc}
.qcpc_clear_and_open:
    movs r2, #2
    strb r2, [r1]           /* state = 2: inside Chain Screen -> EXIT works in Chain and restores white border on return! */
.qcpc_open_chain:
    movs r1, #0
    movs r0, #2
    bl   #0x80013CE2        /* open Chain Screen! */
    movs r0, #0
    pop  {r4, pc}

/* ----------------------------------------------------------------------------
   QC_Save_Name_Hook (called at 0x80012BD2 & 0x80012C0E instead of 0x8000048C!)
   r0 = preset_idx, r1 = typed_name_ptr.
   If opened from inside Chain Screen (PARA) in Scene Mode (0x2025AFFD == 1):
     - Copies up to 7 typed chars into 0x2025A8B0 + g_cur_scene*8!
     - Marks slot.name_id = 0xFF and snapshots current Scene blocks/vol!
     - Preserves original Preset Name (0x2025A75E) when saving to Flash!
   Otherwise: normal Preset Save!
   ---------------------------------------------------------------------------- */
QC_Save_Name_Hook:
    push {r4-r7, lr}
    mov  r4, r0             /* preset_idx */
    mov  r5, r1             /* typed_name_ptr */
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qcs_normal

    /* Scene Mode: ALWAYS ensure V2 cache loaded & snapshot active scene! */
    bl   #0x802E0FE4        /* V2_SnapshotCurrent */

    ldr  r0, =0x2025AFFD    /* g_save_is_scene_rename */
    ldrb r1, [r0]
    cmp  r1, #1
    bne  .qcs_save_preset_v2
    movs r1, #0
    strb r1, [r0]

    /* Target Scene to rename = qw_item - 1 (0..5) from Folder-Tree (0x2025AFD5)! */
    ldr  r0, =0x2025AFD5
    ldrb r6, [r0]
    cmp  r6, #1
    it   lo
    movlo r6, #1
    subs r6, r6, #1
    cmp  r6, #6
    it   hs
    movhs r6, #0

    /* Write typed name (up to 7 chars, exact case) into V2_Slot[r6].name & set flags |= 1 */
    ldr  r0, =0x81DF0010
    movw r1, #652
    mul  r1, r6, r1
    add  r0, r0, r1
    ldrb r1, [r0, #6]
    orr  r1, r1, #1         /* bit 0 = custom name */
    strb r1, [r0, #6]
    adds r7, r0, #8
    movs r2, #0
.qcs_cpy:
    ldrb r3, [r5, r2]
    cmp  r3, #0
    beq  .qcs_cpy_end
    strb r3, [r7, r2]
    adds r2, r2, #1
    cmp  r2, #7
    blo  .qcs_cpy
.qcs_cpy_end:
    movs r3, #0
    strb r3, [r7, r2]

    /* Commit ALL 6 V2 scenes to NOR Flash (4KB sector) + save stock preset preserving Preset Name! */
    mov  r0, r4
    bl   #0x802E0FEC        /* V2_SaveToFlash(preset_idx) */
    mov  r0, r4
    ldr  r1, =0x2025A75E
    bl   #0x8000048C
    pop  {r4-r7, pc}

.qcs_save_preset_v2:
    /* Saving Preset (qw_item == 0): commit ALL 6 V2 scenes to NOR Flash + save new Preset Name! */
    mov  r0, r4
    bl   #0x802E0FEC        /* V2_SaveToFlash(preset_idx) */
.qcs_normal:
    mov  r0, r4
    mov  r1, r5
    bl   #0x8000048C
    pop  {r4-r7, pc}

/* ----------------------------------------------------------------------------
   QC_Dispatch_Exit_Hook (at 0x80013C36, real UI event loop):
   [sp] = event_key popped from queue.
   If EXIT button is clicked (event_key == 0x00030D02) while g_para_scene_focus != 0:
     clear g_para_scene_focus = 0, invalidate Main Screen (white border turns OFF!),
     and jump to 0x80013C90 (next event in queue)!
   ---------------------------------------------------------------------------- */
QC_Dispatch_Exit_Hook:
    ldr  r0, [sp]
    ldr  r1, =0x00030D02    /* type=2, id=13 (EXIT), sub=3 (CLICK) */
    cmp  r0, r1
    bne  .qde_stock
    ldr  r1, =0x2025AFFC    /* g_para_scene_focus */
    ldrb r2, [r1]
    cmp  r2, #1             /* ONLY intercept EXIT on Main Screen when focus == 1 (never inside Chain == 2)! */
    bne  .qde_stock
    movs r2, #0
    strb r2, [r1]
    ldr  r1, =0x2025AFF8    /* g_last_hmain */
    ldr  r0, [r1]
    cmp  r0, #0
    beq  .qde_swallow
    bl   #0x80017D44        /* WM_InvalidateWindow(hMainWin) */
.qde_swallow:
    b.w  #0x80013C90        /* event consumed -> continue UI loop */
.qde_stock:
    ldr  r5, =0x802EB2B4
    mov  r4, sp
    ldrb r0, [r6, #2]
    b.w  #0x80013C3C

/* ----------------------------------------------------------------------------
   QC_Save_LoadName_Hook (called at 0x80012AF2 instead of 0x80000300):
   r0 = preset_idx, r1 = dst_buf, r2 = max_len.
   If opened from Chain Screen (g_save_is_scene_rename == 1):
     pre-fill dst_buf with the active Scene's current name (custom or "SCENE A..F")!
   Otherwise: normal GetPresetName(r0, r1, r2)!
   ---------------------------------------------------------------------------- */
QC_Save_LoadName_Hook:
    push {r4-r6, lr}
    mov  r4, r0
    mov  r5, r1
    mov  r6, r2
    ldr  r0, =0x2025AFFD    /* g_save_is_scene_rename */
    ldrb r0, [r0]
    cmp  r0, #1
    bne  .qsl_preset
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qsl_preset
    /* Load target scene (0..5) from Folder-Tree qw_item - 1 (0x2025AFD5) */
    ldr  r0, =0x2025AFD5
    ldrb r0, [r0]
    cmp  r0, #1
    it   lo
    movlo r0, #1
    subs r0, r0, #1
    cmp  r0, #6
    it   hs
    movhs r0, #0
    /* Check custom name in V2_CACHE_RAM (0x81DF0000) */
    ldr  r1, =0x81DF0000
    ldr  r2, [r1, #0]
    ldr  r3, =0x32564353
    cmp  r2, r3
    bne  .qsl_default
    movw r2, #652
    mul  r2, r0, r2
    adds r1, r1, #16
    add  r1, r1, r2
    ldrb r2, [r1, #6]
    tst  r2, #1
    beq  .qsl_default
    adds r1, r1, #8
    ldrb r2, [r1]
    cmp  r2, #0x20
    blo  .qsl_default
    cmp  r2, #0x7E
    bhi  .qsl_default
    /* Copy up to 7 bytes + NUL from custom scene_names[s] */
    movs r2, #0
.qsl_cpy:
    ldrb r3, [r1, r2]
    strb r3, [r5, r2]
    cmp  r3, #0
    beq  .qsl_done
    adds r2, r2, #1
    cmp  r2, #7
    blo  .qsl_cpy
    movs r3, #0
    strb r3, [r5, r2]
.qsl_done:
    pop  {r4-r6, pc}
.qsl_default:
    /* Write "Scene A".."Scene F" + NUL directly into r5 */
    ldr  r2, =0x6E656353    /* "Scen" */
    str  r2, [r5, #0]
    movw r2, #0x2065        /* "e " */
    strh r2, [r5, #4]
    adds r2, r0, #0x41      /* 'A' + target_scene */
    strb r2, [r5, #6]
    movs r2, #0
    strb r2, [r5, #7]
    pop  {r4-r6, pc}
.qsl_preset:
    mov  r0, r4
    mov  r1, r5
    mov  r2, r6
    bl   #0x80000300
    pop  {r4-r6, pc}

/* ----------------------------------------------------------------------------
   QC_Save_CursorRight_Hook (at 0x80012CA6):
   Cap cursor right at index 6 (7 chars max, e.g. VIBRATO) when renaming a Scene,
   or index 10 (11 chars max) when saving a Preset!
   ---------------------------------------------------------------------------- */
QC_Save_CursorRight_Hook:
    ldrb r0, [r4, #0x71]
    ldr  r1, =0x2025AFFD    /* g_save_is_scene_rename */
    ldrb r1, [r1]
    cmp  r1, #1
    ite  eq
    moveq r2, #6            /* Scene name: 7 chars max (0..6) */
    movne r2, #10           /* Preset name: 11 chars max (0..10) */
    cmp  r0, r2
    ite  lo
    addlo r0, r0, #1
    movhs r0, r2
    strb r0, [r4, #0x71]
    b.w  #0x80012CBC

/* ----------------------------------------------------------------------------
   QC_InitApplyStyle (called at 0x8000D59C inside MainScreen WM_INIT_DIALOG):
   100% emWin-legal (before WM_PAINT starts!) -> ZERO 30ms boot/return glitch
   and ZERO GUI_ALLOC heap corruption!
   ---------------------------------------------------------------------------- */
QC_InitApplyStyle:
    push {r4, lr}
    mov  r4, r0             /* r4 = hMainWin */
    bl   #0x8000C77A        /* stock ApplyMainScreenStyle(hMainWin, style) */
    bl   #0x800001EC        /* GetGlobalFSMode() */
    cmp  r0, #2
    bne  .qias_done
    ldr  r0, =0x2025AFF2
    movs r1, #2
    strb r1, [r0]           /* g_last_mode_resized = 2 */
    ldr  r0, =0x2025AFF8
    str  r4, [r0]           /* g_last_hmain = hMainWin */
    mov  r0, r4
    movs r1, #2
    bl   QC_ApplySceneLayout_Win
.qias_done:
    pop  {r4, pc}

/* ============================================================================
   CAVE 2 DATA TABLES (Rects, Quad Cortex Palette, Names, 5x7 A-Z Font)
   ============================================================================ */
.align 2
qc_font_widgets:
    .hword 0x804, 0x809, 0x80A, 0
qc_hide_list:
    .hword 0x801, 0x802, 0x803, 0x80B, 0x810, 0x811, 0x812, 0x81A, 0x81B, 0
qc_top_rects:
    /* {id, x, y, w, h} for sleek 1-row top bar with 4 icons side-by-side! */
    .hword 0x809,  12, 18,  34, 30   /* Preset Num ("01") - clean 8px margin from left border */
    .hword 0x80A,  44, 18,  24, 30   /* Preset Letter ("C") */
    .hword 0x804,  68, 18, 188, 30   /* Preset Name ("Vibe Back*") */
    .hword 0x806, 258, 20,  50, 26   /* EXP A */
    .hword 0x805, 310, 20,  50, 26   /* DRUM */
    .hword 0x807, 362, 20,  52, 26   /* VOL */
    .hword 0x808, 416, 20,  56, 26   /* BPM LED + 120 */
    .hword 0

.align 2
qc_wm_font_2x:
    /* Exact 36-byte clone of native HD font 0x802162C0 (40px, 0x20..0x7E) with XMag=2, YMag=2 -> 80px tall! */
    .word 0x0001C8DD, 0x0001CA63, 0x0001CA9F, 0x0001CAA5, 0x00000000, 0x00000000
    .byte 0x28, 0x28, 0x02, 0x02
    .word 0x802162B4
    .byte 0x1F, 0x14, 0x1B, 0x00

.align 2
qc_vec_offsets:
    /* Byte offsets into qc_vec_strokes for A, B, C, D, E, F (each stroke = 6 bytes + 1 end byte) */
    .byte 0, 25, 62, 87, 106, 131, 0, 0
qc_vec_strokes:
    /* {cmd(1=wm, 2=bg_cutout, 0=end), dx, dy, w, h, radius} in 48x68 box! */
    /* A (offset 0, 4 strokes = 25B): rounded arch + bg hole + crossbar */
    .byte 1,  0,  0, 48, 68, 18
    .byte 2, 11, 11, 26, 20,  9
    .byte 2, 11, 41, 26, 28,  0
    .byte 1, 10, 31, 28, 10,  4
    .byte 0
    /* B (offset 25, 6 strokes = 37B): spine + top/bot rounded bowls + 2 cutouts */
    .byte 1,  0,  0, 46, 38, 16
    .byte 1,  0, 30, 48, 38, 16
    .byte 1,  0,  0, 14, 68,  5
    .byte 2, 11, 10, 24, 17,  7
    .byte 2, 11, 41, 26, 17,  7
    .byte 1,  0, 29, 38, 10,  4
    .byte 0
    /* C (offset 62, 4 strokes = 25B): rounded outer O + inner cutout + right opening */
    .byte 1,  0,  0, 48, 68, 20
    .byte 2, 11, 11, 26, 46, 11
    .byte 2, 28, 20, 22, 28,  0
    .byte 1, 36, 12, 11,  9,  4
    .byte 0
    /* D (offset 87, 3 strokes = 19B): left spine + rounded right bowl + cutout */
    .byte 1,  0,  0, 48, 68, 22
    .byte 1,  0,  0, 16, 68,  5
    .byte 2, 11, 11, 25, 46, 13
    .byte 0
    /* E (offset 106, 4 strokes = 25B): spine + 3 smooth rounded bars */
    .byte 1,  0,  0, 12, 68,  5
    .byte 1,  0,  0, 46, 11,  5
    .byte 1,  0, 28, 38, 11,  5
    .byte 1,  0, 57, 46, 11,  5
    .byte 0
    /* F (offset 131, 3 strokes = 19B): spine + 2 smooth rounded bars */
    .byte 1,  0,  0, 12, 68,  5
    .byte 1,  0,  0, 46, 11,  5
    .byte 1,  0, 28, 38, 11,  5
    .byte 0

.align 2
qc_default_names:
    .asciz "SCENE A"
    .asciz "SCENE B"
    .asciz "SCENE C"
    .asciz "SCENE D"
    .asciz "SCENE E"
    .asciz "SCENE F"

.align 2
qc_font_AZ09:
    /* Compact 5x7 uppercase A..Z + digits 0..9 bitmap font (36 * 7 = 252 bytes) */
    .byte 0x0E,0x11,0x11,0x1F,0x11,0x11,0x11 /* A */
    .byte 0x1E,0x11,0x11,0x1E,0x11,0x11,0x1E /* B */
    .byte 0x0E,0x11,0x10,0x10,0x10,0x11,0x0E /* C */
    .byte 0x1E,0x11,0x11,0x11,0x11,0x11,0x1E /* D */
    .byte 0x1F,0x10,0x10,0x1E,0x10,0x10,0x1F /* E */
    .byte 0x1F,0x10,0x10,0x1E,0x10,0x10,0x10 /* F */
    .byte 0x0E,0x11,0x10,0x17,0x11,0x11,0x0F /* G */
    .byte 0x11,0x11,0x11,0x1F,0x11,0x11,0x11 /* H */
    .byte 0x0E,0x04,0x04,0x04,0x04,0x04,0x0E /* I */
    .byte 0x07,0x02,0x02,0x02,0x12,0x12,0x0C /* J */
    .byte 0x11,0x12,0x14,0x18,0x14,0x12,0x11 /* K */
    .byte 0x10,0x10,0x10,0x10,0x10,0x10,0x1F /* L */
    .byte 0x11,0x1B,0x15,0x15,0x11,0x11,0x11 /* M */
    .byte 0x11,0x19,0x15,0x13,0x11,0x11,0x11 /* N */
    .byte 0x0E,0x11,0x11,0x11,0x11,0x11,0x0E /* O */
    .byte 0x1E,0x11,0x11,0x1E,0x10,0x10,0x10 /* P */
    .byte 0x0E,0x11,0x11,0x11,0x15,0x12,0x0D /* Q */
    .byte 0x1E,0x11,0x11,0x1E,0x14,0x12,0x11 /* R */
    .byte 0x0F,0x10,0x10,0x0E,0x01,0x01,0x1E /* S */
    .byte 0x1F,0x04,0x04,0x04,0x04,0x04,0x04 /* T */
    .byte 0x11,0x11,0x11,0x11,0x11,0x11,0x0E /* U */
    .byte 0x11,0x11,0x11,0x11,0x11,0x0A,0x04 /* V */
    .byte 0x11,0x11,0x11,0x15,0x15,0x1B,0x11 /* W */
    .byte 0x11,0x11,0x0A,0x04,0x0A,0x11,0x11 /* X */
    .byte 0x11,0x11,0x0A,0x04,0x04,0x04,0x04 /* Y */
    .byte 0x1F,0x01,0x02,0x04,0x08,0x10,0x1F /* Z */
    .byte 0x0E,0x11,0x13,0x15,0x19,0x11,0x0E /* 0 */
    .byte 0x04,0x0C,0x04,0x04,0x04,0x04,0x0E /* 1 */
    .byte 0x0E,0x11,0x01,0x06,0x08,0x10,0x1F /* 2 */
    .byte 0x1E,0x01,0x01,0x0E,0x01,0x01,0x1E /* 3 */
    .byte 0x02,0x06,0x0A,0x12,0x1F,0x02,0x02 /* 4 */
    .byte 0x1F,0x10,0x1E,0x01,0x01,0x11,0x0E /* 5 */
    .byte 0x06,0x08,0x10,0x1E,0x11,0x11,0x0E /* 6 */
    .byte 0x1F,0x01,0x02,0x04,0x08,0x08,0x08 /* 7 */
    .byte 0x0E,0x11,0x11,0x0E,0x11,0x11,0x0E /* 8 */
    .byte 0x0E,0x11,0x11,0x0F,0x01,0x02,0x0C /* 9 */
"""


# ==============================================================================
# CAVE 3 (0x802E0FC4..0x802E17BF, 2,044 bytes — 100% Simplified Chinese):
# Scene Mode SaveScreen: Stock Matribox II Right Keyboard & Knobs 1/2/3 +
# Custom Left Folder-Tree (Preset + indented Scenes A..F)!
# Preset Mode & Stomp Mode remain 100% stock untouched!
# ==============================================================================
CAVE3_ASM = r"""
.syntax unified
.thumb

    b.w QW_InitDialog       /* +0x00 hooked at 0x800131A6 */
    b.w QW_Paint            /* +0x04 hooked at 0x800135FA (after stock frame & divider!) */
    b.w QW_ParaTurn         /* +0x08 table ptr 0x800C3BA4 */
    b.w QW_ParaClick        /* +0x0C table ptr 0x800C3BF4 */
    b.w QW_SaveClick        /* +0x10 table ptr 0x800C3BFC */
    b.w QW_ExitClick        /* +0x14 table ptr 0x800C3C1C */
    b.w QW_HideListbox      /* +0x18 hooked at 0x800135CA (hide ONLY stock left LISTBOX 0x85D!) */
    b.w V2_EnsureLoaded     /* +0x1C (0x802E0FE0) */
    b.w V2_SnapshotCurrent  /* +0x20 (0x802E0FE4) */
    b.w V2_ApplyScene       /* +0x24 (0x802E0FE8) */
    b.w V2_SaveToFlash      /* +0x28 (0x802E0FEC) */
    b.w V2_InvalidateAndLoad/* +0x2C (0x802E0FF0) */
    b.w PS_OnEnter_HideCtrl /* +0x30 (0x802E0FF4) hooked at 0x8000AD04 */
    b.w PS_ParaTurn_NoCtrl  /* +0x34 (0x802E0FF8) table ptr 0x800C1AAC */

/* ----------------------------------------------------------------------------
   Helper: QW_GetSceneName(r0=scene_idx 0..5, r1=dst_buf) -> returns r0=len
   ---------------------------------------------------------------------------- */
QW_GetSceneName:
    push {r4-r5, lr}
    mov  r4, r0
    mov  r5, r1
    ldr  r1, =0x81DF0000
    ldr  r2, [r1, #0]
    ldr  r3, =0x32564353
    cmp  r2, r3
    bne  .qgs_def
    movw r2, #652
    mul  r2, r4, r2
    adds r1, r1, #16
    add  r1, r1, r2
    ldrb r2, [r1, #6]
    tst  r2, #1
    beq  .qgs_def
    adds r1, r1, #8
    ldrb r2, [r1]
    cmp  r2, #0x20
    blo  .qgs_def
    cmp  r2, #0x7E
    bhi  .qgs_def
    movs r0, #0
.qgs_cpy:
    ldrb r3, [r1, r0]
    cmp  r3, #0
    beq  .qgs_end
    strb r3, [r5, r0]
    adds r0, r0, #1
    cmp  r0, #7
    blo  .qgs_cpy
.qgs_end:
    movs r3, #0
    strb r3, [r5, r0]
    pop  {r4-r5, pc}
.qgs_def:
    ldr  r2, =0x6E656353    /* "Scen" */
    str  r2, [r5, #0]
    movw r2, #0x2065        /* "e " */
    strh r2, [r5, #4]
    adds r2, r4, #0x41
    strb r2, [r5, #6]
    movs r2, #0
    strb r2, [r5, #7]
    movs r0, #7
    pop  {r4-r5, pc}

/* ----------------------------------------------------------------------------
   QW_InitDialog (hooked at 0x800131A6 inside SaveScreen WM_INIT_DIALOG):
   Preserves PARA white border (1 -> 2), stores hSaveWin & initial Folder-Tree
   selection, then ALWAYS runs the full stock SaveScreen WM_INIT_DIALOG!
   ---------------------------------------------------------------------------- */
QW_InitDialog:
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qwi_stock
    ldr  r0, =0x2025AFF8
    movs r1, #0
    str  r1, [r0]           /* g_last_hmain = 0 (never touch freed hMainWin!) */
    ldrb r1, [r0, #4]
    cmp  r1, #1
    it   eq
    moveq r1, #2
    strb r1, [r0, #4]       /* preserve PARA white border: 1 -> 2 -> 1 on return! */

    ldr  r5, [r4, #4]       /* r5 = hSaveWin */
    ldr  r0, =0x2025AFD0
    str  r5, [r0]           /* hSaveWin */
    movs r1, #0
    strb r1, [r0, #4]       /* qw_in_edit = 0 (Folder-Tree active) */
    ldr  r2, =0x2025AFFD    /* g_save_is_scene_rename */
    ldrb r3, [r2]
    cmp  r3, #1
    bne  .qwi_set_item
    ldr  r3, =0x2025AFF0    /* g_cur_scene */
    ldrb r1, [r3]
    cmp  r1, #6
    it   hs
    movhs r1, #0
    adds r1, r1, #1         /* 1..6 = Scene A..F */
.qwi_set_item:
    strb r1, [r0, #5]       /* qw_item (0=Preset, 1..6=Scene A..F) */
    cmp  r1, #0
    ite  eq
    moveq r3, #0
    movne r3, #1
    strb r3, [r2]           /* sync g_save_is_scene_rename */
.qwi_stock:
    ldr  r5, [r4, #4]
    movs r0, #5
    bl   #0x800050C8
    b.w  #0x800131AE        /* run full stock SaveScreen WM_INIT_DIALOG! */

/* ----------------------------------------------------------------------------
   QW_HideListbox (called at 0x800135CA replacing 0x80018136):
   Runs original #0x80018136(r5, 2), then hides ONLY stock left LISTBOX (0x85D)
   when in Scene Mode so our Folder-Tree paints cleanly in its place!
   ---------------------------------------------------------------------------- */
QW_HideListbox:
    push {r4, lr}
    mov  r4, r0             /* r4 = hListbox (0x85D) */
    bl   #0x80018136        /* original call */
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qhl_done
    mov  r0, r4
    bl   #0x80017D6C        /* WM_HideWindow(0x85D) */
.qhl_done:
    pop  {r4, pc}

/* ----------------------------------------------------------------------------
   QW_Paint (called at 0x800135FA replacing 0x800181D6):
   Draws the stock vertical divider (x=138), then in Scene Mode paints our
   7-row Folder-Tree (Preset + indented Scenes A..F) in x=10..134, y=38..197!
   ---------------------------------------------------------------------------- */
QW_Paint:
    push {r4-r8, lr}
    sub  sp, #28            /* [sp+0]=radius arg, [sp+4..27]=tmp string buf (24B) */
    bl   #0x800181D6        /* draw stock vertical divider at x=138! */
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qwp_done

    ldr  r8, =0x2025AFD0
    movs r4, #0             /* i = 0..6 */
.qwp_loop:
    movs r5, #23
    mul  r5, r4, r5
    adds r5, r5, #38        /* y0 = 38 + i * 23 (fits 7 rows in y=38..198!) */

    ldrb r0, [r8, #5]       /* qw_item */
    cmp  r4, r0
    bne  .qwp_unsel
    ldrb r1, [r8, #4]       /* qw_in_edit: 0=Folder-Tree, 1=Right Keyboard */
    cmp  r1, #0
    bne  .qwp_sel_edit
    /* Active in Folder-Tree: solid stock Electric Cyan pill! */
    ldr  r0, =0x0038BDF8
    bl   #0x80017F7E
    movs r0, #4
    str  r0, [sp]
    movs r0, #10
    mov  r1, r5
    movs r2, #134
    adds r3, r5, #21
    bl   #0x80018118        /* GUI_FillRoundedRect */
    ldr  r0, =0x000A1018    /* crisp black text on cyan pill */
    b    .qwp_txt_col
.qwp_sel_edit:
    /* Editing on right side: sleek cyan outline on active Folder-Tree item! */
    movs r0, #1
    bl   #0x80017F74
    ldr  r0, =0x0038BDF8
    bl   #0x80017F7E
    movs r0, #4
    str  r0, [sp]
    movs r0, #10
    mov  r1, r5
    movs r2, #134
    adds r3, r5, #21
    bl   #0x80017F88        /* GUI_DrawRoundedRect */
    ldr  r0, =0x0038BDF8    /* cyan text */
    b    .qwp_txt_col
.qwp_unsel:
    ldr  r0, =0x00E2E8F0    /* clean white/light text matching stock */
.qwp_txt_col:
    bl   #0x80017F7E

    cmp  r4, #0
    bne  .qwp_scene_row
    /* Row 0: Current Preset "01-C Name" */
    bl   #0x800002AC        /* r0 = preset_idx */
    movs r1, #3
    udiv r2, r0, r1         /* bank = idx / 3 */
    mls  r3, r2, r1, r0     /* letter = idx % 3 */
    adds r2, r2, #1         /* 1..66 */
    movs r1, #10
    udiv r6, r2, r1
    mls  r7, r6, r1, r2
    adds r6, r6, #0x30
    adds r7, r7, #0x30
    adds r0, sp, #4
    strb r6, [r0, #0]
    strb r7, [r0, #1]
    movs r1, #0x2D          /* '-' */
    strb r1, [r0, #2]
    adds r3, r3, #0x41      /* 'A'..'C' */
    strb r3, [r0, #3]
    movs r1, #0x20          /* ' ' */
    strb r1, [r0, #4]
    ldr  r1, =0x2025A75E    /* preset name */
    movs r2, #0
.qwp_pcpy:
    ldrb r3, [r1, r2]
    cmp  r3, #0
    beq  .qwp_pend
    strb r3, [r0, #5]
    adds r0, r0, #1
    adds r2, r2, #1
    cmp  r2, #8             /* fit neatly inside 124px left column */
    blo  .qwp_pcpy
.qwp_pend:
    movs r3, #0
    strb r3, [r0, #5]
    adds r0, sp, #4
    movs r1, #14
    adds r2, r5, #2
    movs r3, #5             /* native HD GetFont(5) */
    bl   #0x802E3A64
    b    .qwp_next

.qwp_scene_row:
    /* Rows 1..6: indented "A: SceneName" .. "F: SceneName" */
    adds r6, sp, #4
    adds r0, r4, #0x40      /* 'A'..'F' */
    strb r0, [r6, #0]
    movs r0, #0x3A          /* ':' */
    strb r0, [r6, #1]
    movs r0, #0x20          /* ' ' */
    strb r0, [r6, #2]
    subs r0, r4, #1
    adds r1, r6, #3
    bl   QW_GetSceneName
    mov  r0, r6
    movs r1, #22            /* indented under Preset! */
    adds r2, r5, #2
    movs r3, #5             /* native HD GetFont(5) */
    bl   #0x802E3A64

.qwp_next:
    adds r4, r4, #1
    cmp  r4, #7
    blo  .qwp_loop

.qwp_done:
    add  sp, #28
    pop  {r4-r8, pc}

/* ----------------------------------------------------------------------------
   QW_ParaTurn (table ptr 0x800C3BA4):
   In Scene Mode when state == 0 (Folder-Tree): scrolls Preset + Scenes A..F!
   When state >= 1 (editing name on right): runs 100% stock PARA turn!
   ---------------------------------------------------------------------------- */
QW_ParaTurn:
    push {r4-r6, lr}
    mov  r4, r0             /* r4 = SaveScreen obj */
    mov  r5, r1             /* r5 = event ptr */
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qwpt_stock
    ldrb r0, [r4, #0x70]    /* stock state: 0=left list, >=1=right keyboard */
    cmp  r0, #0
    bne  .qwpt_stock

    ldr  r6, =0x2025AFD0
    ldr  r2, [r5, #4]       /* delta */
    cmp  r2, #0
    beq  .qwpt_ret0
    ldrb r1, [r6, #5]       /* qw_item (0..6) */
    cmp  r2, #0
    blt  .qwpt_dec
    cmp  r1, #6
    bhs  .qwpt_ret0
    adds r1, r1, #1
    b    .qwpt_set
.qwpt_dec:
    cmp  r1, #0
    beq  .qwpt_ret0
    subs r1, r1, #1
.qwpt_set:
    strb r1, [r6, #5]
    ldr  r0, =0x2025AFFD    /* g_save_is_scene_rename = (qw_item > 0 ? 1 : 0) */
    cmp  r1, #0
    ite  eq
    moveq r2, #0
    movne r2, #1
    strb r2, [r0]
    ldr  r0, [r6, #0]       /* hSaveWin */
    cmp  r0, #0
    beq  .qwpt_ret0
    bl   #0x80017D44        /* WM_InvalidateWindow */
.qwpt_ret0:
    movs r0, #0
    pop  {r4-r6, pc}
.qwpt_stock:
    mov  r0, r4
    mov  r1, r5
    pop  {r4-r6, lr}
    b.w  #0x80012E5C

/* ----------------------------------------------------------------------------
   QW_ParaClick (0x800C3BF4) & QW_SaveClick (0x800C3BFC):
   In Scene Mode when entering right-side edit (state == 0): switches left
   Folder-Tree highlight to outline, then runs 100% stock handler!
   ---------------------------------------------------------------------------- */
QW_ParaClick:
    push {r4-r5, lr}
    mov  r4, r0
    mov  r5, r1
    bl   QW_SyncEnterEdit
    mov  r0, r4
    mov  r1, r5
    pop  {r4-r5, lr}
    b.w  #0x80013002

QW_SaveClick:
    push {r4-r5, lr}
    mov  r4, r0
    mov  r5, r1
    bl   QW_SyncEnterEdit
    mov  r0, r4
    mov  r1, r5
    pop  {r4-r5, lr}
    b.w  #0x80012ABC

QW_SyncEnterEdit:
    push {r4, lr}
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qse_done
    ldrb r0, [r4, #0x70]
    cmp  r0, #0
    bne  .qse_done
    ldr  r1, =0x2025AFD0
    movs r0, #1
    strb r0, [r1, #4]       /* qw_in_edit = 1 */
    ldr  r0, [r1, #0]
    cmp  r0, #0
    beq  .qse_done
    bl   #0x80017D44        /* repaint Folder-Tree as outline */
.qse_done:
    pop  {r4, pc}

/* ----------------------------------------------------------------------------
   QW_ExitClick (0x800C3C1C):
   In Scene Mode when returning from right-side edit (state != 0 -> 0):
   restores solid Cyan pill on Folder-Tree, then runs 100% stock EXIT!
   ---------------------------------------------------------------------------- */
QW_ExitClick:
    push {r4-r5, lr}
    mov  r4, r0
    mov  r5, r1
    bl   #0x800001EC
    cmp  r0, #2
    bne  .qwe_stock
    ldrb r0, [r4, #0x70]
    cmp  r0, #0
    beq  .qwe_stock
    ldr  r1, =0x2025AFD0
    movs r0, #0
    strb r0, [r1, #4]       /* qw_in_edit = 0 (back to Folder-Tree!) */
    ldr  r0, [r1, #0]
    cmp  r0, #0
    beq  .qwe_stock
    bl   #0x80017D44        /* repaint solid Cyan pill */
.qwe_stock:
    mov  r0, r4
    mov  r1, r5
    pop  {r4-r5, lr}
    b.w  #0x80012C1E

/* ============================================================================
   SCENE MODE V2 ENGINE: 4KB/PRESET NOR FLASH (0x00D00000) + SMART DIFF SPILLOVER!
   RAM Cache: 0x81DF0000 (3,928 bytes < 4,096B = 1 atomic NOR Flash sector!)
     Header (16B @ 0x81DF0000):
       +0x00: u32 magic ("SCV2" = 0x32564353)
       +0x04: u16 preset_idx (0..197)
       +0x06: u8  default_scene (0..5)
       +0x07: u8  loaded_flag (1 = valid cache for current preset)
     6 Scene Slots (652B each @ 0x81DF0010 + s*652):
       +0x00: u32 enable_mask (all 12 blocks)
       +0x04: u16 preset_vol (0..100)
       +0x06: u8  flags (bit 0 = custom name, bit 1 = initialized)
       +0x07: u8  pad
       +0x08: char name[8] (7 chars + NUL)
       +0x10: u8  model_idx[12] (independent effect models per scene!)
       +0x1C: f32 params[12][13] (624B exact float32 knobs for all 12 blocks!)
   ============================================================================ */

/* Helper: V2_SnapshotSlot(r0 = scene_idx 0..5)
   Snapshots live enable_mask, preset_vol, model_idx[0..11], and all knobs! */
V2_SnapshotSlot:
    push {r4-r8, lr}
    cmp  r0, #6
    it   hs
    movhs r0, #0
    ldr  r4, =0x81DF0010
    movw r1, #652
    mul  r1, r0, r1
    add  r4, r4, r1         /* r4 = &V2_Slot[scene_idx] */

    ldr  r0, =0x2025A778
    ldr  r1, [r0]
    str  r1, [r4, #0]       /* enable_mask */
    ldr  r0, =0x2025A772
    ldrh r1, [r0]
    cmp  r1, #100
    it   hi
    movhi r1, #50
    strh r1, [r4, #4]       /* preset_vol */
    ldrb r1, [r4, #6]
    orr  r1, r1, #2         /* bit 1 = initialized */
    strb r1, [r4, #6]

    /* Copy live model_idx[0..11] from 0x2025ACA0 */
    ldr  r5, =0x2025ACA0
    movs r6, #0
.v2s_mcopy:
    ldrb r0, [r5, r6]
    adds r1, r4, #16
    strb r0, [r1, r6]
    adds r6, r6, #1
    cmp  r6, #12
    blo  .v2s_mcopy

    /* Snapshot params[b][0..n-1] for the 10 active DSP blocks (skip unused 3 & 4!) */
    movs r6, #0             /* r6 = block b = 0..11 */
.v2s_bloop:
    cmp  r6, #3
    beq  .v2s_bnext
    cmp  r6, #4
    beq  .v2s_bnext
    mov  r0, r6
    cmp  r6, #6
    ite  eq
    moveq r1, #0
    ldrbne r1, [r5, r6]
    movw ip, #0xC8E3
    movt ip, #0x0000
    blx  ip                 /* r0 = n_params */
    cmp  r0, #13
    it   gt
    movgt r0, #13
    mov  r7, r0             /* r7 = count (0..13) */
    movs r8, #0             /* r8 = param p = 0..r7-1 */
.v2s_ploop:
    cmp  r8, r7
    bge  .v2s_bnext
    mov  r0, r6
    mov  r1, r8
    movw ip, #0x270D
    movt ip, #0x0000
    blx  ip                 /* s0 = GetBlockParam(b, p) */
    /* Store s0 at r4 + 28 + (b*13 + p)*4 */
    movs r1, #13
    mul  r1, r6, r1
    add  r1, r1, r8
    adds r2, r4, #28
    add  r2, r2, r1, lsl #2
    vstr s0, [r2]
    adds r8, r8, #1
    b    .v2s_ploop
.v2s_bnext:
    adds r6, r6, #1
    cmp  r6, #12
    blo  .v2s_bloop
    pop  {r4-r8, pc}

/* Helper: V2_ApplySlot_SmartDiff(r0 = target_scene 0..5)
   Applies ONLY what changed (Smart Diff -> 100% real Spillover + live MOD model swap!) */
V2_ApplySlot_SmartDiff:
    push {r4-r9, lr}
    cmp  r0, #6
    it   hs
    movhs r0, #0
    ldr  r4, =0x81DF0010
    movw r1, #652
    mul  r1, r0, r1
    add  r4, r4, r1         /* r4 = &V2_Slot[target_scene] */
    ldrb r1, [r4, #6]
    tst  r1, #2             /* initialized? */
    beq  .v2a_done

    /* 1) Preset VOL diff */
    ldrh r0, [r4, #4]
    cmp  r0, #100
    it   hi
    movhi r0, #50
    ldr  r1, =0x2025A772
    ldrh r2, [r1]
    cmp  r0, r2
    beq  .v2a_blocks
    bl   #0x80000314        /* SetPresetVol(vol) */

.v2a_blocks:
    /* 2) Smart Diff across the 10 active DSP blocks (skip unused 3 & 4!) */
    movs r5, #0             /* r5 = block b */
.v2a_bloop:
    cmp  r5, #3
    beq  .v2a_bnext
    cmp  r5, #4
    beq  .v2a_bnext
    /* 2a) Model Diff: ONLY call SetBlockModel if model_idx[b] CHANGED! */
    adds r0, r4, #16
    ldrb r6, [r0, r5]       /* r6 = target model_idx[b] */
    ldr  r1, =0x2025ACA0
    ldrb r2, [r1, r5]       /* live model_idx[b] */
    movs r9, #0             /* r9 = model_changed flag */
    cmp  r6, r2
    beq  .v2a_chk_en
    mov  r0, r5
    mov  r1, r6
    bl   #0x80000330        /* SetBlockModel(b, target_model_idx) - ONLY reloads block b! */
    movs r9, #1

.v2a_chk_en:
    /* 2b) Enable Diff: ONLY call SetBlockEnable if bit b CHANGED! */
    ldr  r0, [r4, #0]       /* target enable_mask */
    lsrs r1, r0, r5
    ands r1, r1, #1         /* target en */
    ldr  r2, =0x2025A778
    ldr  r2, [r2]
    lsrs r3, r2, r5
    ands r3, r3, #1         /* live en */
    cmp  r1, r3
    beq  .v2a_chk_params
    mov  r0, r5
    bl   #0x80000328        /* SetBlockEnable(b, target_en) */

.v2a_chk_params:
    /* 2c) Knob Diff: ONLY call SetBlockParam(b, p, 0, val) if float changed (or model changed)! */
    mov  r0, r5
    cmp  r5, #6
    ite  eq
    moveq r1, #0
    movne r1, r6
    movw ip, #0xC8E3
    movt ip, #0x0000
    blx  ip                 /* r0 = n_params */
    cmp  r0, #13
    it   gt
    movgt r0, #13
    mov  r7, r0             /* r7 = count */
    movs r8, #0             /* r8 = param p */
.v2a_ploop:
    cmp  r8, r7
    bge  .v2a_bnext
    /* Target float ptr = r4 + 28 + (b*13 + p)*4 */
    movs r1, #13
    mul  r1, r5, r1
    add  r1, r1, r8
    adds r2, r4, #28
    add  r2, r2, r1, lsl #2
    ldr  r3, [r2]           /* target float raw bits */
    cmp  r9, #0
    bne  .v2a_set_p         /* model changed -> force apply all saved knobs! */
    push {r3}
    mov  r0, r5
    mov  r1, r8
    movw ip, #0x270D
    movt ip, #0x0000
    blx  ip                 /* s0 = live GetBlockParam(b, p) */
    pop  {r3}
    vmov r0, s0
    cmp  r0, r3
    beq  .v2a_pnext         /* identical -> skip! (ZERO audio glitch / 100% Spillover!) */
.v2a_set_p:
    vmov s0, r3
    mov  r0, r5
    mov  r1, r8
    movs r2, #0
    movw ip, #0x2D67
    movt ip, #0x0000
    blx  ip                 /* ITCM SetBlockParam(b, p, 0, s0) */
.v2a_pnext:
    adds r8, r8, #1
    b    .v2a_ploop
.v2a_bnext:
    adds r5, r5, #1
    cmp  r5, #12
    blo  .v2a_bloop
.v2a_done:
    pop  {r4-r9, pc}

/* V2_InvalidateAndLoad (+0x2C): called on preset change in Scene Mode */
V2_InvalidateAndLoad:
    ldr  r0, =0x81DF0000
    movs r1, #0
    strb r1, [r0, #7]       /* loaded_flag = 0 -> force NOR Flash load! */
    /* fall through into V2_EnsureLoaded! */

/* V2_EnsureLoaded (+0x1C): loads current preset's 6 V2 scenes from NOR Flash (0x00D00000 + idx*4KB)
   or initializes all 6 slots from live preset if never saved in V2 yet! */
V2_EnsureLoaded:
    push {r4-r6, lr}
    bl   #0x800002AC        /* r0 = cur_preset_idx (0..197) */
    mov  r4, r0
    ldr  r5, =0x81DF0000
    ldrb r1, [r5, #7]       /* loaded_flag */
    cmp  r1, #1
    bne  .v2e_load
    ldr  r1, [r5, #0]
    ldr  r2, =0x32564353
    cmp  r1, r2
    bne  .v2e_load
    ldrh r1, [r5, #4]
    cmp  r1, r4
    beq  .v2e_done          /* already loaded for this preset! */

.v2e_load:
    /* Read 3,928 bytes from NOR Flash 0x00D00000 + (preset_idx << 12) */
    ldr  r0, =0x2025DEFC
    ldr  r0, [r0]           /* hFlash */
    cmp  r0, #0
    beq  .v2e_init_fresh
    ldr  r1, =0x00380000    /* 8MB physical NOR Flash safe gap (0x380000..0x445FFF = 198x4KB!) */
    add  r1, r1, r4, lsl #12
    mov  r2, r5             /* dst = 0x81DF0000 */
    movw r3, #3928
    bl   #0x8001835C        /* NOR_Read(hFlash, nor_off, dst, 3928) */

    ldr  r1, [r5, #0]
    ldr  r2, =0x32564353    /* "SCV2" */
    cmp  r1, r2
    bne  .v2e_init_fresh
    ldrh r1, [r5, #4]
    cmp  r1, r4
    bne  .v2e_init_fresh

    /* Valid V2 Flash record found! Restore default_scene & apply via Smart Diff! */
    movs r0, #1
    strb r0, [r5, #7]       /* loaded_flag = 1 */
    ldrb r0, [r5, #6]       /* default_scene (0..5) */
    cmp  r0, #6
    it   hs
    movhs r0, #0
    ldr  r1, =0x2025AFF0
    strb r0, [r1, #0]       /* g_cur_scene */
    bl   V2_ApplySlot_SmartDiff
    b    .v2e_done

.v2e_init_fresh:
    /* Never saved in V2 yet: initialize header + clone live preset into all 6 scenes! */
    ldr  r0, =0x32564353
    str  r0, [r5, #0]
    strh r4, [r5, #4]
    movs r0, #0
    strb r0, [r5, #6]       /* default_scene = 0 */
    movs r1, #1
    strb r1, [r5, #7]       /* loaded_flag = 1 */
    ldr  r1, =0x2025AFF0
    strb r0, [r1, #0]       /* g_cur_scene = 0 */
    movs r6, #0
.v2e_init_loop:
    /* Clear flags & name[0] for slot r6, then snapshot live preset into slot r6 */
    ldr  r0, =0x81DF0010
    movw r1, #652
    mul  r1, r6, r1
    add  r0, r0, r1
    movs r2, #0
    strb r2, [r0, #6]       /* flags = 0 (no custom name) */
    strb r2, [r0, #8]       /* name[0] = 0 */
    mov  r0, r6
    bl   V2_SnapshotSlot
    adds r6, r6, #1
    cmp  r6, #6
    blo  .v2e_init_loop
.v2e_done:
    pop  {r4-r6, pc}

/* V2_SnapshotCurrent (+0x20): ensures loaded & snapshots live state into g_cur_scene */
V2_SnapshotCurrent:
    push {lr}
    bl   V2_EnsureLoaded
    ldr  r0, =0x2025AFF0
    ldrb r0, [r0, #0]
    cmp  r0, #6
    it   hs
    movhs r0, #0
    ldr  r1, =0x81DF0000
    strb r0, [r1, #6]       /* default_scene = g_cur_scene */
    bl   V2_SnapshotSlot
    pop  {pc}

/* V2_ApplyScene (+0x24): r0 = target_scene (0..5) -> snapshot cur, switch, Smart Diff apply! */
V2_ApplyScene:
    push {r4, lr}
    mov  r4, r0
    cmp  r4, #6
    it   hs
    movhs r4, #0
    bl   V2_EnsureLoaded
    /* Snapshot current scene before leaving it! */
    ldr  r0, =0x2025AFF0
    ldrb r0, [r0, #0]
    cmp  r0, #6
    it   hs
    movhs r0, #0
    bl   V2_SnapshotSlot
    /* Update active scene & apply via Smart Diff! */
    ldr  r0, =0x2025AFF0
    strb r4, [r0, #0]
    ldr  r0, =0x81DF0000
    strb r4, [r0, #6]       /* default_scene = target */
    mov  r0, r4
    bl   V2_ApplySlot_SmartDiff
    pop  {r4, pc}

/* V2_SaveToFlash (+0x28): r0 = preset_idx (0..197) -> atomic 4KB sector Erase + Write! */
V2_SaveToFlash:
    push {r4-r5, lr}
    mov  r4, r0
    cmp  r4, #198
    bhs  .v2f_done
    ldr  r5, =0x81DF0000
    ldr  r0, =0x32564353
    str  r0, [r5, #0]
    strh r4, [r5, #4]       /* preset_idx */
    ldr  r0, =0x2025AFF0
    ldrb r0, [r0, #0]
    cmp  r0, #6
    it   hs
    movhs r0, #0
    strb r0, [r5, #6]       /* default_scene = g_cur_scene */
    movs r0, #1
    strb r0, [r5, #7]       /* loaded_flag = 1 */

    ldr  r0, =0x2025DEFC
    ldr  r0, [r0]           /* hFlash */
    cmp  r0, #0
    beq  .v2f_done
    ldr  r1, =0x00380000    /* 8MB physical NOR Flash safe gap (0x380000..0x445FFF = 198x4KB!) */
    add  r1, r1, r4, lsl #12
    push {r0, r1}
    bl   #0x80017CFE        /* NOR_EraseSector_4KB(hFlash, nor_off) */
    pop  {r0, r1}
    mov  r2, r5             /* src = 0x81DF0000 */
    movw r3, #3928
    bl   #0x80017D08        /* NOR_Write(hFlash, nor_off, src, 3928) */
.v2f_done:
    pop  {r4-r5, pc}

/* ----------------------------------------------------------------------------
   Ajuste do Preset: hide "Ajuste CTRL" (widget 0x805) ONLY in Scene Mode!
   Preset Mode & Stomp Mode remain 100% stock untouched!
   ---------------------------------------------------------------------------- */
PS_OnEnter_HideCtrl:
    push {r4, lr}
    mov  r4, r0             /* r4 = hPresetSetWin */
    bl   #0x8000A67C        /* original UpdateSelection(hWin, sel) */
    bl   #0x800001EC        /* GetGlobalFSMode() */
    cmp  r0, #2
    bne  .ps_eh_done
    mov  r0, r4
    movw r1, #0x805         /* widget 0x805 = "Ajuste CTRL" */
    bl   #0x80017D12        /* WM_GetDialogItem */
    cmp  r0, #0
    beq  .ps_eh_done
    bl   #0x80017D6C        /* WM_HideWindow */
.ps_eh_done:
    pop  {r4, pc}

PS_ParaTurn_NoCtrl:
    push {r4-r5, lr}
    mov  r4, r0
    mov  r5, r1
    bl   #0x800001EC
    cmp  r0, #2
    beq  .ps_pt_scene
    mov  r0, r4
    mov  r1, r5
    pop  {r4-r5, lr}
    b.w  #0x8000A804        /* stock Preset/Stomp Mode (0 <-> 1 <-> 2) */
.ps_pt_scene:
    ldr  r2, [r5, #4]       /* delta */
    cmp  r2, #0
    beq  .ps_pt_ret
    ldrb r0, [r4, #0x70]    /* sel (0=Ajuste Botoes, 1=Ajuste de EXP) */
    cmp  r2, #0
    bgt  .ps_pt_inc
    movs r0, #0
    b    .ps_pt_set
.ps_pt_inc:
    movs r0, #1
.ps_pt_set:
    strb r0, [r4, #0x70]
    mov  r1, r0
    ldr  r0, [r4, #0x68]
    bl   #0x8000A67C        /* UpdateSelection(hWin, sel) */
    movs r0, #1
    strb r0, [r4, #0x75]
    movs r1, #0
    strb r1, [r4, #0x74]
    ldr  r0, [r4, #0x68]
    bl   #0x8000A5BA        /* UpdateSubPreview */
.ps_pt_ret:
    movs r0, #0
    pop  {r4-r5, pc}
"""

def main():
    with open(BASE_FW, "rb") as f:
        buf = bytearray(f.read())

    assert len(buf) == EXPECTED_SIZE
    assert buf[0:4] == b"HTFW"

    rel_off, p0_size, _, _ = struct.unpack_from("<IIII", buf, 0x40)
    itcm_off = 0x80 + rel_off + 0x20
    itcm_size = struct.unpack_from("<I", buf, 0x80 + rel_off + 0x0C)[0]
    sdram_file_base = itcm_off + itcm_size

    def write_sdram(vaddr, data):
        off = sdram_file_base + (vaddr - 0x80000000)
        buf[off : off + len(data)] = data

    def read_sdram(vaddr, n):
        off = sdram_file_base + (vaddr - 0x80000000)
        return bytes(buf[off : off + n])

    # 1. Assemble entire Scene Engine into code cave at 0x802E2800
    cave_bytes = asm(SCENE_ENGINE_ASM, CAVE_ADDR)
    print(f"Assembled Scene Engine: {len(cave_bytes)} bytes (budget {CAVE_MAX} bytes)")
    assert len(cave_bytes) <= CAVE_MAX, f"Code cave overflow: {len(cave_bytes)} > {CAVE_MAX}"
    # Verify with Capstone that external branches match exact expected targets!
    ext_targets = sorted({
        ins.op_str for ins in cs.disasm(cave_bytes, CAVE_ADDR)
        if ins.mnemonic in ("bl", "b.w") and ins.op_str.startswith("#0x800")
    })
    print("Verified external targets:", ext_targets)
    expected_ext = {
        "#0x8000017c", "#0x800001ec", "#0x800001f0", "#0x800002ac", "#0x80000300", "#0x80000314", "#0x80000328",
        "#0x8000048c", "#0x80001e7c", "#0x800050c8", "#0x80005468", "#0x8000550a", "#0x800055f2", "#0x800056d8",
        "#0x80006006", "#0x80006104", "#0x8000a5ba", "#0x8000a67c", "#0x8000a804", "#0x8000b1a8", "#0x8000b24c", "#0x8000b36a", "#0x8000b5b6",
        "#0x8000b728", "#0x8000c77a", "#0x8000cd1e", "#0x8000cdc8", "#0x8000d624", "#0x8000e352",
        "#0x8000e654", "#0x8000ebcc", "#0x8000ec1c", "#0x8000f032", "#0x80012abc", "#0x80012c1e", "#0x80012c4e",
        "#0x80012cbc", "#0x80012ce2", "#0x80012dac", "#0x80012e5c", "#0x80013002", "#0x800131ae", "#0x800135ce",
        "#0x800135dc", "#0x800135fe", "#0x80013c3c", "#0x80013c90", "#0x80013ce2", "#0x80013d3a", "#0x80017720",
        "#0x80017916", "#0x80017920", "#0x80017d12", "#0x80017d1c", "#0x80017d26", "#0x80017d30", "#0x80017d3a",
        "#0x80017d44", "#0x80017d6c", "#0x80017d80", "#0x80017d8a", "#0x80017d94", "#0x80017de4",
        "#0x80017e02", "#0x80017e0c", "#0x80017e3e", "#0x80017e5c", "#0x80017eac", "#0x80017f06", "#0x80017f2e",
        "#0x80017f74", "#0x80017f7e", "#0x80017f88", "#0x8001801e", "#0x80018118", "#0x80017cfe", "#0x80017d08", "#0x80018136", "#0x8001835c", "#0x80000330", "#0x802e0fe0", "#0x802e0fe4", "#0x802e0fe8", "#0x802e0fec", "#0x802e0ff0", "#0x800181d6", "#0x800181e0",
        "#0x802e2494", "#0x802e3a60", "#0x802e3a64",
    }
    bad = set(ext_targets) - expected_ext
    assert not bad, f"Unexpected shifted branch targets: {bad}"
    write_sdram(CAVE_ADDR, cave_bytes)

    # 1a2. Assemble Cave 2 (Quad Cortex Full-Screen Scene UI + Scene Naming) at 0x802E2494
    cave2_bytes = asm(CAVE2_ASM, CAVE2_ADDR)
    print(f"Assembled Cave 2 (Quad Cortex UI): {len(cave2_bytes)} bytes (budget {CAVE2_MAX} bytes)")
    assert len(cave2_bytes) <= CAVE2_MAX, f"Cave 2 overflow: {len(cave2_bytes)} > {CAVE2_MAX}"
    ext2 = sorted({
        ins.op_str for ins in cs.disasm(cave2_bytes, CAVE2_ADDR)
        if ins.mnemonic in ("bl", "b.w") and ins.op_str.startswith("#0x800")
    })
    bad2 = set(ext2) - expected_ext
    assert not bad2, f"Unexpected Cave 2 branch targets: {bad2}"
    write_sdram(CAVE2_ADDR, cave2_bytes)

    # 1a3. Assemble Cave 3 (Scene Mode QWERTY + Folder-Tree SaveScreen) at 0x802E1004
    cave3_bytes = asm(CAVE3_ASM, CAVE3_ADDR)
    print(f"Assembled Cave 3 (QWERTY SaveScreen): {len(cave3_bytes)} bytes (budget {CAVE3_MAX} bytes)")
    assert len(cave3_bytes) <= CAVE3_MAX, f"Cave 3 overflow: {len(cave3_bytes)} > {CAVE3_MAX}"
    ext3 = sorted({
        ins.op_str for ins in cs.disasm(cave3_bytes, CAVE3_ADDR)
        if ins.mnemonic in ("bl", "b.w") and ins.op_str.startswith("#0x800")
    })
    bad3 = set(ext3) - expected_ext
    assert not bad3, f"Unexpected Cave 3 branch targets: {bad3}"
    write_sdram(CAVE3_ADDR, cave3_bytes)

    # 1b. Unlock mode==2 in ITCM SetGlobalFSMode (0x000061FA: cmp r0, #2 -> cmp r0, #3)
    itcm_clamp_off = itcm_off + 0x61FA
    assert buf[itcm_clamp_off : itcm_clamp_off + 2] == b"\x02\x28", f"Unexpected ITCM 0x61FA: {buf[itcm_clamp_off:itcm_clamp_off+2].hex()}"
    buf[itcm_clamp_off : itcm_clamp_off + 2] = b"\x03\x28"
    print("  [OK] ITCM 0x000061FA (2B): SetGlobalFSMode cmp r0, #2 -> cmp r0, #3 (unlocks Scene Mode!)")

    # 1c. Replace original 16x22 BPM metronome icon (0x800E4394..0x800E4753, struct @ 0x800E4754)
    #     with 2 crisp anti-aliased RLE32 pulsing BPM LED bitmaps (ON = bright white, OFF = dark studio LED)
    def encode_rle32(pixels):
        out = bytearray()
        i = 0
        n = len(pixels)
        while i < n:
            j = i + 1
            while j < n and pixels[j] == pixels[i] and (j - i) < 255:
                j += 1
            run = j - i
            if run >= 2:
                out.append(run)
                out.extend(pixels[i])
                i = j
            else:
                lit_start = i
                i += 1
                while i < n and (i - lit_start) < 255:
                    if i + 1 < n and pixels[i] == pixels[i + 1]:
                        break
                    i += 1
                lit = pixels[lit_start:i]
                out.append(0)
                out.append(len(lit))
                for p in lit:
                    out.extend(p)
        return bytes(out)

    def make_bpm_dot_pixels(is_on):
        w, h = 16, 22
        cx, cy = 7.5, 11.0
        r_outer = 5.4
        r_ring = 4.2
        px = []
        for y in range(h):
            for x in range(w):
                d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
                if is_on:
                    # Bright pure white LED with smooth anti-aliased edge
                    if d <= r_outer - 0.8:
                        px.append((0xFF, 0xFF, 0xFF, 0x00))
                    elif d <= r_outer + 0.8:
                        t = max(0.0, min(1.0, (d - (r_outer - 0.8)) / 1.6))
                        a = int(round(t * 255))
                        px.append((0xFF, 0xFF, 0xFF, a))
                    else:
                        px.append((0xFF, 0xFF, 0xFF, 0xFF))
                else:
                    # Sleek Dark Studio unlit LED (subtle slate ring #475569 + dark center #1E293B)
                    if d <= r_ring:
                        px.append((0x1E, 0x29, 0x3B, 0x00))
                    elif d <= r_outer - 0.5:
                        px.append((0x47, 0x55, 0x69, 0x00))
                    elif d <= r_outer + 0.7:
                        t = max(0.0, min(1.0, (d - (r_outer - 0.5)) / 1.2))
                        a = int(round(t * 255))
                        px.append((0x47, 0x55, 0x69, a))
                    else:
                        px.append((0xFF, 0xFF, 0xFF, 0xFF))
        return px

    rle_on = encode_rle32(make_bpm_dot_pixels(True))
    rle_off = encode_rle32(make_bpm_dot_pixels(False))
    print(f"  [OK] BPM LED RLE32 bitmaps: ON={len(rle_on)}B @ 0x800E4394, OFF={len(rle_off)}B @ 0x800E4580")
    assert len(rle_on) <= (0x800E4580 - 0x800E4394), f"BPM ON RLE too big: {len(rle_on)}"
    assert len(rle_off) <= (0x800E473C - 0x800E4580), f"BPM OFF RLE too big: {len(rle_off)}"
    write_sdram(0x800E4394, rle_on)
    write_sdram(0x800E4580, rle_off)
    # Write GUI_BITMAP struct for OFF state at 0x800E473C (exact clone of 0x800E4754 pointing to 0x800E4580)
    bmp_off_struct = struct.pack("<HHHHIII", 16, 22, 64, 32, 0x800E4580, 0, 0x802E4F08)
    write_sdram(0x800E473C, bmp_off_struct)

    # 1c2. Build custom 76px native HD AA4 watermark font ('A'..'F') at 0x80280000
    #      by bilinearly upscaling the exact Matribox II condensed glyphs from 0x802162C0!
    #      Stored inside Partition 0 SDRAM (0x80280000..0x80283200: 100% unused 39x39 CJK Hanzi glyph pixels).
    WM_FONT_ADDR = 0x80280000
    WM_PROP_ADDR = WM_FONT_ADDR + 36       # 0x80342024
    WM_CI_ADDR   = WM_PROP_ADDR + 12       # 0x80342030 (6 * 8 = 48 bytes)
    WM_DATA_ADDR = WM_CI_ADDR + 48         # 0x80342060
    DST_YSIZE = 76
    SCALE = 2.55
    SRC_Y0, SRC_Y1 = 4, 32                 # tight ink vertical span of 0x802162C0 (28px -> ~71px)
    SRC_H = SRC_Y1 - SRC_Y0
    DST_INK_H = int(round(SRC_H * SCALE))  # 71px
    DST_PAD_TOP = (DST_YSIZE - DST_INK_H) // 2

    def upscale_aa4_glyph(xs, bpl, src_bytes):
        # Unpack 4bpp AA4 (high nibble = even x, low nibble = odd x)
        grid = [[0.0] * xs for _ in range(SRC_H)]
        for sy in range(SRC_H):
            row_off = (SRC_Y0 + sy) * bpl
            for sx in range(xs):
                b = src_bytes[row_off + (sx >> 1)]
                v = (b >> 4) if (sx & 1) == 0 else (b & 0xF)
                grid[sy][sx] = v / 15.0
        dst_w = int(round(xs * SCALE))
        dst_bpl = (dst_w + 1) >> 1
        out = bytearray(dst_bpl * DST_YSIZE)
        for dy in range(DST_INK_H):
            fy = (dy + 0.5) / SCALE - 0.5
            y0 = max(0, min(SRC_H - 1, int(fy)))
            y1 = max(0, min(SRC_H - 1, y0 + 1))
            wy = max(0.0, min(1.0, fy - y0))
            out_row = (DST_PAD_TOP + dy) * dst_bpl
            for dx in range(dst_w):
                fx = (dx + 0.5) / SCALE - 0.5
                x0 = max(0, min(xs - 1, int(fx)))
                x1 = max(0, min(xs - 1, x0 + 1))
                wx = max(0.0, min(1.0, fx - x0))
                val = (
                    grid[y0][x0] * (1.0 - wx) * (1.0 - wy)
                    + grid[y0][x1] * wx * (1.0 - wy)
                    + grid[y1][x0] * (1.0 - wx) * wy
                    + grid[y1][x1] * wx * wy
                )
                # Subtle S-curve sharpening so upscaled AA4 edges stay crisp like native vector strokes
                if val < 0.5:
                    val = 2.0 * val * val
                else:
                    val = 1.0 - 2.0 * (1.0 - val) * (1.0 - val)
                nib = max(0, min(15, int(round(val * 15.0))))
                if (dx & 1) == 0:
                    out[out_row + (dx >> 1)] |= (nib << 4)
                else:
                    out[out_row + (dx >> 1)] |= nib
        return dst_w, dst_bpl, bytes(out)

    cur_data_addr = WM_DATA_ADDR
    ci_blob = bytearray()
    glyph_blob = bytearray()
    for ch_idx in range(6):  # 'A'..'F'
        src_ci = 0x80215FBC + (0x41 + ch_idx - 0x20) * 8
        s_xs, s_xd, s_bpl, _ = struct.unpack("<BBBB", read_sdram(src_ci, 4))
        s_pdata = struct.unpack("<I", read_sdram(src_ci + 4, 4))[0]
        src_bytes = read_sdram(s_pdata, s_bpl * 40)
        d_w, d_bpl, d_bytes = upscale_aa4_glyph(s_xs, s_bpl, src_bytes)
        ci_blob.extend(struct.pack("<BBBBI", d_w, d_w, d_bpl, 0, cur_data_addr))
        glyph_blob.extend(d_bytes)
        cur_data_addr += len(d_bytes)
        # 4-byte align next glyph
        pad = (-cur_data_addr) & 3
        if pad:
            glyph_blob.extend(b"\x00" * pad)
            cur_data_addr += pad

    total_wm_bytes = (cur_data_addr - WM_FONT_ADDR)
    assert total_wm_bytes <= 0x4000, f"WM font too big: {total_wm_bytes}"
    wm_font_struct = struct.pack(
        "<IIIIIIBBBBIBBBB",
        0x0001C8DD, 0x0001CA63, 0x0001CA9F, 0x0001CAA5, 0, 0,
        DST_YSIZE, DST_YSIZE, 1, 1,
        WM_PROP_ADDR,
        DST_YSIZE - 2, 52, DST_INK_H, 0,
    )
    wm_prop_struct = struct.pack("<HHII", 0x41, 0x46, WM_CI_ADDR, 0)
    write_sdram(WM_FONT_ADDR, wm_font_struct + wm_prop_struct + bytes(ci_blob) + bytes(glyph_blob))
    print(f"  [OK] 0x{WM_FONT_ADDR:08X} ({total_wm_bytes}B): Custom 76px native HD AA4 watermark font ('A'..'F')")

    # 1c3. Replace Boot Splash GIF #2 ("SONICAKE" @ 0x801E8804, 32,985B, 23 frames)
    #      with animated Dark Studio "UmbraFx / CUSTOM DSP" cyan glow intro!
    #      (GIF #0 Bokeh & GIF #1 "MATRIBOX II" remain 100% untouched!)
    from io import BytesIO
    from PIL import Image, ImageDraw, ImageFont, ImageFilter

    GIF2_ADDR = 0x801E8804
    GIF2_MAX = 32985
    assert read_sdram(GIF2_ADDR, 6) == b"GIF89a", "GIF #2 header mismatch at 0x801E8804!"
    gw, gh = 480, 272
    pal = [0, 0, 0]
    for i in range(1, 16):
        t = i / 15.0
        pal.extend([
            min(255, int(round(4 + 161 * (t ** 1.6)))),
            min(255, int(round(18 + 225 * (t ** 1.1)))),
            min(255, int(round(30 + 225 * (t ** 0.85)))),
        ])
    for i in range(16):
        t = (i + 1) / 16.0
        pal.extend([
            min(255, int(round(10 + 238 * t))),
            min(255, int(round(16 + 234 * t))),
            min(255, int(round(24 + 228 * t))),
        ])
    pal += [0] * (768 - len(pal))
    pal_img = Image.new("P", (1, 1))
    pal_img.putpalette(pal)

    f_main = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 72)
    f_sub = ImageFont.truetype(r"C:\Windows\Fonts\bahnschrift.ttf", 16)
    dt = ImageDraw.Draw(Image.new("RGBA", (gw, gh), (0, 0, 0, 0)))
    b1 = dt.textbbox((0, 0), "Umbra", font=f_main)
    b2 = dt.textbbox((0, 0), "Fx", font=f_main)
    w1, w2 = b1[2] - b1[0], b2[2] - b2[0]
    x0 = (gw - (w1 + w2 + 4)) // 2
    y0 = 86

    m_um = Image.new("L", (gw, gh), 0)
    ImageDraw.Draw(m_um).text((x0 - b1[0], y0 - b1[1]), "Umbra", font=f_main, fill=255)
    m_fx = Image.new("L", (gw, gh), 0)
    ImageDraw.Draw(m_fx).text((x0 + w1 + 4 - b2[0], y0 - b2[1]), "Fx", font=f_main, fill=255)
    g_fx_m = m_fx.filter(ImageFilter.GaussianBlur(radius=9))
    g_um_m = m_um.filter(ImageFilter.GaussianBlur(radius=6))

    sub_txt = "C U S T O M   D S P"
    bs = dt.textbbox((0, 0), sub_txt, font=f_sub)
    m_sub = Image.new("L", (gw, gh), 0)
    ImageDraw.Draw(m_sub).text(((gw - (bs[2] - bs[0])) // 2 - bs[0], 186 - bs[1]), sub_txt, font=f_sub, fill=255)

    g_frames = []
    for f in range(23):
        t = min(1.0, (f + 1) / 11.0)
        ease = 1.0 - (1.0 - t) ** 3
        pulse = 0.85 + 0.15 * (1.0 - abs((f - 15) / 7.0)) if f >= 10 else ease
        im = Image.new("RGB", (gw, gh), (0, 0, 0))
        im = Image.composite(Image.new("RGB", (gw, gh), (30, 175, 245)), im, g_fx_m.point(lambda v: int(v * 0.55 * pulse)))
        im = Image.composite(Image.new("RGB", (gw, gh), (24, 130, 200)), im, g_um_m.point(lambda v: int(v * 0.28 * ease)))
        im = Image.composite(Image.new("RGB", (gw, gh), (244, 248, 255)), im, m_um.point(lambda v: int(v * ease)))
        im = Image.composite(Image.new("RGB", (gw, gh), (92, 215, 255)), im, m_fx.point(lambda v: int(v * ease)))
        lh = int(round(136 * ease))
        if lh > 2:
            ImageDraw.Draw(im).rectangle([gw // 2 - lh, 173, gw // 2 + lh, 175], fill=(56, 189, 248))
        st = max(0.0, min(1.0, (f - 5) / 9.0))
        if st > 0:
            im = Image.composite(Image.new("RGB", (gw, gh), (140, 200, 235)), im, m_sub.point(lambda v: int(v * st)))
        g_frames.append(im.quantize(palette=pal_img, dither=Image.Dither.NONE))

    bio = BytesIO()
    g_frames[0].save(bio, format="GIF", save_all=True, append_images=g_frames[1:], duration=40, loop=0, optimize=True)
    umbrafx_gif = bio.getvalue()
    assert len(umbrafx_gif) <= GIF2_MAX, f"UmbraFx GIF overflow: {len(umbrafx_gif)} > {GIF2_MAX}"
    write_sdram(GIF2_ADDR, umbrafx_gif + b"\x00" * (GIF2_MAX - len(umbrafx_gif)))
    print(f"  [OK] 0x{GIF2_ADDR:08X} ({len(umbrafx_gif)}B / {GIF2_MAX}B): Boot Splash GIF #2 -> UmbraFx CUSTOM DSP intro!")

    # 1d. Clip Chain Screen Preset Name widget (0x801 @ 0x800C26C0) width 250 -> 212px (x=85..297)
    #     so even long factory preset names + '*' NEVER overlap the [A..F] Scene badge at x=302..328!
    assert read_sdram(0x800C26CE, 2) == struct.pack("<H", 250)
    write_sdram(0x800C26CE, struct.pack("<H", 212))
    print("  [OK] 0x800C26CE (2B): Chain Screen Preset Name width 250 -> 212px (zero badge overlap!)")

    # 1e. Fix SaveScreen keyboard lowercase 'l' pointer (idx=37 @ 0x802E7E18) which pointed into Cave 2 (0x802E2538)
    assert read_sdram(0x802E7E18, 4) == struct.pack("<I", 0x802E2538)
    write_sdram(0x802E7E18, struct.pack("<I", 0x802E7050))
    print("  [OK] 0x802E7E18 (4B): SaveScreen keyboard 'l' -> clean 0x802E7050")

    # 1f. Redirect SaveScreen event table pointers to Cave 3 QWERTY + Folder-Tree handlers (Scene Mode only!)
    qw_table_patches = [
        (0x800C3BA4, 0x80012E5D, CAVE3_ADDR + 0x08 + 1, "SaveScreen PARA Turn -> Folder-Tree / Stock Keyboard"),
        (0x800C3BF4, 0x80013003, CAVE3_ADDR + 0x0C + 1, "SaveScreen PARA Click -> Folder-Tree / Stock Keyboard"),
        (0x800C3BFC, 0x80012ABD, CAVE3_ADDR + 0x10 + 1, "SaveScreen SAVE Click -> Folder-Tree / Stock Keyboard"),
        (0x800C3C1C, 0x80012C1F, CAVE3_ADDR + 0x14 + 1, "SaveScreen EXIT Click -> Folder-Tree / Stock Keyboard"),
        (0x800C1AAC, 0x8000A805, CAVE3_ADDR + 0x34 + 1, "Ajuste do Preset PARA Turn -> skip Ajuste CTRL in Scene Mode"),
    ]
    for vaddr, exp_fn, new_fn, desc in qw_table_patches:
        assert read_sdram(vaddr, 4) == struct.pack("<I", exp_fn), f"Table mismatch at {hex(vaddr)}"
        write_sdram(vaddr, struct.pack("<I", new_fn))
        print(f"  [OK] 0x{vaddr:08x} (4B): {desc}")

    # 2. Apply exact surgical Thumb-2 hooks in SDRAM:
    hooks = [
        # (vaddr, expected_orig_hex, replacement_asm, desc)
        (0x80001394, "f7ee000a", "vmov.f32 s1, #2.0", "Global->FS Knob 1 (Current FS Mode) max range 1.0 -> 2.0"),
        (0x80001C9C, "fef7a6fa", f"b.w #{CAVE_ADDR + 0x00:#x}", "Global->FS Knob 1 cycle 0<->1<->2"),
        (0x80000A04, "713017f093f9", f"bl #{CAVE_ADDR + 0x04:#x}; nop", "Global->FS Knob 1 text -> Scene Mode"),
        (0x8000D3E0, "71200af0a5fc", f"bl #{CAVE_ADDR + 0x08:#x}; nop", "Main Screen Init mode label -> Scene Mode"),
        (0x8000D7FA, "07f171000af097fa", f"bl #{CAVE_ADDR + 0x08:#x}; nop; nop", "Main Screen Enter mode label + reset layout cache"),
        (0x8000E4FA, "f0ee480a", f"b.w #{CAVE_ADDR + 0x0C:#x}", "Chain Screen Knob 3 draw -> Scene A..F"),
        (0x8000EBC4, "002829d0", f"b.w #{CAVE_ADDR + 0x10:#x}", "Chain Screen Knob 3 turn -> Scene A..F"),
        (0x8000545C, "2de9f047", f"b.w #{CAVE_ADDR + 0x14:#x}", "Footswitch + Combo B+C Tap Tempo dispatch"),
        (0x80005FFE, "dff82092", f"b.w #{CAVE_ADDR + 0x18:#x}", "Footswitch RGB LED updater for Scene Mode"),
        (0x8000DA50, "f2f7ccfb", f"bl #{CAVE_ADDR + 0x1C:#x}", "Main Screen 30ms tick (resize/hide + BPM dot)"),
        (0x8000DA6A, "05f171000af05ff9", f"mov r0, r5; bl #{CAVE_ADDR + 0x04:#x}; nop", "Main Screen mode label update -> Scene Mode"),
        (0x8000D674, "02b05922bdec028b13219620bde8f0470af0a7bd", f"b.w #{CAVE_ADDR + 0x20:#x}", "Main Screen Style 1 WM_PAINT (BPM dot + 6 tiles)"),
        (0x8000D6BA, "02b040f2a3104b22bdec028b1321bde8f0470af083bd", f"b.w #{CAVE_ADDR + 0x24:#x}", "Main Screen Style 0 WM_PAINT (BPM dot + 6 full-width Quad Cortex tiles)"),
        (0x8000ECA8, "0f2804bfbdec028bbde8f087", f"cmp r0, #0xf; bne #0x8000ecb4; b.w #{CAVE_ADDR + 0x28:#x}; nop; nop", "Chain Screen WM_PAINT -> always-visible Scene [A..F] badge"),
        (0x8000F02A, "2de9f04704460d46", f"b.w #{CAVE_ADDR + 0x2C:#x}; nop; nop", "Chain Screen 30ms Tick -> live refresh on Footswitch Scene switch"),
        (0x8000B346, "b0ee480a0446f0ee", f"b.w #{CAVE_ADDR + 0x30:#x}; nop; nop", "FS Edit Knob 3 draw -> Edit Mode (Preset/Stomp/Scene)"),
        (0x8000B89A, "10b590f870100029", f"b.w #{CAVE_ADDR + 0x34:#x}; nop; nop", "FS Edit Knob 3 turn -> switch Edit Mode (Preset/Stomp/Scene)"),
        (0x8000BF34, "06f173000bf0fafe", f"bl #{CAVE_ADDR + 0x38:#x}; nop; nop", "FS Edit Init Title + sync g_fs_edit_mode"),
        (0x8000C00C, "37f816000bf08efe", f"bl #{CAVE_ADDR + 0x3C:#x}; nop; nop", "FS Edit Card labels for Scene Mode (Tick)"),
        (0x8000B6D0, "38f816000cf02cfb", f"bl #{CAVE_ADDR + 0x40:#x}; nop; nop", "FS Edit Card labels for Scene Mode (Knob 1 redraw)"),
        (0x8000B840, "38f816000cf074fa", f"bl #{CAVE_ADDR + 0x40:#x}; nop; nop", "FS Edit Card labels for Scene Mode (Knob 2 redraw)"),
        (0x800001F8, "17f08dbb", f"b.w #{CAVE_ADDR + 0x44:#x}", "GetFSAssign(mode=2, slots 0..5 + A+B/B+C)"),
        (0x800001FC, "17f090bb", f"b.w #{CAVE_ADDR + 0x48:#x}", "SetFSAssign(mode=2, slots 0..5 + A+B/B+C)"),
        (0x8000B5AC, "2de9f047044690f8", f"b.w #{CAVE_ADDR + 0x4C:#x}; nop; nop", "FS Edit Knob 1 Turn -> custom Scene A..F"),
        (0x8000B71E, "2de9f047044690f8", f"b.w #{CAVE_ADDR + 0x50:#x}; nop; nop", "FS Edit Knob 2 Turn -> custom Scene A..F"),
        (0x8000C0D8, "37f81100b8ee408a0bf026fe", f"bl #{CAVE_ADDR + 0x54:#x}; nop; nop; nop; nop", "FS Edit Knob 1 Text -> Scene A..F"),
        (0x8000C154, "37f81200b8ee408a0bf0e8fd", f"bl #{CAVE_ADDR + 0x58:#x}; nop; nop; nop; nop", "FS Edit Knob 2 Text -> Scene A..F"),
        (0x8000B402, "204698e7", f"b.w #{CAVE_ADDR + 0x5C:#x}", "FS Edit Ajuste -> clean Reset button (no overlap + hide unused Knobs 1/2 in Scene)"),
        # Remove infinite wrap-around on Knob 1 & Knob 2 in Preset Mode and Stomp Mode (hard stop at 0% and 100%!)
        (0x8000B5FA, "0020", "movs r0, #0x13", "FS Edit Knob 1 (Preset/Stomp) hard stop at max (no wrap to 0)"),
        (0x8000B66C, "1320", "movs r0, #0", "FS Edit Knob 1 (Preset/Stomp) hard stop at min (no wrap to 19)"),
        (0x8000B76A, "0020", "movs r0, #0x13", "FS Edit Knob 2 (Preset/Stomp) hard stop at max (no wrap to 0)"),
        (0x8000B7A6, "1320", "movs r0, #0", "FS Edit Knob 2 (Preset/Stomp) hard stop at min (no wrap to 19)"),
        # Cave 2: Full-Screen Quad Cortex Scene UI + Scene Naming via Knob 2 & Preset VOL via Knob 3
        (0x8000D61C, "f2f7e6fdf2f7acfd", f"b.w #{CAVE2_ADDR + 0x04:#x}; nop; nop", "Main Screen WM_PAINT -> Full-Screen 6 Giant Quad Cortex Scene Cards"),
        (0x8000CDC0, "70b50c462ded028b", f"b.w #{CAVE2_ADDR + 0x08:#x}; nop; nop", "Main Screen Knobs in Scene Mode -> Knob 2 Rename Scene, Knob 3 Preset VOL"),
        (0x8000CD16, "10b50c46f3f7c7fa", f"b.w #{CAVE2_ADDR + 0x0C:#x}; nop; nop", "Main Screen PARA Turn -> select Scene A..F when focused"),
        (0x8000CF7C, "0021022010b506f0aefe", f"b.w #{CAVE2_ADDR + 0x10:#x}; nop; nop; nop", "Main Screen PARA Click -> 1st focus Scenes, 2nd open Chain Screen"),
        (0x80012BD2, "edf75bfc", f"bl #{CAVE2_ADDR + 0x14:#x}", "SaveScreen (SAVE btn) -> save typed name to active Scene when opened from PARA"),
        (0x80012C0E, "edf73dfc", f"bl #{CAVE2_ADDR + 0x14:#x}", "SaveScreen (PARA btn) -> save typed name to active Scene when opened from PARA"),
        # SaveScreen: pre-fill Scene name when opened from PARA, and cap cursor at 7 chars (Scene) or 11 chars (Preset)
        (0x80012AEE, "1122", "movs r2, #0x0c", "SaveScreen load name max 11 chars + NUL"),
        (0x80012AF2, "edf705fc", f"bl #{CAVE2_ADDR + 0x1C:#x}", "SaveScreen pre-fill active Scene name when opened from PARA"),
        (0x80012AF6, "1122", "movs r2, #0x0c", "SaveScreen copy name max 11 chars + NUL"),
        (0x80012ACE, "0f20", "movs r0, #0x0a", "SaveScreen trim trailing spaces from index 10 (SAVE btn)"),
        (0x80012BE8, "0f20", "movs r0, #0x0a", "SaveScreen trim trailing spaces from index 10 (PARA btn)"),
        (0x80012CA6, "94f87100", f"b.w #{CAVE2_ADDR + 0x20:#x}", "SaveScreen cursor right cap (7 chars for Scene, 11 chars for Preset)"),
        (0x8001302A, "1122", "movs r2, #0x0c", "SaveScreen (PARA path) load name max 11 chars + NUL"),
        (0x80013032, "edf765f9", f"bl #{CAVE2_ADDR + 0x1C:#x}", "SaveScreen (PARA path) pre-fill active Scene name when opened from PARA"),
        (0x80013036, "1122", "movs r2, #0x0c", "SaveScreen (PARA path) copy name max 11 chars + NUL"),
        (0x8000D59C, "fff7edf8", f"bl #{CAVE2_ADDR + 0x24:#x}", "MainScreen WM_INIT_DIALOG -> apply 1-row Scene layout before frame 0 (ZERO boot glitch!)"),
        (0x8000D950, "fef713ff", f"bl #{CAVE2_ADDR + 0x24:#x}", "MainScreen OnEnter -> apply 1-row Scene layout before frame 0 (ZERO return glitch!)"),
        (0x8000DAEC, "fef745fe", f"bl #{CAVE2_ADDR + 0x24:#x}", "MainScreen StyleChange -> apply 1-row Scene layout immediately (ZERO flicker!)"),
        (0x800131A6, "65680520f1f78dff", f"b.w #{CAVE3_ADDR + 0x00:#x}; nop; nop", "SaveScreen WM_INIT_DIALOG -> Cave 3 QWERTY + Folder-Tree init"),
        (0x800135CA, "04f0b4fd", f"bl #{CAVE3_ADDR + 0x18:#x}", "SaveScreen WM_INIT_DIALOG -> hide ONLY stock left LISTBOX (0x85D) in Scene Mode"),
        (0x800135FA, "04f0ecfd", f"bl #{CAVE3_ADDR + 0x04:#x}", "SaveScreen WM_PAINT -> paint Folder-Tree on left column (stock keyboard 100% untouched!)"),
        (0x80013C36, "a54d6c46b078", f"b.w #{CAVE2_ADDR + 0x18:#x}; nop", "UIManager Event Loop -> EXIT clears PARA Scene focus (turns off white border)"),
        (0x8000AD04, "fff7bafc", f"bl #{CAVE3_ADDR + 0x30:#x}", "Ajuste do Preset OnEnter -> hide Ajuste CTRL (0x805) ONLY in Scene Mode"),
    ]

    for vaddr, exp_hex, rep_asm, desc in hooks:
        cur = read_sdram(vaddr, len(bytes.fromhex(exp_hex)))
        assert cur.hex() == exp_hex, f"Hook mismatch at 0x{vaddr:08x} ({desc}): got {cur.hex()}, expected {exp_hex}"
        patch = asm(rep_asm, vaddr)
        assert len(patch) <= len(cur), f"Patch too big at 0x{vaddr:08x}: {len(patch)} > {len(cur)}"
        write_sdram(vaddr, patch)
        print(f"  [OK] 0x{vaddr:08x} ({len(patch)}B): {desc}")

    os.makedirs(os.path.dirname(OUT_MOD), exist_ok=True)
    with open(OUT_MOD, "wb") as f:
        f.write(buf)
    shutil.copy2(OUT_MOD, OUT_DL)
    print(f"\nSUCCESS! Generated {OUT_MOD} ({len(buf)} bytes)")
    print(f"Copied to {OUT_DL}")


if __name__ == "__main__":
    main()
