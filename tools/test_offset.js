const fs = require('fs');
const sdram = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/extracted/ghidra_p0_sdram_0x80000000.bin');

// Let's modify disasm_accurate to accept a buffer directly or let's inspect 0x5ede
const cp = require('child_process');
// We can run disasm_accurate passing the file
// But disasm_accurate currently loads partition_0_core_dsp.bin
// In partition_0_core_dsp.bin, sdramStart is 0x33421 (0x20 + 0x33401)
// So SDRAM 0x80005ede is at p0 offset 0x33421 + 0x5ede = 0x3930f
console.log('SDRAM 0x80005ede is at p0 offset 0x3930f');
