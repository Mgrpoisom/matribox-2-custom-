const fs = require('fs');
const path = require('path');

const repo = 'F:/a-projetos/matribox 2 custom';
const p0 = fs.readFileSync(path.join(repo, 'firmware/extracted/partition_0_core_dsp.bin'));

function findCalls(target) {
  const callers = [];
  for (let i = 0; i < 0x80000; i += 2) {
    const w1 = p0.readUInt16LE(i);
    if ((w1 & 0xF800) === 0xF000) {
      const w2 = p0.readUInt16LE(i + 2);
      if ((w2 & 0xD000) === 0xD000) {
        const pc = i + 4;
        const s = (w1 >> 10) & 1;
        const j1 = (w2 >> 13) & 1;
        const j2 = (w2 >> 11) & 1;
        const imm10 = w1 & 0x3FF;
        const imm11 = w2 & 0x7FF;
        const i1 = (~(j1 ^ s)) & 1;
        const i2 = (~(j2 ^ s)) & 1;
        let imm25 = (s << 24) | (i1 << 23) | (i2 << 22) | (imm10 << 12) | (imm11 << 1);
        if (s) imm25 = imm25 - (1 << 25);
        const callTarget = pc + imm25;
        if (callTarget === target) {
          callers.push('0x' + i.toString(16));
        }
      }
    }
  }
  return callers;
}

console.log('Callers of 0x00a400:', findCalls(0x00a400));
console.log('Callers of 0x00a408:', findCalls(0x00a408));
