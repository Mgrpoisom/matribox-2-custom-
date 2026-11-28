const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

const target = 0x28f5e;
const start = Math.max(0, target - 100);
const end = Math.min(p0.length, target + 120);

console.log(`=== Code around 0x${target.toString(16)} (0x${start.toString(16)} - 0x${end.toString(16)}) ===\n`);

for (let i = start; i < end; i += 2) {
  const half = p0.readUInt16LE(i);
  const mark = (i === target) ? ' >>> TARGET <<<' : '';
  console.log(`0x${i.toString(16).padStart(6, '0')}: 0x${half.toString(16).padStart(4, '0')} (${p0.slice(i, i + 2).toString('hex')})${mark}`);
}
