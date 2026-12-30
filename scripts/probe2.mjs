import puppeteer from 'puppeteer-core';
import path from 'path'; import fs from 'fs'; import http from 'http'; import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url)); const root = path.resolve(__dirname, '..');
const MIME={'.js':'text/javascript','.html':'text/html','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const u=decodeURIComponent(req.url.split('?')[0]);const f=path.join(root,'video',u==='/'?'index.html':u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r)); const port=server.address().port;
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--use-gl=angle','--use-angle=d3d11','--ignore-gpu-blocklist','--no-sandbox']});
const page=await browser.newPage(); await page.setViewport({width:1080,height:1920});
page.on('pageerror',e=>console.log('[pageerror]',e.message));
await page.goto(`http://127.0.0.1:${port}/index.html`,{waitUntil:'networkidle0'});
await page.waitForFunction('window.__ready===true',{timeout:60000});
const res = await page.evaluate(()=>{
  window.DirectorTimeline.setTime(1.2);
  const st = window.__stage;
  const cam = st.camera;
  return {cam:[cam.position.x,cam.position.y,cam.position.z], fov:cam.fov, rot:[cam.rotation.x,cam.rotation.y,cam.rotation.z], layers: st.layers.map(L=>({id:L.id, pos:[L.mesh.position.x.toFixed(1),L.mesh.position.y.toFixed(1),L.mesh.position.z], geo:[L.geo.parameters.width.toFixed(0),L.geo.parameters.height.toFixed(0)], c:[L.canvas.width,L.canvas.height]}))};
});
console.log(JSON.stringify(res,null,0));
await browser.close(); server.close();
