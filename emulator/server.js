/**
 * MATRIBOX II (QME-100) — FAST MULTI-THREADED DESKTOP EMULATOR SERVER
 * - Unicorn ARM Cortex-M7 runs on a dedicated Worker Thread (zero HTTP blocking!)
 * - Zero-copy SharedArrayBuffer framebuffer + 204 No Content when screen is unchanged
 * - Opens cleanly as a standalone Windows Desktop App window!
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Worker } = require('worker_threads');
const { LCD_W, LCD_H } = require('./matribox_core');

const PORT = 3456;
const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_FW = process.argv[2] || 'F:/Downloads/QME-100_JULIANNA_PURE_CLEAN.bin';
const INITIAL_FW = fs.existsSync(DEFAULT_FW)
  ? DEFAULT_FW
  : 'F:/a-projetos/matribox 2 custom/QME-100_FW_USB_V1.3.0.bin';

// Zero-copy shared memory between ARM CPU worker and HTTP server
const sharedFrameBuffer = new SharedArrayBuffer(LCD_W * LCD_H * 4);
const sharedMetaBuffer = new SharedArrayBuffer(16 * 4);
const sharedFrameView = Buffer.from(sharedFrameBuffer);
const sharedMeta = new Int32Array(sharedMetaBuffer);

let latestTelemetry = {
  status: 'BOOTING',
  firmwareName: path.basename(INITIAL_FW),
  errorMessage: '',
  faultInfo: null,
  reachedMainLoop: false,
  pc: '0x0',
  lr: '0x0',
  sp: '0x0',
  lcdBuf: '0x0',
  frameCount: 0,
  ledsHex: '0000000000000000',
  lastEvents: []
};

const cpuWorker = new Worker(path.join(__dirname, 'cpu_worker.js'), {
  workerData: {
    sharedFrameBuffer,
    sharedMetaBuffer,
    initialFw: INITIAL_FW
  }
});

cpuWorker.on('message', (msg) => {
  if (msg.type === 'telemetry') {
    latestTelemetry = msg.telemetry;
  }
});
cpuWorker.on('error', (err) => {
  console.error('[CPU WORKER ERR]:', err);
});

function discoverFirmwares() {
  const results = [];
  const dirs = [
    { label: 'Downloads', dir: 'F:/Downloads' },
    { label: 'Repo Mod', dir: 'F:/a-projetos/matribox 2 custom/firmware/modified' },
    { label: 'Repo Stock', dir: 'F:/a-projetos/matribox 2 custom' }
  ];
  const seen = new Set();
  for (const d of dirs) {
    if (!fs.existsSync(d.dir)) continue;
    try {
      const files = fs.readdirSync(d.dir).filter(f => f.toLowerCase().endsWith('.bin') && !f.startsWith('temp_'));
      for (const f of files.sort()) {
        const full = path.join(d.dir, f);
        if (seen.has(full)) continue;
        seen.add(full);
        const st = fs.statSync(full);
        results.push({ label: `[${d.label}] ${f}`, name: f, path: full, size: st.size });
      }
    } catch (_) {}
  }
  return results;
}

function readBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', c => {
      total += c.length;
      if (total > maxBytes) { req.destroy(); reject(new Error('Body too large')); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const STATUS_NAMES = ['OFF', 'BOOTING', 'RUNNING', 'HARDFAULT'];

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const pathname = urlObj.pathname;

  try {
    if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
      const html = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && pathname === '/matribox_hd.jpg') {
      const img = fs.readFileSync(path.join(PUBLIC_DIR, 'matribox_hd.jpg'));
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' });
      res.end(img);
      return;
    }

    if (req.method === 'GET' && pathname === '/api/firmwares') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ current: latestTelemetry.firmwareName, list: discoverFirmwares() }));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/telemetry') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(latestTelemetry));
      return;
    }

    // Ultra-fast dirty-checked Framebuffer endpoint (returns 204 if unchanged!)
    if (req.method === 'GET' && pathname === '/api/frame') {
      const clientV = Number(urlObj.searchParams.get('v') || -1);
      const curV = Atomics.load(sharedMeta, 0);
      const stCode = Atomics.load(sharedMeta, 1);
      const frames = Atomics.load(sharedMeta, 2);
      const bootDone = Atomics.load(sharedMeta, 3);
      const pc = (Atomics.load(sharedMeta, 4) >>> 0).toString(16);
      const fb = (Atomics.load(sharedMeta, 5) >>> 0).toString(16);
      const stName = STATUS_NAMES[stCode] || latestTelemetry.status || 'BOOTING';

      const headers = {
        'Cache-Control': 'no-store',
        'X-Emu-Ver': String(curV),
        'X-Emu-Status': stName,
        'X-Emu-BootDone': String(bootDone),
        'X-Emu-Frames': String(frames),
        'X-Emu-PC': '0x' + pc,
        'X-Emu-LcdBuf': '0x' + fb,
        'X-Emu-Leds': latestTelemetry.ledsHex || '0000000000000000',
        'X-Emu-Fw': encodeURIComponent(latestTelemetry.firmwareName || ''),
        'X-Emu-Error': encodeURIComponent(latestTelemetry.errorMessage || '')
      };

      if (clientV === curV) {
        res.writeHead(204, headers);
        res.end();
        return;
      }

      headers['Content-Type'] = 'application/octet-stream';
      res.writeHead(200, headers);
      res.end(sharedFrameView);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/event') {
      const raw = await readBody(req, 64 * 1024);
      const ev = JSON.parse(raw.toString('utf8'));
      cpuWorker.postMessage({
        type: 'event',
        ev: {
          type: Number(ev.type) || 0,
          id: Number(ev.id) || 0,
          sub: Number(ev.sub) || 0,
          value: Number(ev.value) || 0
        }
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
      return;
    }

    if (req.method === 'POST' && pathname === '/api/load-path') {
      const raw = await readBody(req, 64 * 1024);
      const body = JSON.parse(raw.toString('utf8'));
      if (!body.path || !fs.existsSync(body.path)) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: 'Arquivo não encontrado' }));
        return;
      }
      cpuWorker.postMessage({ type: 'load-path', path: body.path });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, name: path.basename(body.path) }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/upload') {
      const name = decodeURIComponent(req.headers['x-filename'] || 'uploaded_custom.bin');
      const buf = await readBody(req, 8 * 1024 * 1024);
      cpuWorker.postMessage({ type: 'load-buffer', buffer: buf, name });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, name }));
      return;
    }

    if (req.method === 'POST' && pathname === '/api/corrupt-test') {
      cpuWorker.postMessage({ type: 'corrupt-test', basePath: INITIAL_FW });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{"ok":true}');
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: err.message }));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('╔══════════════════════════════════════════════════════════════════════╗');
  console.log('║  SONICAKE MATRIBOX II — DESKTOP EMULATOR (MULTI-THREAD FAST ENGINE)  ║');
  console.log(`║  URL: http://127.0.0.1:${PORT}                                         ║`);
  console.log('╚══════════════════════════════════════════════════════════════════════╝');
});
