const fs = require('fs');

const binPath = fs.existsSync('firmware/extracted/partition_0_core_dsp.bin') 
  ? 'firmware/extracted/partition_0_core_dsp.bin' 
  : 'F:/a-projetos/matribox 2 custom/firmware/extracted/partition_0_core_dsp.bin';
const p0 = fs.readFileSync(binPath);

function decodeRegList(mask, extraBit, extraReg) {
  const regs = [];
  for (let i = 0; i < 8; i++) {
    if ((mask >> i) & 1) regs.push(`r${i}`);
  }
  if (extraBit) regs.push(extraReg);
  return '{' + regs.join(', ') + '}';
}

function decodeRegList16(mask) {
  const regs = [];
  for (let i = 0; i < 16; i++) {
    if ((mask >> i) & 1) regs.push(i === 14 ? 'lr' : (i === 15 ? 'pc' : `r${i}`));
  }
  return '{' + regs.join(', ') + '}';
}

function decodeCond(cond) {
  const conds = ['eq', 'ne', 'cs', 'cc', 'mi', 'pl', 'vs', 'vc', 'hi', 'ls', 'ge', 'lt', 'gt', 'le', '', ''];
  return conds[cond] || '';
}

function disasmThumb(buf, baseAddr, count) {
  let offset = baseAddr;
  const end = baseAddr + count;
  
  while (offset < end && offset + 2 <= buf.length) {
    const pc = offset + 4;
    const w1 = buf.readUInt16LE(offset);
    
    // Check for 32-bit Thumb instruction
    const prefix = w1 >> 11;
    if (prefix === 0b11101 || prefix === 0b11110 || prefix === 0b11111) {
      if (offset + 4 > buf.length) break;
      const w2 = buf.readUInt16LE(offset + 2);
      const hex = buf.slice(offset, offset + 4).toString('hex');
      let text = `unknown_32 (w1=0x${w1.toString(16)} w2=0x${w2.toString(16)})`;
      
      // BL / BLX
      if ((w1 & 0xF800) === 0xF000 && ((w2 & 0xD000) === 0xD000 || (w2 & 0xD000) === 0xC000)) {
        const s = (w1 >> 10) & 1;
        const j1 = (w2 >> 13) & 1;
        const j2 = (w2 >> 11) & 1;
        const imm10 = w1 & 0x3FF;
        const imm11 = w2 & 0x7FF;
        const i1 = (~(j1 ^ s)) & 1;
        const i2 = (~(j2 ^ s)) & 1;
        let imm25 = (s << 24) | (i1 << 23) | (i2 << 22) | (imm10 << 12) | (imm11 << 1);
        if (s) imm25 = imm25 - (1 << 25);
        const target = pc + imm25;
        const isBlx = (w2 & 0x1000) === 0;
        text = `${isBlx ? 'blx' : 'bl'} 0x${target.toString(16)}`;
      }
      // PUSH.W / STMDB sp!
      else if (w1 === 0xE92D) {
        text = `push.w ${decodeRegList16(w2)}`;
      }
      // POP.W / LDMIA sp!
      else if (w1 === 0xE8BD) {
        text = `pop.w ${decodeRegList16(w2)}`;
      }
      // MOVW
      else if ((w1 & 0xFBF0) === 0xF240 && (w2 & 0x8000) === 0) {
        const i = (w1 >> 10) & 1;
        const imm4 = w1 & 0xF;
        const imm3 = (w2 >> 12) & 7;
        const rd = (w2 >> 8) & 0xF;
        const imm8 = w2 & 0xFF;
        const imm16 = (imm4 << 12) | (i << 11) | (imm3 << 8) | imm8;
        text = `movw r${rd}, #0x${imm16.toString(16)}`;
      }
      // MOVT
      else if ((w1 & 0xFBF0) === 0xF2C0 && (w2 & 0x8000) === 0) {
        const i = (w1 >> 10) & 1;
        const imm4 = w1 & 0xF;
        const imm3 = (w2 >> 12) & 7;
        const rd = (w2 >> 8) & 0xF;
        const imm8 = w2 & 0xFF;
        const imm16 = (imm4 << 12) | (i << 11) | (imm3 << 8) | imm8;
        text = `movt r${rd}, #0x${imm16.toString(16)}`;
      }
      // LDR.W / LDRB.W / LDRH.W (immediate)
      else if ((w1 & 0xFE50) === 0xF850 && (w1 & 0x0180) !== 0) {
        const rn = w1 & 0xF;
        const rt = (w2 >> 12) & 0xF;
        const imm12 = w2 & 0xFFF;
        const size = (w1 >> 7) & 3;
        const suffix = size === 0 ? 'b.w' : (size === 1 ? 'h.w' : '.w');
        text = `ldr${suffix} r${rt}, [r${rn}, #0x${imm12.toString(16)}]`;
      }
      // STR.W / STRB.W / STRH.W (immediate)
      else if ((w1 & 0xFE50) === 0xF840 && (w1 & 0x0180) !== 0) {
        const rn = w1 & 0xF;
        const rt = (w2 >> 12) & 0xF;
        const imm12 = w2 & 0xFFF;
        const size = (w1 >> 7) & 3;
        const suffix = size === 0 ? 'b.w' : (size === 1 ? 'h.w' : '.w');
        text = `str${suffix} r${rt}, [r${rn}, #0x${imm12.toString(16)}]`;
      }
      // LDRD / STRD
      else if ((w1 & 0xFE40) === 0xE840) {
        const rn = w1 & 0xF;
        const rt = (w2 >> 12) & 0xF;
        const rt2 = (w2 >> 8) & 0xF;
        const imm8 = (w2 & 0xFF) * 4;
        const isLdr = (w1 >> 4) & 1;
        text = `${isLdr ? 'ldrd' : 'strd'} r${rt}, r${rt2}, [r${rn}, #0x${imm8.toString(16)}]`;
      }
      // ADD.W / SUB.W (shifted register)
      else if ((w1 & 0xFFE0) === 0xEB00) {
        const rn = w1 & 0xF;
        const rd = (w2 >> 8) & 0xF;
        const rm = w2 & 0xF;
        const shiftType = (w2 >> 4) & 3;
        const shiftImm = ((w2 >> 12) & 7) | (((w2 >> 6) & 3) << 3);
        const shifts = ['lsl', 'lsr', 'asr', 'ror'];
        text = `add.w r${rd}, r${rn}, r${rm}${shiftImm ? `, ${shifts[shiftType]} #${shiftImm}` : ''}`;
      }
      // CMP.W (register)
      else if ((w1 & 0xFFF0) === 0xEBB0) {
        const rn = w1 & 0xF;
        const rm = w2 & 0xF;
        text = `cmp.w r${rn}, r${rm}`;
      }
      // CMP.W (immediate)
      else if ((w1 & 0xFFF0) === 0xF1B0) {
        const rn = w1 & 0xF;
        const imm8 = w2 & 0xFF;
        text = `cmp.w r${rn}, #0x${imm8.toString(16)}`;
      }
      // ADDS.W / SUBS.W (immediate)
      else if ((w1 & 0xFBE0) === 0xF110) {
        const rn = w1 & 0xF;
        const rd = (w2 >> 8) & 0xF;
        const imm8 = w2 & 0xFF;
        const isSub = (w1 >> 5) & 1;
        text = `${isSub ? 'subs.w' : 'adds.w'} r${rd}, r${rn}, #0x${imm8.toString(16)}`;
      }
      // B.W conditional
      else if ((w1 & 0xF800) === 0xF000 && (w2 & 0xD000) === 0x9000) {
        const s = (w1 >> 10) & 1;
        const cond = (w1 >> 6) & 0xF;
        const j1 = (w2 >> 13) & 1;
        const j2 = (w2 >> 11) & 1;
        const imm6 = w1 & 0x3F;
        const imm11 = w2 & 0x7FF;
        let imm21 = (s << 20) | (j2 << 19) | (j1 << 18) | (imm6 << 12) | (imm11 << 1);
        if (s) imm21 = imm21 - (1 << 21);
        const target = pc + imm21;
        text = `b${decodeCond(cond)}.w 0x${target.toString(16)}`;
      }
      // B.W unconditional
      else if ((w1 & 0xF800) === 0xF000 && (w2 & 0xD000) === 0x9000 && ((w1 >> 6) & 0xF) === 0xE) {
        // ...
      }

      console.log(`0x${offset.toString(16).padStart(6, '0')}:  ${hex.padEnd(10)}  ${text}`);
      offset += 4;
      continue;
    }
    
    // 16-bit Thumb instructions
    const hex = buf.slice(offset, offset + 2).toString('hex');
    let text = `unknown_16 (0x${w1.toString(16)})`;
    
    // IT (If-Then) block
    if ((w1 & 0xFF00) === 0xBF00 && (w1 & 0x0F) !== 0) {
      const cond = (w1 >> 4) & 0xF;
      const mask = w1 & 0xF;
      text = `it block (cond=${decodeCond(cond)}, mask=0x${mask.toString(16)})`;
    }
    // CMP rn, rm (0x4280..0x42BF)
    else if ((w1 & 0xFFC0) === 0x4280) {
      const rn = w1 & 7;
      const rm = (w1 >> 3) & 7;
      text = `cmp r${rn}, r${rm}`;
    }
    // High register ADD (0x4400)
    else if ((w1 & 0xFF00) === 0x4400) {
      const rm = (w1 >> 3) & 0xF;
      const rd = ((w1 >> 4) & 8) | (w1 & 7);
      text = `add r${rd}, r${rm}`;
    }
    // High register CMP (0x4500)
    else if ((w1 & 0xFF00) === 0x4500) {
      const rm = (w1 >> 3) & 0xF;
      const rn = ((w1 >> 4) & 8) | (w1 & 7);
      text = `cmp r${rn}, r${rm}`;
    }
    // PUSH / POP
    else if ((w1 & 0xFE00) === 0xB400) {
      text = `push ${decodeRegList(w1 & 0xFF, (w1 >> 8) & 1, 'lr')}`;
    } else if ((w1 & 0xFE00) === 0xBC00) {
      text = `pop ${decodeRegList(w1 & 0xFF, (w1 >> 8) & 1, 'pc')}`;
    }
    // MOV Rd, #imm8
    else if ((w1 & 0xF800) === 0x2000) {
      const rd = (w1 >> 8) & 7;
      const imm = w1 & 0xFF;
      text = `movs r${rd}, #0x${imm.toString(16)}`;
    }
    // CMP Rn, #imm8
    else if ((w1 & 0xF800) === 0x2800) {
      const rn = (w1 >> 8) & 7;
      const imm = w1 & 0xFF;
      text = `cmp r${rn}, #0x${imm.toString(16)}`;
    }
    // ADDS Rd, #imm8
    else if ((w1 & 0xF800) === 0x3000) {
      const rd = (w1 >> 8) & 7;
      const imm = w1 & 0xFF;
      text = `adds r${rd}, #0x${imm.toString(16)}`;
    }
    // SUBS Rd, #imm8
    else if ((w1 & 0xF800) === 0x3800) {
      const rd = (w1 >> 8) & 7;
      const imm = w1 & 0xFF;
      text = `subs r${rd}, #0x${imm.toString(16)}`;
    }
    // ADD / SUB reg/imm3
    else if ((w1 & 0xFE00) === 0x1800) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const rm = (w1 >> 6) & 7;
      text = `adds r${rd}, r${rn}, r${rm}`;
    } else if ((w1 & 0xFE00) === 0x1A00) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const rm = (w1 >> 6) & 7;
      text = `subs r${rd}, r${rn}, r${rm}`;
    } else if ((w1 & 0xFE00) === 0x1C00) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = (w1 >> 6) & 7;
      text = `adds r${rd}, r${rn}, #${imm}`;
    } else if ((w1 & 0xFE00) === 0x1E00) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = (w1 >> 6) & 7;
      text = `subs r${rd}, r${rn}, #${imm}`;
    }
    // High register / BX / BLX
    else if ((w1 & 0xFF00) === 0x4700) {
      const rm = (w1 >> 3) & 0xF;
      const isBlx = (w1 >> 7) & 1;
      text = `${isBlx ? 'blx' : 'bx'} r${rm}`;
    } else if ((w1 & 0xFF00) === 0x4600) {
      const rm = (w1 >> 3) & 0xF;
      const rd = ((w1 >> 4) & 8) | (w1 & 7);
      text = `mov r${rd}, r${rm}`;
    }
    // LDR Rd, [PC, #imm8*4]
    else if ((w1 & 0xF800) === 0x4800) {
      const rd = (w1 >> 8) & 7;
      const imm = (w1 & 0xFF) * 4;
      const target = (pc & ~3) + imm;
      const val = target + 4 <= buf.length ? buf.readUInt32LE(target) : 0;
      text = `ldr r${rd}, [pc, #0x${imm.toString(16)}] (=0x${val.toString(16)})`;
    }
    // STR / LDR [Rn, #imm5*4]
    else if ((w1 & 0xF800) === 0x6000) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = ((w1 >> 6) & 0x1F) * 4;
      text = `str r${rd}, [r${rn}, #0x${imm.toString(16)}]`;
    } else if ((w1 & 0xF800) === 0x6800) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = ((w1 >> 6) & 0x1F) * 4;
      text = `ldr r${rd}, [r${rn}, #0x${imm.toString(16)}]`;
    }
    // STRB / LDRB [Rn, #imm5]
    else if ((w1 & 0xF800) === 0x7000) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = (w1 >> 6) & 0x1F;
      text = `strb r${rd}, [r${rn}, #0x${imm.toString(16)}]`;
    } else if ((w1 & 0xF800) === 0x7800) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = (w1 >> 6) & 0x1F;
      text = `ldrb r${rd}, [r${rn}, #0x${imm.toString(16)}]`;
    }
    // STRH / LDRH [Rn, #imm5*2]
    else if ((w1 & 0xF800) === 0x8000) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = ((w1 >> 6) & 0x1F) * 2;
      text = `strh r${rd}, [r${rn}, #0x${imm.toString(16)}]`;
    } else if ((w1 & 0xF800) === 0x8800) {
      const rd = w1 & 7;
      const rn = (w1 >> 3) & 7;
      const imm = ((w1 >> 6) & 0x1F) * 2;
      text = `ldrh r${rd}, [r${rn}, #0x${imm.toString(16)}]`;
    }
    // STR / LDR [SP, #imm8*4]
    else if ((w1 & 0xF800) === 0x9000) {
      const rd = (w1 >> 8) & 7;
      const imm = (w1 & 0xFF) * 4;
      text = `str r${rd}, [sp, #0x${imm.toString(16)}]`;
    } else if ((w1 & 0xF800) === 0x9800) {
      const rd = (w1 >> 8) & 7;
      const imm = (w1 & 0xFF) * 4;
      text = `ldr r${rd}, [sp, #0x${imm.toString(16)}]`;
    }
    // ADD SP / SUB SP
    else if ((w1 & 0xFF80) === 0xB000) {
      const imm = (w1 & 0x7F) * 4;
      text = `add sp, #0x${imm.toString(16)}`;
    } else if ((w1 & 0xFF80) === 0xB080) {
      const imm = (w1 & 0x7F) * 4;
      text = `sub sp, #0x${imm.toString(16)}`;
    }
    // CBZ / CBNZ
    else if ((w1 & 0xF500) === 0xB100) {
      const rn = w1 & 7;
      const isCbnz = (w1 >> 11) & 1;
      const imm5 = ((w1 >> 3) & 0x1F) << 1;
      const i = ((w1 >> 9) & 1) << 6;
      const target = pc + (i | imm5);
      text = `${isCbnz ? 'cbnz' : 'cbz'} r${rn}, 0x${target.toString(16)}`;
    }
    // B<cond>
    else if ((w1 & 0xF000) === 0xD000 && ((w1 >> 8) & 0xF) < 0xE) {
      const cond = (w1 >> 8) & 0xF;
      let imm8 = w1 & 0xFF;
      if (imm8 & 0x80) imm8 = imm8 - 0x100;
      const target = pc + (imm8 * 2);
      text = `b${decodeCond(cond)} 0x${target.toString(16)}`;
    }
    // B unconditional
    else if ((w1 & 0xF800) === 0xE000) {
      let imm11 = w1 & 0x7FF;
      if (imm11 & 0x400) imm11 = imm11 - 0x800;
      const target = pc + (imm11 * 2);
      text = `b 0x${target.toString(16)}`;
    }

    console.log(`0x${offset.toString(16).padStart(6, '0')}:  ${hex.padEnd(10)}  ${text}`);
    offset += 2;
  }
}

const target = parseInt(process.argv[2] || '0x28ec4', 16);
const len = parseInt(process.argv[3] || '0xd4', 16);
console.log(`=== Disassembling 0x${target.toString(16)} (length: 0x${len.toString(16)}) ===`);
disasmThumb(p0, target, len);
