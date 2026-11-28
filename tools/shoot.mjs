// Takes the site's screenshots from a running `node serve.ts` (port 8080) with headless Chrome over the DevTools
// protocol, so a phone view is a true 390 px mobile viewport (Chrome's --window-size can't go that narrow).
// Writes JPEGs to screenshots/; each must stay under 256 KiB. Usage: node tools/shoot.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, statSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://localhost:8080/';
const SHOTS = [
  { file: '1-deals.jpg', route: '#/', w: 1280, h: 800 },
  { file: '2-filtered.jpg', route: '#/?store=Amazon,Target&min=30&v=new-low&sort=pct', w: 1280, h: 800 },
  { file: '3-deal.jpg', route: '#/deal/dewalt-12-inch-double-bevel-sliding-compound-miter-saw-dws780-home-depot', w: 1280, h: 800 },
  { file: '4-phone.jpg', route: '#/?cat=Audio', w: 390, h: 844, mobile: true },
];

const profile = mkdtempSync(join(tmpdir(), 'lowball-shot-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pageSocket() {
  for (let i = 0; i < 50; i++) {
    try {
      const targets = await (await fetch('http://127.0.0.1:9333/json')).json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await pageSocket());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 1;
const pending = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (pending.has(msg.id)) {
    pending.get(msg.id)(msg.result);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) => new Promise((resolve) => {
  const id = nextId++;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});

for (const shot of SHOTS) {
  await send('Emulation.setDeviceMetricsOverride', { width: shot.w, height: shot.h, deviceScaleFactor: 1, mobile: !!shot.mobile });
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: BASE + shot.route });
  await sleep(1200);
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  const out = join('screenshots', shot.file);
  writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(shot.file, `${shot.w}x${shot.h}`, statSync(out).size, 'bytes');
}

ws.close();
chrome.kill();
await sleep(300);
rmSync(profile, { recursive: true, force: true });
