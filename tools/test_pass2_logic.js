// Let's trace lines 0xb17e to 0xb186 in p0 (offset 0xb0de + 0xa0 = 0xb17e)
// Original at 0xb17e:
// 0xb17e: 26 2c        cmp r4, #0x26 (38)
// 0xb180: da d3        bcc 0xb138
// 0xb182: 0c b0        add sp, #0x30
// 0xb184: 00 20        movs r0, #0
// 0xb186: bd e8 f0 87  pop.w {r4-r10, pc}

// Total bytes from 0xb17e to 0xb18a is 12 bytes!
// What if we change:
// 0xb17e: cmp r4, #30    -> 1e 2c (2 bytes)
// 0xb180: bcc 0xb138     -> da d3 (2 bytes)
//
// Now we check if we need to do Pass 2:
// cmp r7, #1             -> 01 2f (2 bytes)
// bne exit               -> 04 d1 (2 bytes)
// movs r7, #6            -> 06 27 (2 bytes)
// movs r4, #0            -> 00 24 (2 bytes)
// ldrh r5, [r6, #0x10]   -> b5 8a (2 bytes: reset x from widget->x)
// b 0xb138               -> xx e0 (2 bytes: jump to loop start!)
//
// exit:
// add sp, #0x30          -> 0c b0 (2 bytes)
// movs r0, #0            -> 00 20 (2 bytes)
// pop.w {r4-r10, pc}     -> bd e8 f0 87 (4 bytes)

console.log('Testing Pass 2 loop logic...');
