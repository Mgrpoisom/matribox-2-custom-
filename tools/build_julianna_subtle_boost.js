const fs = require('fs');

const baseFile = 'F:/Downloads/QME-100_JULIANNA_V2_SOUND_PERFECT.bin';
const downloadTarget = 'F:/Downloads/QME-100_JULIANNA_V2_SUBTLE_BOOST.bin';
const modTarget = 'F:/Downloads/QME-100_JULIANNA_MOD_V1.3.0.bin';

console.log('=== CRIANDO VERSÃO SUBTLE BOOST (+35% DEPTH SEGURO) ===');

const fw = fs.readFileSync(baseFile);

// 1. Modificar APENAS o unpacker de Depth de 0.010 para 0.0135 (+35% sutil)
// 0x4fb818
const originalDepth = fw.readFloatLE(0x4fb818);
console.log('Depth original:', originalDepth);

const SAFE_BOOST_DEPTH = 0.0135; // +35% de excursão: audível e sutil, 100% dentro do buffer de 250
fw.writeFloatLE(SAFE_BOOST_DEPTH, 0x4fb818);
console.log('Novo Depth seguro gravado:', fw.readFloatLE(0x4fb818));

// Rate e Setup mantidos 100% intactos de fábrica para estabilidade absoluta
fs.writeFileSync(downloadTarget, fw);
fs.writeFileSync(modTarget, fw);

console.log('[+] Sucesso! Arquivos gerados:');
console.log('  1.', downloadTarget);
console.log('  2.', modTarget);
