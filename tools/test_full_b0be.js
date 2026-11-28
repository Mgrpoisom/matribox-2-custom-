const fs = require('fs');

async function buildFullB0be() {
  const p = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/disasm/node_modules/capstone-wasm';
  const csMod = require(p);
  await csMod.loadCapstone();
  const cs = new csMod.Capstone(csMod.Const.CS_ARCH_ARM, csMod.Const.CS_MODE_THUMB | csMod.Const.CS_MODE_MCLASS);

  // Address in ITCM: 0x0000b0ee (file offset 0xb18e)
  // Total size available: 122 bytes
  const buf = Buffer.alloc(122, 0x00);
  let pos = 0;

  function emit16(w) {
    buf.writeUInt16LE(w, pos);
    pos += 2;
  }
  function emit32(w1, w2) {
    buf.writeUInt16LE(w1, pos);
    buf.writeUInt16LE(w2, pos + 2);
    pos += 4;
  }
  function emitBL(target) {
    const pc = 0x0000b0ee + pos + 4;
    let diff = target - pc;
    const s = (diff < 0) ? 1 : 0;
    if (s) diff += (1 << 25);
    const imm10 = (diff >> 12) & 0x3ff;
    const imm11 = (diff >> 1) & 0x7ff;
    const j1 = (~((diff >> 23) ^ s)) & 1;
    const j2 = (~((diff >> 22) ^ s)) & 1;
    const w1 = 0xf000 | (s << 10) | imm10;
    const w2 = 0xd000 | (j1 << 13) | (j2 << 11) | imm11;
    emit32(w1, w2);
  }

  // 0x00: ldrd r5, r7, [r6, #0x10]
  emit32(0xe9d6, 0x5704);
  // movs r6, #1
  emit16(0x2601);
  // add.w r8, sp, #0x20
  emit32(0xf10d, 0x0820);
  // add.w sb, sp, #0x28
  emit32(0xf10d, 0x0928);
  // add.w sl, sp, #8
  emit32(0xf10d, 0x0a08);

  const loopStart = pos; // Loop starts here
  // ldrb.w r0, [sp, #0x10]
  emit32(0xf89d, 0x0010);
  // cmp r0, r4
  emit16(0x42a0);
  // ite hi
  emit16(0xbf8c);
  // movhi r0, #1
  emit16(0x2001);
  // movls r0, #0
  emit16(0x2000);

  // cmp r4, #14 (0x0e)
  emit16(0x2c0e);
  // bhs color_yellow
  const bhsYellowPos = pos; emit16(0xd200); // placeholder
  // ldr.w r0, [r8, r0, lsl #2]
  emit32(0xf858, 0x0020);
  // bl 0x21214
  emitBL(0x21214);
  // b draw_rect
  const bDrawPos = pos; emit16(0xe000); // placeholder

  // color_yellow:
  const colorYellowPos = pos;
  buf.writeUInt16LE(0xd200 | (((colorYellowPos - (bhsYellowPos + 4)) >> 1) & 0xff), bhsYellowPos);

  // cmp r4, #24 (0x18)
  emit16(0x2c18);
  // it lo
  emit16(0xbf38);
  // ldrlo.w r0, [sb, r0, lsl #2]
  emit32(0xf859, 0x0020);
  // blo do_set_color
  const bloColorPos = pos; emit16(0xd300); // placeholder

  // color_red:
  // cmp r4, #30 (0x1e)
  emit16(0x2c1e);
  // it lo
  emit16(0xbf38);
  // ldrlo.w r0, [sl, r0, lsl #2]
  emit32(0xf85a, 0x0020);
  // bhs draw_rect
  const bhsDrawPos = pos; emit16(0xd200); // placeholder

  // do_set_color:
  const doSetColorPos = pos;
  buf.writeUInt16LE(0xd300 | (((doSetColorPos - (bloColorPos + 4)) >> 1) & 0xff), bloColorPos);
  // bl 0x21214
  emitBL(0x21214);

  // draw_rect:
  const drawRectPos = pos;
  buf.writeUInt16LE(0xe000 | (((drawRectPos - (bDrawPos + 4)) >> 1) & 0x7ff), bDrawPos);
  buf.writeUInt16LE(0xd200 | (((drawRectPos - (bhsDrawPos + 4)) >> 1) & 0xff), bhsDrawPos);

  // cmp r5, #200 (check OUT vs IN)
  emit16(0x2dc8);
  // bcs draw_in
  const bcsInPos = pos; emit16(0xd200); // placeholder

  // OUT: Dual Row
  // movs r7, #1
  emit16(0x2701);
  const outLoopPos = pos;
  // adds r3, r7, #3 (y2 = y1 + 3)
  emit16(0x1cfb);
  // mov r1, r7 (y1)
  emit16(0x4639);
  // adds r2, r5, #3 (x2)
  emit16(0x1cea);
  // mov r0, r5 (x1)
  emit16(0x4628);
  // str r6, [sp]
  emit16(0x9600);
  // bl 0x1d574
  emitBL(0x1d574);
  // adds r7, #5 (1 + 5 = 6)
  emit16(0x3705);
  // cmp r7, #6
  emit16(0x2f06);
  // beq out_loop
  const outLoopOffset = ((outLoopPos - (pos + 4)) >> 1) & 0xff;
  emit16(0xd000 | outLoopOffset);
  // b next_seg
  const bNextPos = pos; emit16(0xe000); // placeholder

  // draw_in:
  const drawInPos = pos;
  buf.writeUInt16LE(0xd200 | (((drawInPos - (bcsInPos + 4)) >> 1) & 0xff), bcsInPos);
  // adds r3, r7, #5 (height 6 for IN)
  emit16(0x1d7b);
  // mov r1, r7
  emit16(0x4639);
  // adds r2, r5, #3
  emit16(0x1cea);
  // mov r0, r5
  emit16(0x4628);
  // str r6, [sp]
  emit16(0x9600);
  // bl 0x1d574
  emitBL(0x1d574);

  // next_seg:
  const nextSegPos = pos;
  buf.writeUInt16LE(0xe000 | (((nextSegPos - (bNextPos + 4)) >> 1) & 0x7ff), bNextPos);
  // adds r0, r4, #1
  emit16(0x1c60);
  // adds r5, r5, #6
  emit16(0x1dad);
  // uxtb r4, r0
  emit16(0xb2c4);
  // cmp r4, #30
  emit16(0x2c1e);
  // blo loopStart
  const bloLoopOffset = ((loopStart - (pos + 4)) >> 1) & 0xff;
  emit16(0xd300 | bloLoopOffset);

  // EXIT:
  // add sp, #0x30
  emit16(0xb00c);
  // movs r0, #0
  emit16(0x2000);
  // pop.w {r4-r10, pc}
  emit32(0xe8bd, 0x87f0);

  console.log(`Generated size: ${pos} bytes (limit: ${buf.length})`);
  
  while (pos + 2 <= buf.length) {
    emit16(0xbf00);
  }

  // Disassemble with Capstone to verify!
  const dis = cs.disasm(buf, 0x0000b0ee);
  for (const ins of dis) {
    console.log(`0x${ins.address.toString(16)}: ${ins.mnemonic.padEnd(8)} ${ins.opStr}`);
  }
}

buildFullB0be();
