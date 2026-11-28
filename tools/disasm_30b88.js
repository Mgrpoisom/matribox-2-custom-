const fs = require('fs');
const path = require('path');

async function main() {
  const p = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/disasm/node_modules/capstone-wasm';
  const csMod = require(p);
  await csMod.loadCapstone();
  const cs = new csMod.Capstone(csMod.Const.CS_ARCH_ARM, csMod.Const.CS_MODE_THUMB | csMod.Const.CS_MODE_MCLASS);

  const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');
  
  // 0x30b88 in fw -> 0x30b88 - 0xa0 = 0x30ae8 in ITCM address space
  const base = 0x30b88 - 0xa0 - 0x80;
  const slice = fw.subarray(base + 0xa0, base + 0xa0 + 0x80);
  const dis = cs.disasm(slice, base);
  for (const ins of dis) {
    console.log(`0x${ins.address.toString(16)}: ${ins.mnemonic.padEnd(8)} ${ins.opStr}`);
  }
}

main();
