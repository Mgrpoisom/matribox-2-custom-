const fs = require('fs');
const path = require('path');

const repo = 'F:/a-projetos/matribox 2 custom';
const p0 = fs.readFileSync(path.join(repo, 'firmware/extracted/partition_0_core_dsp.bin'));

console.log('--- Analyzing 0x00a962 (Meter Draw Routine) ---');

// Let's inspect literal pool of 0x00a962
// 0x00a962 to 0x00aab0
const pool = {};
for (let i = 0x00a962; i < 0x00aab0; i += 2) {
  const w1 = p0.readUInt16LE(i);
  // LDR r*, [pc, #imm]
  if ((w1 & 0xF800) === 0x4800) {
    const rd = (w1 >> 8) & 7;
    const imm = (w1 & 0xFF) * 4;
    const target = ((i + 4) & ~3) + imm;
    if (target < p0.length - 4) {
      const val = p0.readUInt32LE(target);
      console.log(`0x${i.toString(16)}: ldr r${rd}, [pc, #0x${imm.toString(16)}] -> target 0x${target.toString(16)} = 0x${val.toString(16)}`);
    }
  }
}
