const fs = require('fs');
const itcm = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/extracted/ghidra_p0_itcm_0x00000000.bin');

// In FUN_0000b0be (offset 0xb0be):
// r6 = r0 (widget)
// 0xb104: ldr r0, [r6, #0x0]
// 0xb10c: ldr r0, [r6, #0x4]
// 0xb10e: ldrd r5, r7, [r6, #0x10] -> r5 = x, r7 = y
// 0xb138: ldr.w r0, [r13, #0x10] -> wait! Where does it read the value?
// Let's trace stack and registers at 0xb0be..0xb138!
console.log('Hex at 0xb0be..0xb140:');
for (let i = 0xb0be; i < 0xb140; i += 16) {
  console.log(`0x${i.toString(16)}: ${itcm.subarray(i, i + 16).toString('hex')}`);
}
