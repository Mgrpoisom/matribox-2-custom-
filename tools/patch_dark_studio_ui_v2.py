"""
SONICAKE MATRIBOX II (QME-100) — DARK STUDIO PRO UI V2 (QUAD CORTEX EDITION)
Base (read-only): firmware/golden/QME-100_JULIANNA_V2_SOUND_PERFECT.bin
  - Keeps 100% of golden Julianna DSP + Depth/Rate/d-c-v/Sync + WhiteLED Tap Tempo (0x07)
  - ZERO code edits, ZERO DSP edits, ZERO file size changes (5,447,156 bytes exact)
Upgrades:
  1. Master emWin Theme Palette & Stereo VU Palette (34 colors -> Deep Carbon + Electric Cyan)
  2. ALL 31 Disabled Grayscale RLE32 Card Bitmaps (Main 48x88, Chain 56x60, Edit 154x160)
     recolored in-place to Quad Cortex Stealth Carbon (#131822 bg / #3A4659 muted steel icon)
  3. ALL 3 Boot Splash GIF89a Color Tables recolored from yellow-gold -> Electric Studio Cyan / Ice Blue!
"""

import os
import shutil
import struct

BASE_FW = r"F:\a-projetos\matribox 2 custom\firmware\golden\QME-100_JULIANNA_V2_SOUND_PERFECT.bin"
OUT_MOD = r"F:\a-projetos\matribox 2 custom\firmware\modified\QME-100_DARK_STUDIO_UI_V2.bin"
OUT_DL = r"F:\Downloads\QME-100_DARK_STUDIO_UI_V2.bin"
EXPECTED_SIZE = 5447156

THEME_PATCHES = {
    # Surfaces & Global Accents (Eliminates murky brown-olive -> Carbon Studio Dark!)
    0x802E7868: (0x001B1503, 0x000C1118),  # Bottom parameter bar BG -> Deep Carbon Slate
    0x802E786C: (0x002D2818, 0x00162233),  # Global selected tile BG -> Midnight Steel
    0x802E7870: (0x00443406, 0x001D2D44),  # Secondary highlight BG -> Studio Steel
    0x802E7874: (0x00463A19, 0x00141B27),  # Preset Name Box BG -> Titanium Carbon
    0x802E7878: (0x00FFDD12, 0x0038BDF8),  # Primary UI Accent -> Electric Studio Cyan
    0x802E7880: (0x00202020, 0x0012161E),  # Subtle dark dividers -> Deep Obsidian

    # High-Contrast Stage Bypassed Effect Pills (Top chain bar & Looper/Tuner cards)
    0x802E7884: (0x00353535, 0x00131822),  # Disabled FX Pill BG -> Quad Cortex Stealth Carbon
    0x802E7888: (0x00535353, 0x003A4659),  # Disabled FX Icon/Label -> Muted Steel

    # Refined Luminous Effect Block Foregrounds (Bright / Bar Fill)
    0x802E7890: (0x0012AAFF, 0x0038BDF8),  # FX1 bright -> Crisp Sky Cyan
    0x802E7894: (0x00FF122F, 0x00FB3758),  # FX2 bright -> Vibrant Coral Red
    0x802E7898: (0x00F26F16, 0x00FB923C),  # AMP bright -> Warm Tube Amber
    0x802E78A4: (0x00EBEFF0, 0x00E2E8F0),  # NR  bright -> Cool Silver
    0x802E78A8: (0x00FFE92C, 0x00FACC15),  # CAB bright -> Studio Gold
    0x802E78AC: (0x001CE847, 0x0034D399),  # EQ  bright -> Studio Emerald
    0x802E78B0: (0x005454EF, 0x0060A5FA),  # MOD / Julianna bright & bars -> Ice Blue
    0x802E78B4: (0x009322FF, 0x00A78BFA),  # DLY bright -> Luminous Violet
    0x802E78B8: (0x0018EDCE, 0x002DD4BF),  # RVB bright -> Shimmer Teal
    0x802E78BC: (0x00DA40E2, 0x00E879F9),  # VOL bright -> Refined Orchid

    # Deep Rich Effect Block Card Backgrounds & List Selection Highlights
    0x802E78C0: (0x00143547, 0x000C283A),  # FX1 card BG
    0x802E78C4: (0x00511818, 0x003B121B),  # FX2 card BG
    0x802E78C8: (0x00492510, 0x003B1F0D),  # AMP card BG
    0x802E78D4: (0x00323F42, 0x001F2A35),  # NR  card BG
    0x802E78D8: (0x00424211, 0x00332A0A),  # CAB card BG
    0x802E78DC: (0x000E441D, 0x000B2E22),  # EQ  card BG
    0x802E78E0: (0x000E0E47, 0x00132A45),  # MOD / Julianna card BG & selection -> Deep Ocean Slate
    0x802E78E4: (0x002D1549, 0x0022163B),  # DLY card BG
    0x802E78E8: (0x0005332F, 0x000A2B2C),  # RVB card BG
    0x802E78EC: (0x003F0F42, 0x002F1236),  # VOL card BG

    # Stereo VU Meter Top Bar Palette (SDRAM 0x800C3FC0 .. 0x800C3FD4)
    0x800C3FC0: (0x00103510, 0x00131822),  # VU Green OFF -> Stealth Carbon
    0x800C3FC4: (0x0064DE34, 0x0022E58B),  # VU Green ON  -> Vivid Studio Emerald
    0x800C3FC8: (0x00322904, 0x00131822),  # VU Yellow OFF -> Stealth Carbon
    0x800C3FCC: (0x00EEAB35, 0x00FBBF24),  # VU Yellow ON  -> Vivid Studio Amber
    0x800C3FD0: (0x00300505, 0x001E1319),  # VU Red OFF    -> Subtle Clip Slot
    0x800C3FD4: (0x00EE3535, 0x00FF2A4B),  # VU Red ON     -> Laser Clip Red
}


