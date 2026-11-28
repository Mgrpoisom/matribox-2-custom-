const fs = require('fs');

// Let's check the bytes from 0x70 to 0x78 in FUN_0000b0be
// In fw file:
// 0x5c is at 0xb1ea: adds r3, r7, #5 (we change to adds r3, r7, #3 -> 3b 1d!)
// 0x70 is at 0xb1fe: cmp r4, #0x26 (26 2c)
// 0xb200: blo 0xb1b8 (da d3)
// 0xb202: add sp, #0x30 (0c b0)
// 0xb204: movs r0, #0 (00 20)
// 0xb206: pop.w {r4-r10, pc} (bd e8 f0 87)

// After 0xb20a:
// What is after 0xb20a?
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');
console.log('0xb200..0xb220:');
console.log(fw.subarray(0xb200, 0xb220).toString('hex'));
