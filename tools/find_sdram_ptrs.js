const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/firmware/modified/QME-100_WHITELED_V1.3.0.bin');

const itcmSize = fw.readUInt32LE(0x80 + 0x0c);
const sdramStart = 0xa0 + itcmSize;
const sdramSize = fw.readUInt32LE(0x80 + 0x18);

console.log('Searching callers of 0x30c9c and 0x30ca8 in SDRAM...');

// In SDRAM, callers might use function pointers (thunks) or literal pools!
// Let's search for 0x00030c9d or 0x00030c9c or 0x00030ca9
const targets = [
  Buffer.from('9d0c0300', 'hex'),
  Buffer.from('9c0c0300', 'hex'),
  Buffer.from('a90c0300', 'hex'),
  Buffer.from('a80c0300', 'hex')
];

for (const t of targets) {
  let pos = 0;
  while ((pos = fw.indexOf(t, pos)) !== -1) {
    console.log(`Found target 0x${t.toString('hex')} at file offset 0x${pos.toString(16)} (SDRAM 0x${(0x80000000 + pos - sdramStart).toString(16)})`);
    pos += 4;
  }
}
