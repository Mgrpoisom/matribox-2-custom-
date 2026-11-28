const fs = require('fs');

// Test assembling Cave 1 code:
// Cave 1 is at SDRAM 0x8001a0b0
// gui_fill_rect is at ITCM 0x0001d574 (Thumb address 0x0001d575)

// In Thumb-2:
// push {r4, lr}        -> b5 10 (2 bytes)
// cmp r5, #200         -> c8 2d (2 bytes)
// bcs draw_single      -> 07 d2 (2 bytes: +14 bytes)

// OUT meter:
// movs r1, #1          -> 01 21 (2 bytes)
// movs r3, #4          -> 04 23 (2 bytes)
// ldr r4, =0x0001d575  -> ldr r4, [pc, #...]
// blx r4               -> a0 47 (2 bytes)

// movs r1, #6          -> 06 21 (2 bytes)
// movs r3, #9          -> 09 23 (2 bytes)
// ldr r4, =0x0001d575  -> ldr r4, [pc, #...]
// blx r4               -> a0 47 (2 bytes)
// pop {r4, pc}         -> bd 10 (2 bytes)

// draw_single:
// movs r1, #4          -> 04 21 (2 bytes)
// movs r3, #9          -> 09 23 (2 bytes)
// ldr r4, =0x0001d575  -> ldr r4, [pc, #...]
// blx r4               -> a0 47 (2 bytes)
// pop {r4, pc}         -> bd 10 (2 bytes)

console.log('Assembling Cave 1 routine...');
