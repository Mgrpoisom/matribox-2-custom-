const fs = require('fs');

async function testDualRow() {
  const p = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/disasm/node_modules/capstone-wasm';
  const csMod = require(p);
  await csMod.loadCapstone();
  const cs = new csMod.Capstone(csMod.Const.CS_ARCH_ARM, csMod.Const.CS_MODE_THUMB | csMod.Const.CS_MODE_MCLASS);

  const code = Buffer.from([
    0x01, 0x27,             // 0x00: movs r7, #1
    // row_loop (0x02):
    0x3b, 0x1d,             // 0x02: adds r3, r7, #3 (y2 = y1 + 3)
    0x39, 0x46,             // 0x04: mov r1, r7
    0xea, 0x1c,             // 0x06: adds r2, r5, #3
    0x28, 0x46,             // 0x08: mov r0, r5
    0x00, 0x96,             // 0x0a: str r6, [sp, #0]
    0x12, 0xf0, 0xfe, 0xf9, // 0x0c: bl 0x1d574
    0x05, 0x37,             // 0x10: adds r7, #5
    0x06, 0x2f,             // 0x12: cmp r7, #6
    0xf5, 0xd0              // 0x14: beq 0x02
  ]);

  const dis = cs.disasm(code, 0);
  for (const ins of dis) {
    console.log(`0x${ins.address.toString(16)}: ${ins.mnemonic.padEnd(8)} ${ins.opStr}`);
  }
}

testDualRow();
