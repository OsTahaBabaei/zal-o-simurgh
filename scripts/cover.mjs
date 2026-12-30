// Renders the cover: 1080x1920 sticker-collage poster with title «پدری که پسرش را دور انداخت»
import puppeteer from 'puppeteer-core';
import path from 'path'; import fs from 'fs'; import http from 'http'; import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url)); const root = path.resolve(__dirname, '..');
const out = process.argv[2];
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:'Vazirmatn';src:url('Vazirmatn-Black.woff2') format('woff2');font-weight:900}
body{margin:0;background:#000}canvas{display:block;width:1080px;height:1920px}
</style></head><body><canvas id="c" width="1080" height="1920"></canvas>
<script type="module">
import { drawSamFront, drawSamProfile, drawZalBaby } from './js/chars.js';
import { drawSimurgh } from './js/paint.js';
import { drawFeather, drawCloud, glow } from './js/paint.js';
import { paperTexture } from './js/paint.js';
import { makeSticker, paperBg, drawShamseh, fullCanvasOf, drawGoldText, drawTazhibFrame } from './js/sticker.js';
const c = document.getElementById('c'), g = c.getContext('2d');
await document.fonts.load('900 60px Vazirmatn'); await document.fonts.ready;
// background paper + wash (cold blue top → fire gold bottom)
g.save(); g.translate(0, 0);
paperTexture(g, 1080, 1920, { base: '#efe2c4', seed: 12 });
const gr = g.createLinearGradient(0, 0, 0, 1920); gr.addColorStop(0, 'rgba(18,44,84,0.72)'); gr.addColorStop(0.45, 'rgba(40,86,128,0.5)'); gr.addColorStop(0.62, 'rgba(180,110,40,0.45)'); gr.addColorStop(1, 'rgba(240,150,40,0.62)');
g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
// sunburst watermark
g.save(); g.globalAlpha = 0.10; drawShamseh(g, 540, 880, 520, { tone: 'gold', petals: 28, lw: 4 }); g.restore();
g.restore();
// tazhib frame (drawn on full-size canvas)
const frame = fullCanvasOf(gg => drawTazhibFrame(gg, { tone: 'gold' }));
g.drawImage(frame, -160, -200, 1400, 2320, 0, 0, 1080, 1920);
// helper: stamp a sticker with white outline + shadow at (cx,cy) with scale
const stamp = (st, cx, cy, sc, rot = 0) => { g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(sc, sc); g.drawImage(st.canvas, -st.cx, -st.cy); g.restore(); };
// stickers
const babySt = makeSticker(300, 360, gg => { drawZalBaby(gg, { x: 0, y: 0, s: 0.5, eyes: 'closed', swaddle: true }); }, { outline: 12, blur: 18, offsetY: 10 });
const samSt = makeSticker(760, 980, gg => { gg.translate(0, -40); drawSamFront(gg, { x: 0, y: 0, s: 0.98, mood: 'sorrow', crown: true, tears: 0.9, glowA: 0.3 }); }, { outline: 14, blur: 26, offsetY: 14, doubleOutline: 5 });
const simSt = makeSticker(1400, 1120, gg => { gg.save(); gg.translate(0, 40); drawSimurgh(gg, { x: 0, y: 0, s: 1.32, wing: 0.66, tailSpread: 0.34, lw: 5 }); gg.restore(); }, { outline: 18, blur: 34, offsetY: 18, doubleOutline: 6 });
const feSt = makeSticker(520, 240, gg => { drawFeather(gg, -200, 0, 400, 0, { c1: '#f8e08e', c2: '#2aa7a0', c3: '#ff6a2a', tip: '#fff3c4', glowA: 0, ink: '#1a120e' }); }, { outline: 13, blur: 22, offsetY: 12 });
const cloudSt = makeSticker(440, 200, gg => drawCloud(gg, 0, 0, 1.3, { color: '#e9f6f4', line: '#1f5a66' }), { outline: 12, blur: 20, offsetY: 12 });
// mid cloud row
stamp(cloudSt, 150, 1220, 1.15, -0.05); stamp(cloudSt, 920, 1600, 1.2, 0.06);
// Sam (big, left-bottom) and Simurgh (top-right) with baby in flight
stamp(simSt, 690, 770, 0.72, 0.02);
stamp(samSt, 300, 1540, 0.84, -0.03);
stamp(babySt, 775, 1360, 1.45, 0.08);
stamp(feSt, 850, 1090, 0.8, -0.5);
// title block: «پدری که پسرش را دور انداخت» — 2 lines, gold with strong ink outline
g.save(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
const drawTitleLine = (txt, y, px) => {
  g.font = '900 ' + px + 'px Vazirmatn'; g.lineJoin = 'round';
  // dark ribbon behind
  const w = g.measureText(txt).width;
  g.save(); g.fillStyle = 'rgba(10,7,14,0.78)'; const rx = 540 - w / 2 - 40, ry = y - px * 0.72, rw = w + 80, rh = px * 1.44; g.beginPath(); g.roundRect(rx, ry, rw, rh, 40); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(249,226,154,0.85)'; g.stroke(); g.restore();
  // shadow + outline
  g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 16; g.shadowOffsetY = 8; g.strokeStyle = '#1a0f08'; g.lineWidth = px * 0.16; g.strokeText(txt, 540, y); g.shadowColor = 'transparent'; g.restore();
  g.fillStyle = '#1a0f08'; g.strokeText(txt, 540, y);
  const tg = g.createLinearGradient(0, y - px * 0.55, 0, y + px * 0.55); tg.addColorStop(0, '#fff6c4'); tg.addColorStop(0.35, '#ffd24a'); tg.addColorStop(0.62, '#e89a22'); tg.addColorStop(0.82, '#ffe08a'); tg.addColorStop(1, '#c57a1a');
  g.fillStyle = tg; g.fillText(txt, 540, y);
};
drawTitleLine('پدری که پسرش را', 238, 86);
drawTitleLine('دور انداخت', 362, 112);
g.restore();
// small footer: زال و سیمرغ · شاهنامه
g.save(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 42px Vazirmatn';
g.save(); g.fillStyle = 'rgba(10,7,14,0.78)'; g.beginPath(); g.roundRect(540-230, 1830, 460, 64, 30); g.fill(); g.strokeStyle = 'rgba(249,226,154,0.85)'; g.lineWidth = 4; g.stroke(); g.restore(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,10,6,0.9)'; g.lineWidth = 8; g.strokeText('زال و سیمرغ  ·  شاهنامه', 540, 1863); g.fillStyle = '#ffe9a8'; g.fillText('زال و سیمرغ  ·  شاهنامه', 540, 1863); g.restore();
window.__done = true;
</script></body></html>`;
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); if (u === '/cover.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); return; } const f = path.join(root, 'video', u); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--no-sandbox', '--hide-scrollbars'] });
const page = await browser.newPage(); await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 400)));
await page.goto(`http://127.0.0.1:${port}/cover.html`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.__done === true', { timeout: 60000 });
await page.screenshot({ path: out, type: 'png' });
console.log('cover saved', out);
await browser.close(); server.close();
