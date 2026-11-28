const fs = require('fs');

// Corrected cave code:
const caveCode = Buffer.from([
  0x10, 0xb5,             // 0x00: push {r4, lr}
  0x28, 0x46,             // 0x02: mov r0, r5 (x1)
  0xea, 0x1c,             // 0x04: adds r2, r5, #3 (x2)
  0xc8, 0x2d,             // 0x06: cmp r5, #200
  0x0a, 0xd2,             // 0x08: bcs draw_single (to 0x20)

  // OUT meter: Row 1
  0x01, 0x21,             // 0x0a: movs r1, #1 (y1)
  0x04, 0x23,             // 0x0c: movs r3, #4 (y2)
  0x07, 0x4c,             // 0x0e: ldr r4, [pc, #28] (0x2c)
  0xa0, 0x47,             // 0x10: blx r4

  // OUT meter: Row 2
  0x28, 0x46,             // 0x12: mov r0, r5 (x1)
  0xea, 0x1c,             // 0x14: adds r2, r5, #3 (x2)
  0x06, 0x21,             // 0x16: movs r1, #6 (y1)
  0x09, 0x23,             // 0x18: movs r3, #9 (y2)
  0x04, 0x4c,             // 0x1a: ldr r4, [pc, #16] (0x2c)
  0xa0, 0x47,             // 0x1c: blx r4
  0x10, 0xbd,             // 0x1e: pop {r4, pc}

  // draw_single (0x20):
  0x04, 0x21,             // 0x20: movs r1, #4 (y1)
  0x09, 0x23,             // 0x22: movs r3, #9 (y2)
  0x01, 0x4c,             // 0x24: ldr r4, [pc, #4] (0x2c)
  0xa0, 0x47,             // 0x26: blx r4
  0x10, 0xbd,             // 0x28: pop {r4, pc}
  0x00, 0xbf,             // 0x2a: nop (align 4)
  0x75, 0xd5, 0x01, 0x00  // 0x2c: .word 0x0001d575
]);

console.log('Testing recalculated offsets:');
for (let i = 0; i < caveCode.length; i += 2) {
  const pc = i + 4;
  const w1 = caveCode.readUInt16LE(i);
  if ((w1 & 0xF800) === 0x4800) {
    const rd = (w1 >> 8) & 7;
    const imm = (w1 & 0xFF) * 4;
    const target = (pc & ~3) + imm;
    const val = target < caveCode.length ? caveCode.readUInt32LE(target) : 0;
    console.log(`0x${i.toString(16)}: ldr r${rd}, [pc, #${imm}] -> target 0x${target.toString(16)} = 0x${val.toString(16)}`);
  } else if ((w1 & 0xF000) === 0xD000) {
    let imm = w1 & 0xFF;
    if (imm & 0x80) imm -= 0x100;
    const target = pc + imm * 2;
    console.log(`0x${i.toString(16)}: b<cond> target 0x${target.toString(16)}`);
  }
}
