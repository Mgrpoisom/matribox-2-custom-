const fs = require('fs');
const fw = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// Let's inspect these 3 words for several plugins in Matribox II:
// Flanger, Vibrato, Tremolo, Sine Trem
const plugins = [
  { name: 'Flanger', off: 0x4f8c7c },
  { name: 'Flanger N', off: 0x4f95c8 },
  { name: 'Trem Jet', off: 0x4f9f70 },
  { name: 'Vibrato', off: 0x4fb690 },
  { name: 'Tremolo', off: 0x501660 },
  { name: 'Sine Trem', off: 0x501e7c },
];

for (const p of plugins) {
  const w1 = fw.readUInt32LE(p.off - 12);
  const w2 = fw.readUInt32LE(p.off - 8);
  const w3 = fw.readUInt32LE(p.off - 4);
  console.log(`${p.name.padEnd(12)}: w1=0x${w1.toString(16).padStart(8, '0')}, w2=0x${w2.toString(16).padStart(8, '0')}, w3=0x${w3.toString(16).padStart(8, '0')}`);
}