def remap_gray_pixel(v):
    """Map neutral gray (51=#333333 .. 89=#595959) -> Quad Cortex Carbon (#131822 .. #3A4659)."""
    if v <= 51:
        t = v / 51.0
        return int(round(19 * t)), int(round(24 * t)), int(round(34 * t))
    elif v <= 89:
        t = (v - 51) / 38.0
        r = int(round(19 + (58 - 19) * t))
        g = int(round(24 + (70 - 24) * t))
        b = int(round(34 + (89 - 34) * t))
        return r, g, b
    else:
        t = min(1.0, (v - 89) / 166.0)
        r = int(round(58 + (226 - 58) * t))
        g = int(round(70 + (232 - 70) * t))
        b = int(round(89 + (240 - 89) * t))
        return r, g, b


def recolor_disabled_rle32_bitmaps(buf, sdram_file_base, sdram_size):
    sdram_end = sdram_file_base + sdram_size
    pat = struct.pack("<I", 0x802E4F08)  # GUI_BitmapMethodsRLE32
    pos = sdram_file_base
    recolored_count = 0

    while True:
        idx = buf.find(pat, pos, sdram_end)
        if idx < 0:
            break
        hdr = idx - 16
        pos = idx + 4
        if hdr < sdram_file_base:
            continue
        w, h, bpl, bpp, pdata, ppal, pmeth = struct.unpack_from("<HHHHIII", buf, hdr)
        if not (10 <= w <= 480 and 10 <= h <= 272 and bpp == 32 and 0x80000000 <= pdata < 0x80000000 + sdram_size):
            continue

        # Pass 1: Verify exact RLE32 pixel count and confirm pure neutral grayscale disabled card
        start_off = sdram_file_base + (pdata - 0x80000000)
        off = start_off
        total = w * h
        px = 0
        has33 = 0
        colored = 0
        pixel_offsets = []

        while px < total and off + 5 <= sdram_end:
            cnt = buf[off]
            if cnt > 0:
                b, g, r, a = buf[off + 1 : off + 5]
                if a < 0xF0:
                    if r == g == b and 48 <= r <= 56:
                        has33 += cnt
                    elif max(abs(r - g), abs(g - b), abs(r - b)) > 8:
                        colored += cnt
                    pixel_offsets.append(off + 1)
                off += 5
                px += cnt
            else:
                ucnt = buf[off + 1]
                off += 2
                for _ in range(ucnt):
                    if off + 4 > sdram_end:
                        break
                    b, g, r, a = buf[off : off + 4]
                    if a < 0xF0:
                        if r == g == b and 48 <= r <= 56:
                            has33 += 1
                        elif max(abs(r - g), abs(g - b), abs(r - b)) > 8:
                            colored += 1
                        pixel_offsets.append(off)
                    off += 4
                    px += 1

        if px == total and has33 > 200 and colored == 0:
            # Pass 2: In-place lossless recolor (emWin RLE32 is [R, G, B, A]!)
            for poff in pixel_offsets:
                r, g, b, a = buf[poff : poff + 4]
                lum = (r + g + b) // 3
                nr, ng, nb = remap_gray_pixel(lum)
                buf[poff] = nr
                buf[poff + 1] = ng
                buf[poff + 2] = nb
                # buf[poff + 3] = a (exact alpha preserved!)
            recolored_count += 1

    return recolored_count


def remap_gif_color_to_cyan(r, g, b):
    """Map Sonicake warm golden-yellow bokeh/logo -> Electric Studio Cyan / Ice Blue."""
    if r <= 8 and g <= 8 and b <= 8:
        return r, g, b  # keep pure black background untouched
    # Compute luminance of the golden pixel (R and G dominate in yellow bokeh)
    lum = max(r, g)
    t = lum / 255.0
    # Electric Studio Cyan gradient (#082038 -> #1EA8F0 -> #6CE5FF -> crisp ice highlight)
    nr = int(min(255, round(lum * 0.24 + (t ** 3) * 95)))
    ng = int(min(255, round(lum * 0.80 + (t ** 2) * 38)))
    nb = int(min(255, round(lum * 1.00 + (t ** 1.5) * 18)))
    return nr, ng, nb


