// Sweep the entire timeline at a fixed step to catch runtime errors fast.
import puppeteer from 'puppeteer-core';
import path from 'path'; import fs from 'fs'; import http from 'http'; import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url)); const root = path.resolve(__dirname, '..');
const step = parseFloat(process.argv[2] || '0.1');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(root, 'video', u === '/' ? 'index.html' : u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--no-sandbox', '--allow-file-access-from-files'] });
const page = await browser.newPage(); await page.setViewport({ width: 1080, height: 1920 });
let errs = [];
page.on('pageerror', e => { errs.push(e.message.slice(0, 200)); });
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.__ready===true', { timeout: 60000 });
let bad = 0;
for (let t = 0; t <= 67.8; t += step) {
  errs = [];
  try { await page.evaluate((tt) => { window.DirectorTimeline.setTime(tt); }, t); } catch (e) { errs.push('EVAL: ' + e.message.slice(0, 120)); }
  if (errs.length) { bad++; console.log('ERR at t=' + t.toFixed(2), [...new Set(errs)].join(' | ')); if (bad > 25) break; }
}
console.log('sweep done, error points:', bad);
await browser.close(); server.close();
