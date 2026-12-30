// Final renderer: deterministic frame capture at 30fps via DirectorTimeline.setTime(t), piped into FFmpeg.
// usage: node scripts/render.mjs <out.mp4> <audio.wav> [fps=30] [startSec=0] [endSec=end] [--jpeg=0.95] [--size=1080x1920]
import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const out = process.argv[2], audio = process.argv[3];
const fps = parseInt(process.argv[4] || '30', 10);
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const jpegQ = parseFloat(arg('jpeg', '0.96'));
const DUR = 67.81;
const startSec = parseFloat(arg('start', '0')), endSec = parseFloat(arg('end', String(DUR)));
const previewW = parseInt(arg('preview', '0'), 10); // if >0, render at scaled size (1080->previewW) for quick review

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(root, 'video', u === '/' ? 'index.html' : u);
  if (!f.startsWith(path.join(root, 'video'))) { res.writeHead(403); res.end(); return; }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
  args: ['--use-gl=angle', '--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox', '--hide-scrollbars', '--allow-file-access-from-files', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--force-device-scale-factor=1', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  protocolTimeout: 600000,
});
const page = await browser.newPage();
const vw = previewW > 0 ? previewW : 1080, vh = previewW > 0 ? Math.round(previewW * 1920 / 1080) : 1920;
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 400)));
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('favicon')) console.log('[console.error]', m.text().slice(0, 300)); });
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.__ready === true', { timeout: 120000 });

const cdp = await page.createCDPSession();
const frames = Math.round((endSec - startSec) * fps);

const ffArgs = ['-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(fps), '-i', '-',
  '-i', audio,
  '-filter_complex', `[0:v]scale=1080:1920:flags=lanczos,format=yuv420p[v];[1:a]atrim=start=${startSec}:end=${endSec},asetpts=PTS-STARTPTS,aresample=48000[a]`,
  '-map', '[v]', '-map', '[a]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(fps), '-g', String(fps * 2), '-bf', '2', '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
  '-shortest', out];
const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
let ffClosed = false; ff.on('close', () => { ffClosed = true; });

const t0 = Date.now();
let lastBeat = '';
for (let i = 0; i < frames; i++) {
  const t = startSec + i / fps;
  // advance the timeline (await ensures the beat is built before capture)
  const info = await page.evaluate((tt) => { const p = window.DirectorTimeline.setTime(tt); return p ? p.words.map(w => w.w).join(' ') : ''; }, t);
  // capture the composited page (gl canvas + 2d overlay) as jpeg via CDP
  const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: Math.round(jpegQ * 100), captureBeyondViewport: false, optimizeForSpeed: true });
  const buf = Buffer.from(shot.data, 'base64');
  if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  if (ffClosed) { console.log('ffmpeg closed early at frame', i); break; }
  if (i % 30 === 0) { const el = (Date.now() - t0) / 1000; console.log(`frame ${i}/${frames} t=${t.toFixed(2)}s  ${(i / Math.max(el, 0.001)).toFixed(1)} fps  eta ${((frames - i) / Math.max(i / el, 0.001)).toFixed(0)}s`); }
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await browser.close(); server.close();
console.log('DONE', out, 'in', ((Date.now() - t0) / 1000).toFixed(1), 's');
