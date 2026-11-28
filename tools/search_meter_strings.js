const fs = require('fs');
const fw = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// Look for strings related to meter, vu, level, cpu, dsp, ram, load
const s = fw.toString('latin1');
const re = /(meter|level|vumeter|vu_meter|in_meter|out_meter|dsp_load|cpu_load|dsp_usage|ram_usage|left|right|input_level|output_level)[a-zA-Z0-9_\-\.]{0,30}/gi;

let m;
const found = new Set();
while ((m = re.exec(s))) {
  found.add(m[0]);
}

console.log('Matches found in Partition 0:', Array.from(found));
