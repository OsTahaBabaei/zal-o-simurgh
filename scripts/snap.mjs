// Capture frames at given times from video/index.html via DirectorTimeline.setTime(t).
// usage: node scripts/snap.mjs <outdir> <t1,t2,...> [--scale 0.5] [--nosub] [--prefix f]
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = process.argv[2];
const times = process.argv[3].split(',').map(Number);
const scale = parseFloat((process.argv.find(a => a.startsWith('--scale=')) || '--scale=1').split('=')[1]);
const prefix = (process.argv.find(a => a.startsWith('--prefix=')) || '--prefix=f').split('=')[1];
fs.mkdirSync(outDir, { recursive: true });
const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(root, 'video', u === '/' ? 'index.html' : u);
  if (!f.startsWith(path.join(root, 'video'))) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf ' + u); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', '--disable-gpu-vsync'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
let errs = 0;
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (!t.includes('404')) { console.log('[console]', m.type(), t.slice(0, 400)); } } });
page.on('pageerror', e => { errs++; console.log('[pageerror]', e.message.slice(0, 600)); });
const t0 = Date.now();
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0' });
try { await page.waitForFunction('window.__ready === true', { timeout: 60000 }); } catch (e) { console.log('READY TIMEOUT'); }
console.log('loaded in', Date.now() - t0, 'ms');
for (const t of times) {
  const t1 = Date.now();
  const info = await page.evaluate((tt) => { const p = window.DirectorTimeline.setTime(tt); return { beat: document.title, pill: p ? p.words.map(w => w.w).join(' ') : null }; }, t);
  await new Promise(r => setTimeout(r, 60));
  const out = path.join(outDir, `${prefix}_${t.toFixed(2).replace('.', '_')}.jpg`);
  await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
  console.log(`t=${t} (${Date.now() - t1}ms) pill="${info.pill}" -> ${path.basename(out)}`);
}
console.log('errors:', errs);
await browser.close(); server.close();
