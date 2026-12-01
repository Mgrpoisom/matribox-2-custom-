"""
SONICAKE MATRIBOX II (QME-100) — DARK STUDIO PRO UI THEME PATCHER
Base (read-only): firmware/golden/QME-100_JULIANNA_V2_SOUND_PERFECT.bin
  - Keeps 100% of golden Julianna DSP + Depth/Rate/d-c-v/Sync + WhiteLED Tap Tempo
  - Patches ONLY 32-bit RGB color palette entries in SDRAM (ZERO code or DSP edits!)
Output:
  - firmware/modified/QME-100_DARK_STUDIO_UI_V1.bin
  - F:\\Downloads\\QME-100_DARK_STUDIO_UI_V1.bin
"""

import os
import shutil
import struct

BASE_FW = r"F:\a-projetos\matribox 2 custom\firmware\golden\QME-100_JULIANNA_V2_SOUND_PERFECT.bin"
OUT_MOD = r"F:\a-projetos\matribox 2 custom\firmware\modified\QME-100_DARK_STUDIO_UI_V1.bin"
OUT_DL = r"F:\Downloads\QME-100_DARK_STUDIO_UI_V1.bin"
EXPECTED_SIZE = 5447156

# Master emWin Theme Palette (SDRAM 0x802E7868 .. 0x802E78EC) — 0x00RRGGBB little-endian
THEME_PATCHES = {
    # Surfaces & Global Accents (Eliminates old murky brown-olive -> Carbon Studio Dark!)
    0x802E7868: (0x001B1503, 0x000D121A, "Bottom parameter bar BG -> Deep Carbon Slate"),
    0x802E786C: (0x002D2818, 0x00172334, "Global selected tile BG -> Midnight Steel"),
    0x802E7870: (0x00443406, 0x001E2E45, "Secondary highlight BG -> Studio Steel"),
    0x802E7874: (0x00463A19, 0x00151C28, "Preset Name Box BG -> Titanium Carbon"),
    0x802E7878: (0x00FFDD12, 0x0038BDF8, "Primary UI Accent (Focus/BPM/Mode/Sliders) -> Electric Studio Cyan"),
    0x802E7880: (0x00202020, 0x00141820, "Subtle dark dividers -> Deep Obsidian"),

    # High-Contrast Stage Bypassed Effect Blocks (OFF blocks recede, ON blocks POP!)
    0x802E7884: (0x00353535, 0x00161A22, "Disabled FX Card BG -> Stealth Charcoal"),
    0x802E7888: (0x00535353, 0x003D4657, "Disabled FX Icon/Label -> Muted Slate"),

    # Refined Luminous Effect Block Foregrounds (Bright / Bar Fill)
    0x802E7890: (0x0012AAFF, 0x0038BDF8, "FX1 bright -> Crisp Sky Cyan"),
    0x802E7894: (0x00FF122F, 0x00FB3758, "FX2 bright -> Vibrant Coral Red"),
    0x802E7898: (0x00F26F16, 0x00FB923C, "AMP bright -> Warm Tube Amber"),
    0x802E78A4: (0x00EBEFF0, 0x00E2E8F0, "NR  bright -> Cool Silver"),
    0x802E78A8: (0x00FFE92C, 0x00FACC15, "CAB bright -> Studio Gold"),
    0x802E78AC: (0x001CE847, 0x0034D399, "EQ  bright -> Studio Emerald"),
    0x802E78B0: (0x005454EF, 0x0060A5FA, "MOD / Julianna bright & bars -> Ice Blue"),
    0x802E78B4: (0x009322FF, 0x00A78BFA, "DLY bright -> Luminous Violet"),
    0x802E78B8: (0x0018EDCE, 0x002DD4BF, "RVB bright -> Shimmer Teal"),
    0x802E78BC: (0x00DA40E2, 0x00E879F9, "VOL bright -> Refined Orchid"),

    # Deep Rich Effect Block Card Backgrounds & List Selection Highlights
    0x802E78C0: (0x00143547, 0x000C283A, "FX1 card BG -> Deep Cyan Tint"),
    0x802E78C4: (0x00511818, 0x003B121B, "FX2 card BG -> Deep Crimson Tint"),
    0x802E78C8: (0x00492510, 0x003B1F0D, "AMP card BG -> Deep Amber Tint"),
    0x802E78D4: (0x00323F42, 0x001F2A35, "NR  card BG -> Deep Slate Tint"),
    0x802E78D8: (0x00424211, 0x00332A0A, "CAB card BG -> Deep Gold Tint"),
    0x802E78DC: (0x000E441D, 0x000B2E22, "EQ  card BG -> Deep Emerald Tint"),
    0x802E78E0: (0x000E0E47, 0x00132A45, "MOD / Julianna card BG & selection -> Deep Ocean Slate"),
    0x802E78E4: (0x002D1549, 0x0022163B, "DLY card BG -> Deep Violet Tint"),
    0x802E78E8: (0x0005332F, 0x000A2B2C, "RVB card BG -> Deep Teal Tint"),
    0x802E78EC: (0x003F0F42, 0x002F1236, "VOL card BG -> Deep Orchid Tint"),

    # Stereo VU Meter Top Bar Palette (SDRAM 0x800C3FC0 .. 0x800C3FD4)
    0x800C3FC0: (0x00103510, 0x00151A22, "VU Green OFF -> Discrete Carbon"),
    0x800C3FC4: (0x0064DE34, 0x0022E58B, "VU Green ON  -> Vivid Studio Emerald"),
    0x800C3FC8: (0x00322904, 0x00151A22, "VU Yellow OFF -> Discrete Carbon"),
    0x800C3FCC: (0x00EEAB35, 0x00FBBF24, "VU Yellow ON  -> Vivid Studio Amber"),
    0x800C3FD0: (0x00300505, 0x0020141A, "VU Red OFF    -> Subtle Clip Slot"),
    0x800C3FD4: (0x00EE3535, 0x00FF2A4B, "VU Red ON     -> Laser Clip Red"),
}


