const fs = require('fs');

const fwMatri = fs.readFileSync('F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin');

// Check where 0x04000017 (Vibrato) and 0x04000018 (Vibrato T) appear in fwMatri
function searchWord(buf, word, label) {
  const matches = [];
  for (let i = 0; i < buf.length - 4; i += 2) {
    if (buf.readUInt32LE(i) === word) {
      matches.push('0x' + i.toString(16));
    }
  }
  console.log(`Occurrences of ${label} (0x${word.toString(16)}): ${matches.length}`, matches);
}

console.log('Searching in Matribox II firmware:');
searchWord(fwMatri, 0x04000017, 'Vibrato (0x04000017)');
searchWord(fwMatri, 0x04000018, 'Vibrato T (0x04000018)');
searchWord(fwMatri, 0x04000015, 'BBD Roto (0x04000015)');
searchWord(fwMatri, 0x04000021, 'Tremolo (0x04000021)');
