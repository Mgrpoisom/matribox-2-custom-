const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In Partition 0, let's search for functions that update peak levels or VU meter
// Typical peak detection in ARM Thumb:
// vabs.f32 / vcmpe.f32 / vsel or vcmp / it gt / vmovgt
// Or integer peak: abs / cmp / it gt / movgt

// Let's search for "Input", "Output", "InLevel", "OutLevel", "Peak", "Vu"
const s = p0.toString('latin1');
const terms = ['Input', 'Output', 'InLevel', 'OutLevel', 'Master', 'Peak', 'Volume', 'Gain', 'RecMode'];

terms.forEach(t => {
  let idx = 0;
  const found = [];
  while ((idx = s.indexOf(t, idx)) !== -1) {
    // print context around string
    const context = s.substring(Math.max(0, idx - 10), Math.min(s.length, idx + 40)).replace(/[\x00-\x1f\x7f-\xff]/g, '.');
    found.push({ offset: '0x' + idx.toString(16), context });
    idx += t.length;
    if (found.length >= 8) break;
  }
  if (found.length > 0) {
    console.log(`\nTerm "${t}" found ${found.length} times:`);
    found.forEach(f => console.log(`  ${f.offset}: ${f.context}`));
  }
});
