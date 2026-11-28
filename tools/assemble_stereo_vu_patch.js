const fs = require('fs');

// We assemble the Cave 1 routine for 0x8001a0b0:
// Address: 0x8001a0b0
//
// 0x00: push {r4, r5, lr}          -> 2de93040 / 30b5
// Let's use 16-bit Thumb when possible:
// push {r4, lr}        : 10 b5 (2 bytes)
// mov r0, r5           : 28 46 (2 bytes: x1 = r5)
// adds r2, r5, #3      : ea 1c (2 bytes: x2 = r5 + 3)
// cmp r5, #200         : c8 2d (2 bytes)
// bcs draw_single      : 08 d2 (2 bytes -> +16 bytes to 0x18)
//
// OUT:
// movs r1, #1          : 01 21 (2 bytes: y1 = 1)
// movs r3, #4          : 04 23 (2 bytes: y2 = 4)
// ldr r4, [pc, #20]    : 05 4c (2 bytes: loads 0x0001d575)
// blx r4               : a0 47 (2 bytes: draw Row 1)
//
// mov r0, r5           : 28 46 (2 bytes: x1 = r5)
// adds r2, r5, #3      : ea 1c (2 bytes: x2 = r5 + 3)
// movs r1, #6          : 06 21 (2 bytes: y1 = 6)
// movs r3, #9          : 09 23 (2 bytes: y2 = 9)
// ldr r4, [pc, #8]     : 02 4c (2 bytes: loads 0x0001d575)
// blx r4               : a0 47 (2 bytes: draw Row 2)
// pop {r4, pc}         : 10 bd (2 bytes)
//
// draw_single (offset 0x22):
// movs r1, #4          : 04 21 (2 bytes: y1 = 4)
// movs r3, #9          : 09 23 (2 bytes: y2 = 9)
// ldr r4, [pc, #0]     : 00 4c (2 bytes: loads 0x0001d575)
// blx r4               : a0 47 (2 bytes: draw Row)
// pop {r4, pc}         : 10 bd (2 bytes)
// nop                  : 00 bf (2 bytes alignment)
// .word 0x0001d575     : 75 d5 01 00 (4 bytes)

const caveCode = Buffer.from([
  0x10, 0xb5,             // push {r4, lr}
  0x28, 0x46,             // mov r0, r5 (x1)
  0xea, 0x1c,             // adds r2, r5, #3 (x2)
  0xc8, 0x2d,             // cmp r5, #200
  0x07, 0xd2,             // bcs draw_single (+14 bytes -> to 0x18)

  // OUT meter: Row 1
  0x01, 0x21,             // movs r1, #1 (y1)
  0x04, 0x23,             // movs r3, #4 (y2)
  0x06, 0x4c,             // ldr r4, [pc, #24] (0x0001d575)
  0xa0, 0x47,             // blx r4

  // OUT meter: Row 2
  0x28, 0x46,             // mov r0, r5 (x1)
  0xea, 0x1c,             // adds r2, r5, #3 (x2)
  0x06, 0x21,             // movs r1, #6 (y1)
  0x09, 0x23,             // movs r3, #9 (y2)
  0x03, 0x4c,             // ldr r4, [pc, #12] (0x0001d575)
  0xa0, 0x47,             // blx r4
  0x10, 0xbd,             // pop {r4, pc}

  // draw_single (offset 0x1c):
  0x04, 0x21,             // movs r1, #4 (y1)
  0x09, 0x23,             // movs r3, #9 (y2)
  0x00, 0x4c,             // ldr r4, [pc, #0] (0x0001d575)
  0xa0, 0x47,             // blx r4
  0x10, 0xbd,             // pop {r4, pc}
  0x00, 0xbf,             // nop (align 4)
  0x75, 0xd5, 0x01, 0x00  // .word 0x0001d575
]);

console.log('Cave code size:', caveCode.length, 'bytes');
console.log('Cave code hex:', caveCode.toString('hex'));
