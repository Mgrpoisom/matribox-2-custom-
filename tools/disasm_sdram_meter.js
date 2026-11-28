const fs = require('fs');
const sdram = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/extracted/ghidra_p0_sdram_0x80000000.bin');

// Import disassembler function
const dis = require('./disasm_accurate.js');