def main():
    with open(BASE_FW, "rb") as f:
        buf = bytearray(f.read())

    assert len(buf) == EXPECTED_SIZE, f"Unexpected size {len(buf)}"
    assert buf[0:4] == b"HTFW", "Invalid HTFW magic"

    rel_off, p0_size, _, _ = struct.unpack_from("<IIII", buf, 0x40)
    itcm_off = 0x80 + rel_off + 0x20
    itcm_size = struct.unpack_from("<I", buf, 0x80 + rel_off + 0x0C)[0]
    sdram_file_base = itcm_off + itcm_size

    # Verify WhiteLED is active in base
    wl = buf[sdram_file_base + 0x2E7928]
    assert wl == 0x07, f"Expected WhiteLED=0x07, got 0x{wl:02x}"

    patched = 0
    for sdram_addr, (expected_old, new_val, desc) in THEME_PATCHES.items():
        file_off = sdram_file_base + (sdram_addr - 0x80000000)
        cur_val = struct.unpack_from("<I", buf, file_off)[0]
        assert cur_val == expected_old, (
            f"Mismatch at 0x{sdram_addr:08x} (file 0x{file_off:06x}): "
            f"got 0x{cur_val:08x}, expected 0x{expected_old:08x}"
        )
        struct.pack_into("<I", buf, file_off, new_val)
        patched += 1

    os.makedirs(os.path.dirname(OUT_MOD), exist_ok=True)
    with open(OUT_MOD, "wb") as f:
        f.write(buf)
    shutil.copy2(OUT_MOD, OUT_DL)

    print(f"OK! Patched {patched} pure UI palette colors (0 code/DSP bytes modified).")
    print(f"Saved: {OUT_MOD} ({os.path.getsize(OUT_MOD)} bytes)")
    print(f"Copied: {OUT_DL}")


if __name__ == "__main__":
    main()
