const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// First search for "IDLE" and "Tmr Svc" to find FreeRTOS kernel strings
console.log('Searching for FreeRTOS strings:');
const idlePos = [];
for (let i = 0; i < p0.length - 8; i++) {
  if (p0.slice(i, i + 4).toString('latin1') === 'IDLE' && p0[i + 4] === 0) {
    idlePos.push(i);
  }
}
console.log('IDLE string positions:', idlePos.map(p => '0x' + p.toString(16)));

// Search for all printable ASCII strings between 3 and 16 chars in the code/rodata section
const strings = [];
for (let i = 0; i < 0x80000; i++) {
  if (p0[i] >= 32 && p0[i] <= 126) {
    let j = i;
    while (j < 0x80000 && p0[j] >= 32 && p0[j] <= 126) j++;
    if (p0[j] === 0 && (j - i) >= 2 && (j - i) <= 20) {
      const str = p0.slice(i, j).toString('latin1');
      strings.push({ offset: '0x' + i.toString(16), ram: '0x' + (0x80000000 + i).toString(16), str });
      i = j;
    }
  }
}

console.log(`Found ${strings.length} short ASCII strings in 0x00000-0x80000:`);
console.log(strings.slice(0, 50));