def recolor_gif89a_palettes(buf, gif_file_off, max_end):
    """Walk a GIF89a stream and recolor GCT + any LCT tables in-place (0 LZW bytes touched!)."""
    assert buf[gif_file_off : gif_file_off + 6] == b"GIF89a"
    pos = gif_file_off + 6
    w, h, flags, bg, aspect = struct.unpack_from("<HHBBB", buf, pos)
    pos += 7
    tables_patched = 0

    if flags & 0x80:
        n_colors = 2 ** ((flags & 7) + 1)
        for c in range(n_colors):
            o = pos + c * 3
            nr, ng, nb = remap_gif_color_to_cyan(buf[o], buf[o + 1], buf[o + 2])
            buf[o], buf[o + 1], buf[o + 2] = nr, ng, nb
        pos += n_colors * 3
        tables_patched += 1

    # Walk blocks to catch any Local Color Tables inside frames!
    while pos < max_end:
        blk = buf[pos]
        pos += 1
        if blk == 0x3B:  # Trailer (end of GIF)
            break
        elif blk == 0x21:  # Extension block
            pos += 1  # label
            while pos < max_end:
                sz = buf[pos]
                pos += 1
                if sz == 0:
                    break
                pos += sz
        elif blk == 0x2C:  # Image Descriptor
            _, _, _, _, lflags = struct.unpack_from("<HHHHB", buf, pos)
            pos += 9
            if lflags & 0x80:
                n_colors = 2 ** ((lflags & 7) + 1)
                for c in range(n_colors):
                    o = pos + c * 3
                    nr, ng, nb = remap_gif_color_to_cyan(buf[o], buf[o + 1], buf[o + 2])
                    buf[o], buf[o + 1], buf[o + 2] = nr, ng, nb
                pos += n_colors * 3
                tables_patched += 1
            pos += 1  # LZW minimum code size
            while pos < max_end:
                sz = buf[pos]
                pos += 1
                if sz == 0:
                    break
                pos += sz
        else:
            break
    return tables_patched


def main():
    with open(BASE_FW, "rb") as f:
        buf = bytearray(f.read())

    assert len(buf) == EXPECTED_SIZE, f"Unexpected size {len(buf)}"
    assert buf[0:4] == b"HTFW", "Invalid HTFW magic"

    rel_off, p0_size, _, _ = struct.unpack_from("<IIII", buf, 0x40)
    itcm_off = 0x80 + rel_off + 0x20
    itcm_size = struct.unpack_from("<I", buf, 0x80 + rel_off + 0x0C)[0]
    sdram_size = struct.unpack_from("<I", buf, 0x80 + rel_off + 0x18)[0]
    sdram_file_base = itcm_off + itcm_size

    assert buf[sdram_file_base + 0x2E7928] == 0x07, "Base must have WhiteLED active!"

    # 1. Master Theme & VU Meter Palettes
    for sdram_addr, (expected_old, new_val) in THEME_PATCHES.items():
        file_off = sdram_file_base + (sdram_addr - 0x80000000)
        cur_val = struct.unpack_from("<I", buf, file_off)[0]
        assert cur_val == expected_old, f"Mismatch at 0x{sdram_addr:08x}: got 0x{cur_val:08x}"
        struct.pack_into("<I", buf, file_off, new_val)

    # 2. All 31 Disabled Grayscale RLE32 Card Bitmaps
    bmp_count = recolor_disabled_rle32_bitmaps(buf, sdram_file_base, sdram_size)
    assert bmp_count == 31, f"Expected 31 disabled card bitmaps, got {bmp_count}"

    # 3. All 3 Boot Splash GIF89a Palettes -> Electric Studio Cyan!
    gif_tables = 0
    pos = sdram_file_base
    sdram_end = sdram_file_base + sdram_size
    gif_count = 0
    while True:
        idx = buf.find(b"GIF89a", pos, sdram_end)
        if idx < 0:
            break
        gif_tables += recolor_gif89a_palettes(buf, idx, sdram_end)
        gif_count += 1
        pos = idx + 6
    assert gif_count == 3, f"Expected 3 boot GIFs, got {gif_count}"

    os.makedirs(os.path.dirname(OUT_MOD), exist_ok=True)
    with open(OUT_MOD, "wb") as f:
        f.write(buf)
    shutil.copy2(OUT_MOD, OUT_DL)

    print(f"OK! QME-100_DARK_STUDIO_UI_V2.bin generated cleanly ({len(buf)} bytes):")
    print(f"  - {len(THEME_PATCHES)} master theme & VU palette colors patched")
    print(f"  - {bmp_count} disabled RLE32 card bitmaps recolored to Quad Cortex Stealth Carbon")
    print(f"  - {gif_count} boot splash GIFs ({gif_tables} color tables) recolored to Electric Studio Cyan")
    print(f"  - 0 code bytes / 0 DSP bytes modified!")
    print(f"Saved:  {OUT_MOD}")
    print(f"Copied: {OUT_DL}")


if __name__ == "__main__":
    main()
