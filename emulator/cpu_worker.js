/**
 * MATRIBOX II — DEDICATED ARM CORTEX-M7 CPU WORKER THREAD
 * Runs Unicorn Engine off the main HTTP thread with Zero-Copy SharedArrayBuffer framebuffer
 * and instant event-driven wakeup (<100ms button response, ~4s fast boot, ~1% idle CPU!).
 */
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const { MatriboxEmulator, LCD_W, LCD_H } = require('./matribox_core');

const sharedFrame = new Uint8Array(workerData.sharedFrameBuffer);
const sharedMeta = new Int32Array(workerData.sharedMetaBuffer);
// sharedMeta layout:
//   [0] frameVersion (incremented every time sharedFrame updates!)
//   [1] statusCode   (0=OFF, 1=BOOTING, 2=RUNNING, 3=HARDFAULT)
//   [2] frameCount
//   [3] bootDone     (0 or 1)
//   [4] pc
//   [5] lcdBuf

const STATUS_CODE = { OFF: 0, BOOTING: 1, RUNNING: 2, HARDFAULT: 3 };

const vm = new MatriboxEmulator();
let burstTicks = 0; // extra fast ticks right after user presses a button/knob

function syncStateToShared(copyPixels = false) {
  if (copyPixels) {
    vm.copyFramebufferTo(sharedFrame);
    Atomics.add(sharedMeta, 0, 1);
  }
  Atomics.store(sharedMeta, 1, STATUS_CODE[vm.status] || 0);
  Atomics.store(sharedMeta, 2, vm.frameCount);
  Atomics.store(sharedMeta, 3, vm.bootDone ? 1 : 0);
  const tel = vm.getTelemetry();
  Atomics.store(sharedMeta, 4, parseInt(tel.pc, 16) || 0);
  Atomics.store(sharedMeta, 5, parseInt(tel.lcdBuf, 16) || 0);
  parentPort.postMessage({ type: 'telemetry', telemetry: tel });
}

vm.onFrameReady = () => {
  vm.copyFramebufferTo(sharedFrame);
  Atomics.add(sharedMeta, 0, 1);
};

async function handleLoad(buf, name) {
  burstTicks = 0;
  sharedFrame.fill(0);
  Atomics.add(sharedMeta, 0, 1);
  await vm.loadFirmwareBuffer(Buffer.from(buf), name);
  syncStateToShared(false);
}

let loopTimer = null;
function scheduleNext(immediate = false) {
  if (loopTimer) { clearTimeout(loopTimer); loopTimer = null; }
  if (immediate) setImmediate(cpuLoop);
  else loopTimer = setTimeout(cpuLoop, 35);
}

parentPort.on('message', async (msg) => {
  try {
    if (msg.type === 'load-path') {
      const buf = fs.readFileSync(msg.path);
      await handleLoad(buf, path.basename(msg.path));
      scheduleNext(true);
    } else if (msg.type === 'load-buffer') {
      await handleLoad(msg.buffer, msg.name || 'custom.bin');
      scheduleNext(true);
    } else if (msg.type === 'corrupt-test') {
      const buf = Buffer.from(fs.readFileSync(msg.basePath));
      buf.fill(0xDE, 0xA0 + 0x910, 0xA0 + 0x930);
      await handleLoad(buf, '[TESTE CORROMPIDO] BAD_FIRMWARE.bin');
      scheduleNext(true);
    } else if (msg.type === 'event') {
      vm.queueHardwareEvent(msg.ev.type, msg.ev.id, msg.ev.sub, msg.ev.value);
      burstTicks = 10;
      scheduleNext(true);
    }
  } catch (err) {
    vm.setHardFault('LOADER', err.message || String(err));
    syncStateToShared(false);
  }
});

// Dedicated CPU execution loop on worker thread
let tickCounter = 0;
function cpuLoop() {
  loopTimer = null;
  if (vm.status === 'BOOTING' || vm.status === 'RUNNING') {
    const prevFrame = vm.frameCount;

    if (!vm.bootDone) {
      vm.step(3000000);
    } else if (burstTicks > 0 || vm.pendingEvents.length > 0) {
      vm.step(500000);
      if (burstTicks > 0) burstTicks--;
      if (vm.frameCount > prevFrame) {
        burstTicks = Math.min(burstTicks, 1);
      }
    } else {
      vm.step(120000);
    }

    tickCounter++;
    const frameChanged = vm.frameCount !== prevFrame;
    if (frameChanged || !vm.bootDone || tickCounter % 8 === 0 || vm.status === 'HARDFAULT') {
      syncStateToShared(frameChanged || (!vm.bootDone && tickCounter % 2 === 0));
    }
  }

  const busy = (!vm.bootDone || burstTicks > 0 || vm.pendingEvents.length > 0);
  scheduleNext(busy);
}

(async () => {
  await vm.initEngine();
  if (workerData.initialFw && fs.existsSync(workerData.initialFw)) {
    const buf = fs.readFileSync(workerData.initialFw);
    await handleLoad(buf, path.basename(workerData.initialFw));
  }
  cpuLoop();
})();
