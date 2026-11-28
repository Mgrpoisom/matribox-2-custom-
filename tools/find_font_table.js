const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Standard 8x16 font glyph for '0' (0x30):
// 0x00, 0x00, 0x3c, 0x66, 0xc3, 0xc3, 0xc3, 0xc3, 0xc3, 0xc3, 0x66, 0x3c, 0x00, 0x00, 0x00, 0x00
// or similar bit patterns
// Let's search for functions that draw a character: draw_char(char c, int x, int y, int color)
console.log('Searching for draw_char patterns:');
const matches = [];

for (let i = 0; i < 0x80000; i += 2) {
  const w = p0.readUInt16LE(i);
  // cmp rx, #32 (' ') or cmp rx, #126 ('~') or sub rx, #32
  if (w === 0x2820 || w === 0x2920 || w === 0x2a20) { // cmp r0/r1/r2, #32 (' ')
    matches.push({ offset: '0x' + i.toString(16), instr: `cmp r${(w>>8)&7}, #32 (' ')` });
  }
  if (w === 0x3820 || w === 0x3920 || w === 0x3a20) { // subs r0/r1/r2, #32
    matches.push({ offset: '0x' + i.toString(16), instr: `subs r${(w>>8)&7}, #32` });
  }
}

console.log(`Found ${matches.length} character indexing patterns:`);
console.log(matches.slice(0, 20));
