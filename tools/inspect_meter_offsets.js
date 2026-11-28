const fs = require('fs');
const path = require('path');

const baseDir = 'F:/a-projetos/matribox 2 custom';
const p0 = fs.readFileSync(path.join(baseDir, 'firmware/extracted/partition_0_core_dsp.bin'));
const itcm = fs.readFileSync(path.join(baseDir, 'firmware/extracted/ghidra_p0_itcm_0x00000000.bin'));
const sdram = fs.readFileSync(path.join(baseDir, 'firmware/extracted/ghidra_p0_sdram_0x80000000.bin'));

console.log('P0 size:', p0.length, 'ITCM size:', itcm.length, 'SDRAM size:', sdram.length);

// In ITCM:
console.log('ITCM 0x8820..0x8850:', itcm.subarray(0x8820, 0x8850).toString('hex'));
console.log('ITCM 0xb0be..0xb0f0:', itcm.subarray(0xb0be, 0xb0f0).toString('hex'));
console.log('ITCM 0x301d8 (stock 0844):', itcm.subarray(0x301d8, 0x301e0).toString('hex'));
console.log('ITCM 0x301ee (stock 0069b84949690844):', itcm.subarray(0x301ee, 0x301f8).toString('hex'));

// In SDRAM:
console.log('SDRAM 0x5ede (80005ede):', sdram.subarray(0x5ede, 0x5f10).toString('hex'));
console.log('SDRAM 0x17ff6 (80017ff6):', sdram.subarray(0x17ff6, 0x18010).toString('hex'));
