const fs = require('fs');

async function assembleB0be() {
  const p = 'C:/Users/kalle/.gemini/antigravity/scratch/matribox2-firmware-mod/disasm/node_modules/capstone-wasm';
  const csMod = require(p);
  await csMod.loadCapstone();
  const cs = new csMod.Capstone(csMod.Const.CS_ARCH_ARM, csMod.Const.CS_MODE_THUMB | csMod.Const.CS_MODE_MCLASS);

  const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');
  
  // We have the original function at 0xb15e..0xb208 (170 bytes)
  const orig = fw.subarray(0xb15e, 0xb208);
  console.log('Original size:', orig.length);
  
  // Let's inspect bytes around 0xb190..0xb1d0
  console.log('0xb18e..0xb1c0:');
  const d1 = cs.disasm(fw.subarray(0xb18e, 0xb1dc), 0x0000b0ee);
  for (const ins of d1) {
    console.log(`0x${ins.address.toString(16)}: ${ins.mnemonic.padEnd(8)} ${ins.opStr}`);
  }
}

assembleB0be();
