const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// DWT_CYCCNT address is 0xE0001004
// DWT_CTRL is 0xE0001000
// SysTick CTRL is 0xE000E010
// SysTick VAL is 0xE000E018

function searchAddress(buf, addr, name) {
  const matches = [];
  for (let i = 0; i < buf.length - 4; i += 2) {
    if (buf.readUInt32LE(i) === addr) {
      matches.push('0x' + i.toString(16));
    }
  }
  console.log(`${name} (0x${addr.toString(16)}): ${matches.length} references found`, matches);
}

searchAddress(p0, 0xE0001004, 'DWT_CYCCNT');
searchAddress(p0, 0xE0001000, 'DWT_CTRL');
searchAddress(p0, 0xE000E018, 'SysTick_VAL');
searchAddress(p0, 0xE000E014, 'SysTick_LOAD');
