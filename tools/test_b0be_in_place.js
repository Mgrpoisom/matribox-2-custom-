const fs = require('fs');

async function testPatch() {
  const p = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/disasm/node_modules/capstone-wasm';
  const csMod = require(p);
  await csMod.loadCapstone();
  const cs = new csMod.Capstone(csMod.Const.CS_ARCH_ARM, csMod.Const.CS_MODE_THUMB | csMod.Const.CS_MODE_MCLASS);

  const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');
  
  // Let's inspect FUN_0000b0be (0xb15e..0xb208)
  const code = Buffer.from(fw.subarray(0xb15e, 0xb208));
  
  console.log('Original length:', code.length);
  const dis = cs.disasm(code, 0x0000b0be);
  for (const ins of dis) {
    console.log(`0x${ins.address.toString(16)}: ${ins.mnemonic.padEnd(8)} ${ins.opStr}`);
  }
}

testPatch();
