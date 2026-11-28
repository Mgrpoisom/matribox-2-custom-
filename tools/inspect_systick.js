const fs = require('fs');
const p0 = fs.readFileSync('firmware/extracted/partition_0_core_dsp.bin');

// In FreeRTOS, vTaskSwitchContext or xTaskIncrementTick increments xTickCount
// Search for SysTick interrupt handler:
// SysTick_Handler (usually vector 15 in Cortex-M)
// In P0 header, let's see what is at vector table offsets:
console.log('Inspecting vector table entries in P0:');
for (let i = 0; i < 64; i += 4) {
  const val = p0.readUInt32LE(i);
  console.log(`Vector ${i/4} (0x${i.toString(16).padStart(2, '0')}): 0x${val.toString(16)}`);
}
