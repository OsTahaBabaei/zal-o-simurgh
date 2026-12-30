import puppeteer from 'puppeteer-core';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const html = `<!doctype html><html><body style="margin:0;background:#000"><canvas id="c" width="1080" height="1920" style="width:1080px;height:1920px"></canvas>
<script type="module">
import * as THREE from '/node_modules/three/build/three.module.js';
const renderer = new THREE.WebGLRenderer({canvas: document.getElementById('c'), antialias:true, preserveDrawingBuffer:true});
const s = new THREE.Scene(); s.background = new THREE.Color(0x102030);
const cam = new THREE.PerspectiveCamera(40, 1080/1920, 0.1, 100); cam.position.z = 5;
const g = new THREE.Mesh(new THREE.TorusKnotGeometry(1,0.35,128,32), new THREE.MeshStandardMaterial({color:0xffaa33, roughness:0.3, metalness:0.6}));
s.add(g); s.add(new THREE.DirectionalLight(0xffffff, 2)); s.add(new THREE.AmbientLight(0x334455, 2));
renderer.render(s, cam);
window.__ok = renderer.getContext().getParameter(renderer.getContext().VERSION) + ' | ' + (renderer.getContext().getExtension('WEBGL_debug_renderer_info') ? renderer.getContext().getParameter(renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) : 'n/a');
</script></body></html>`;
import http from 'http'; import fs from 'fs';
const server = http.createServer((req,res)=>{
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/test.html'){ res.writeHead(200,{'Content-Type':'text/html'}); res.end(html); return; }
  const f = path.join(root, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); res.end('nf'); return; }
  const ext = path.extname(f); const ct = {'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav'}[ext]||'application/octet-stream';
  res.writeHead(200,{'Content-Type':ct}); fs.createReadStream(f).pipe(res);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port = server.address().port;
const browser = await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:'new', args:['--use-gl=angle','--use-angle=d3d11','--enable-webgl','--ignore-gpu-blocklist','--enable-gpu-rasterization','--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
const page = await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:1});
page.on('console', m=>console.log('[console]', m.text()));
page.on('pageerror', e=>console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/test.html`, {waitUntil:'networkidle0'});
await page.waitForFunction('window.__ok !== undefined', {timeout: 20000});
console.log('WEBGL:', await page.evaluate('window.__ok'));
const t0 = Date.now();
await page.screenshot({path: path.join(root,'gen','webgl_test.png'), type:'png'});
console.log('screenshot ms', Date.now()-t0);
const t1 = Date.now();
for (let i=0;i<5;i++) await page.screenshot({type:'jpeg', quality:95});
console.log('jpeg avg ms', (Date.now()-t1)/5);
await browser.close(); server.close();
