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
  const out=[];
  window.DirectorTimeline.setTime(4.6);
  const st = window.__stage; if(!st) return 'no stage exposed';
  const L = st.layer('b2_sam_front');
  // project center of the layer mesh & a point 400 design px above face
  const V = st.camera.position.constructor;
  const p = new V(); L.mesh.getWorldPosition(p);
  out.push({layerPos:[p.x,p.y,p.z], opacity:L.mat.opacity, rot:L.mesh.rotation.z, scale:[L.mesh.scale.x,L.mesh.scale.y], cam:[st.camera.position.x,st.camera.position.y,st.camera.position.z], fov:st.camera.fov});
  return out;
});
console.log(JSON.stringify(res));
await browser.close(); server.close();
