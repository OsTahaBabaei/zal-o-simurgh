// Sticker-collage middle beats: B2 palace, B3 Alborz, B4 baby in the snow, B6 nest, B8 time-pass, B9 dream, B10 gallop, B11 feather gift,
// B12 feather in fire, B13 smoke simurgh. Same timings as the approved table.
import { stage, beat, addFull } from './core.js';
import { W, H, CAM_Z } from './engine.js';
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, easeOut, easeIn, easeOutBack, key, mix, rgba, shade, frac, hash2 } from './util.js';
import { PAL, drawFeather, drawSimurgh, drawSimurghShadow, drawCloud, glow } from './paint.js';
import { drawSamFront, drawSamBack, drawSamProfile, drawZalBaby, drawZalYouth, drawTalon, drawHorse } from './chars.js';
import { makeSticker, addSticker, placeSticker, popState, peelState, smT, smJitter, paperBg, drawShamseh, drawTazhibFrame, fullCanvasOf, key2, SM_FPS } from './sticker.js';
import { stickers, mound } from './beats_collage.js';
import { FW, FH, FX0, FY0 } from './scenery.js';

// ---------- shared sticker builders ----------
const cloudSt = (s = 1.3, color = '#fbf6ea', line = '#3a4a5e', flip = 1) => makeSticker(Math.ceil(440 * s / 1.3), Math.ceil(200 * s / 1.3), g => drawCloud(g, 0, 0, s, { color, line, flip }), { outline: 12, blur: 20, offsetY: 12 });
function starBurstSt(color = '#ffd24a', r = 60) {
  return makeSticker(r * 2 + 20, r * 2 + 20, g => {
    g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? r * 0.48 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath();
    const gr = g.createRadialGradient(0, 0, 4, 0, 0, r); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(0.5, color); gr.addColorStop(1, '#e08a1a'); g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = '#7a3d0a'; g.lineJoin = 'round'; g.stroke();
  }, { outline: 10, blur: 14, offsetY: 8 });
}
function lampSt(tone = 'warm') {
  const c0 = tone === 'night' ? '#bfe0ff' : '#ffd98a', c1 = tone === 'night' ? '#4a7fc9' : '#e08a2a';
  return makeSticker(160, 320, g => {
    g.strokeStyle = '#8f5f17'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 150); g.lineTo(0, 24); g.stroke();
    g.beginPath(); g.moveTo(-40, 150); g.lineTo(40, 150); g.lineWidth = 14; g.strokeStyle = '#c9932d'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#3a1e08'; g.stroke();
    // bowl
    g.beginPath(); g.moveTo(-52, 22); g.quadraticCurveTo(0, 62, 52, 22); g.lineTo(36, -22); g.lineTo(-36, -22); g.closePath();
    const gr = g.createLinearGradient(0, -22, 0, 46); gr.addColorStop(0, '#f7dc82'); gr.addColorStop(1, '#a36f1f'); g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1e08'; g.stroke();
    // flame
    g.beginPath(); g.moveTo(0, -86); g.bezierCurveTo(26, -56, 30, -34, 0, -20); g.bezierCurveTo(-30, -34, -26, -56, 0, -86); g.closePath();
    const fg = g.createLinearGradient(0, -86, 0, -20); fg.addColorStop(0, '#fff6c4'); fg.addColorStop(0.5, c0); fg.addColorStop(1, c1); g.fillStyle = fg; g.fill(); g.lineWidth = 4; g.strokeStyle = '#3a1e08'; g.stroke();
  }, { outline: 13, blur: 22, offsetY: 12 });
}
function archSt() { // golden rain (Feather of Simurgh) sparks
  return makeSticker(160, 240, g => {
    g.strokeStyle = '#f7dc82'; g.lineCap = 'round'; g.lineWidth = 7;
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); g.lineTo(Math.cos(a) * 70, Math.sin(a) * 70); g.strokeStyle = '#c9932d'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#fff2b8'; g.lineWidth = 4; g.stroke(); }
    g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fillStyle = '#ffd24a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#7a3d0a'; g.stroke();
  }, { outline: 10, blur: 14, offsetY: 8 });
}
function featherSt(len = 380, c3 = '#ff6a2a') {
  return makeSticker(Math.ceil(len * 1.32), Math.ceil(len * 0.72), g => { drawFeather(g, -len / 2, 0, len, 0, { c1: '#f8e08e', c2: '#2aa7a0', c3, tip: '#fff3c4', glowA: 0, ink: '#1a120e' }); }, { outline: 13, blur: 22, offsetY: 12 });
}
function moundSt(w, h) { return makeSticker(w, h, g => mound(g, w, h), { outline: 13, blur: 20, offsetY: 12 }); }
const babySt = makeSticker(300, 360, g => { drawZalBaby(g, { x: 0, y: 0, s: 0.5, eyes: 'closed', swaddle: true }); }, { outline: 12, blur: 18, offsetY: 10 });
stickers.baby = babySt;
function mtnHeroSt() { return makeSticker(1000, 1340, g => {
  const baseY = 620, topY = -600;
  const draw = (cx, top, w, fill, fill2, seed) => {
    g.beginPath(); g.moveTo(cx - w * 0.66, baseY); g.lineTo(cx - w * 0.5, top + (baseY - top) * 0.52); g.lineTo(cx - w * 0.4, top + (baseY - top) * 0.56); g.lineTo(cx - w * 0.3, top + (baseY - top) * 0.3); g.lineTo(cx - w * 0.2, top + (baseY - top) * 0.36); g.lineTo(cx - w * 0.09, top + (baseY - top) * 0.1); g.lineTo(cx, top); g.lineTo(cx + w * 0.07, top + (baseY - top) * 0.12); g.lineTo(cx + w * 0.14, top + (baseY - top) * 0.3); g.lineTo(cx + w * 0.24, top + (baseY - top) * 0.26); g.lineTo(cx + w * 0.34, top + (baseY - top) * 0.5); g.lineTo(cx + w * 0.52, top + (baseY - top) * 0.42); g.lineTo(cx + w * 0.66, baseY); g.closePath();
    const gr = g.createLinearGradient(cx - w * 0.3, top, cx + w * 0.3, baseY); gr.addColorStop(0, fill); gr.addColorStop(0.55, mix(fill, fill2, 0.5)); gr.addColorStop(1, fill2); g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#0f1c2e'; g.lineJoin = 'round'; g.stroke();
    g.save(); g.beginPath(); g.moveTo(cx - w * 0.66, baseY); g.lineTo(cx - w * 0.5, top + (baseY - top) * 0.52); g.lineTo(cx - w * 0.4, top + (baseY - top) * 0.56); g.lineTo(cx - w * 0.3, top + (baseY - top) * 0.3); g.lineTo(cx - w * 0.2, top + (baseY - top) * 0.36); g.lineTo(cx - w * 0.09, top + (baseY - top) * 0.1); g.lineTo(cx, top); g.lineTo(cx + w * 0.07, top + (baseY - top) * 0.12); g.lineTo(cx + w * 0.14, top + (baseY - top) * 0.3); g.lineTo(cx + w * 0.24, top + (baseY - top) * 0.26); g.lineTo(cx + w * 0.34, top + (baseY - top) * 0.5); g.lineTo(cx + w * 0.52, top + (baseY - top) * 0.42); g.lineTo(cx + w * 0.66, baseY); g.closePath(); g.clip();
    g.beginPath(); g.moveTo(cx, top); g.lineTo(cx + w * 0.07, top + (baseY - top) * 0.12); g.lineTo(cx + w * 0.2, baseY); g.lineTo(cx + w * 0.04, baseY); g.lineTo(cx + w * 0.02, top + (baseY - top) * 0.2); g.closePath(); g.fillStyle = 'rgba(16,30,52,0.36)'; g.fill();
    g.beginPath(); g.moveTo(cx + w * 0.14, top + (baseY - top) * 0.3); g.lineTo(cx + w * 0.34, top + (baseY - top) * 0.5); g.lineTo(cx + w * 0.5, baseY); g.lineTo(cx + w * 0.3, baseY); g.closePath(); g.fillStyle = 'rgba(16,30,52,0.24)'; g.fill();
    g.strokeStyle = 'rgba(12,24,44,0.4)'; g.lineWidth = 4; g.lineCap = 'round'; const rr = rng(seed);
    for (let i = 0; i < 12; i++) { const u = rr(), y = top + (baseY - top) * (0.2 + u * 0.7); const x0 = cx + (rr() - 0.5) * w * 0.5; g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 - w * 0.05, y + 24, x0 - w * 0.1, y + 70); g.stroke(); }
    g.restore();
    g.beginPath(); g.moveTo(cx - w * 0.09, top + (baseY - top) * 0.1); g.lineTo(cx - w * 0.04, top + (baseY - top) * 0.17); g.lineTo(cx - w * 0.015, top + (baseY - top) * 0.08); g.lineTo(cx, top + (baseY - top) * 0.15); g.lineTo(cx + w * 0.03, top + (baseY - top) * 0.07); g.lineTo(cx + w * 0.06, top + (baseY - top) * 0.15); g.lineTo(cx + w * 0.11, top + (baseY - top) * 0.2); g.lineTo(cx + w * 0.14, top + (baseY - top) * 0.3); g.lineTo(cx + w * 0.2, top + (baseY - top) * 0.36); g.lineTo(cx + w * 0.1, top + (baseY - top) * 0.28); g.lineTo(cx + w * 0.04, top + (baseY - top) * 0.34); g.lineTo(cx - w * 0.02, top + (baseY - top) * 0.24); g.lineTo(cx - w * 0.08, top + (baseY - top) * 0.3); g.lineTo(cx - w * 0.13, top + (baseY - top) * 0.22); g.lineTo(cx - w * 0.19, top + (baseY - top) * 0.4); g.lineTo(cx - w * 0.24, top + (baseY - top) * 0.46); g.lineTo(cx - w * 0.2, top + (baseY - top) * 0.36); g.lineTo(cx - w * 0.3, top + (baseY - top) * 0.3); g.closePath(); g.fillStyle = '#f8fbfe'; g.fill(); g.lineWidth = 3.6; g.strokeStyle = '#0f1c2e'; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = 'rgba(15,28,46,0.3)'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const y = top + (baseY - top) * (0.2 + i * 0.035); g.beginPath(); g.moveTo(cx - w * 0.04 + i * 5, y); g.lineTo(cx - w * 0.08 + i * 8, y + 40); g.stroke(); }
  };
  draw(-340, 380, 520, '#9ab9d6', '#4f7098', 3); draw(350, 330, 540, '#90b0cf', '#4a6a92', 5); draw(-10, topY, 860, '#6f93bc', '#2f4e76', 9);
}, { outline: 14, blur: 26, offsetY: 14, doubleOutline: 5 }); }

// shared stickers cached at module load (build once)
const cloudA = cloudSt(1.5, '#f5efe0', '#3c526e', 1);
const cloudB = cloudSt(1.3, '#e7eef6', '#3c526e', -1);
const cloudC = cloudSt(1.15, '#fff3cf', '#8a5a14', 1);
const cloudD = cloudSt(1.4, '#e3f2f0', '#1f5a66', 1);
const snowM1 = moundSt(520, 180), snowM2 = moundSt(380, 130), snowM3 = moundSt(640, 220);
const lampWarm = lampSt('warm'), lampNight = lampSt('night');
const burst = starBurstSt('#ffd24a', 54);
const featherHero = featherSt(420, '#ff6a2a');
const featherSmall = featherSt(300, '#ff8a3a');

// Sam stickers (same character sheet painter as the rest of the film)
const samFrontSt = (mood = 'stern', tears = 0, crown = true) => makeSticker(760, 980, g => { g.translate(0, -40); drawSamFront(g, { x: 0, y: 0, s: 0.98, mood, crown, tears, glowA: 0.3 }); }, { outline: 14, blur: 26, offsetY: 14, doubleOutline: 5 });
const samBackSt = (crown = true) => makeSticker(760, 980, g => { g.translate(0, -40); drawSamBack(g, { x: 0, y: 0, s: 0.98, crown }); }, { outline: 14, blur: 26, offsetY: 14, doubleOutline: 5 });
const samProfileSt = (mood = 'stern', tears = 0) => makeSticker(760, 980, g => { g.translate(40, -40); drawSamProfile(g, { x: 0, y: 0, s: 0.98, mood, tears }); }, { outline: 14, blur: 26, offsetY: 14, doubleOutline: 5 });

// =====================================================================
// B2 — PALACE: hall scene, Sam turns around.  2.16 - 5.75
// =====================================================================
beat({
  id: 'b2', start: 2.16, end: 5.75,
  build() {
    addFull('b2_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#efe3c6', seed: 14, wash: [[0, '#1b3556', 0.66], [0.55, '#2f5278', 0.44], [1, '#9fb9d2', 0.30]], watermark: [540, 760, 460, 0.08, 'cold'] })));
    addFull('b2_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'cold' })));
    // palace arch window sticker (Persian iwan with night sky inside)
    const archW = makeSticker(760, 1040, g => {
      const arch = gg => { gg.beginPath(); gg.moveTo(-300, 470); gg.lineTo(-300, -40); gg.bezierCurveTo(-300, -250, -150, -360, 0, -420); gg.bezierCurveTo(150, -360, 300, -250, 300, -40); gg.lineTo(300, 470); gg.closePath(); };
      g.save(); arch(g); g.clip();
      const gr = g.createLinearGradient(0, -420, 0, 470); gr.addColorStop(0, '#16294f'); gr.addColorStop(0.6, '#0d1a36'); gr.addColorStop(1, '#23406a');
      g.fillStyle = gr; g.fillRect(-320, -440, 640, 940);
      const r = rng(5); for (let i = 0; i < 70; i++) { g.fillStyle = rgba('#e8f1ff', 0.35 + r() * 0.55); g.beginPath(); g.arc(-280 + r() * 560, -400 + r() * 760, 1.5 + r() * 3, 0, 7); g.fill(); }
      // crescent moon
      g.fillStyle = '#f4f0d8'; g.beginPath(); g.arc(140, -180, 54, 0, 7); g.fill(); g.fillStyle = '#16294f'; g.beginPath(); g.arc(164, -198, 50, 0, 7); g.fill();
      g.restore();
      // gold arch frame
      g.save(); arch(g); g.lineWidth = 26; g.strokeStyle = '#c9932d'; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#2a1808'; g.stroke(); g.lineWidth = 8; g.setLineDash([10, 12]); g.strokeStyle = '#8a5c14'; g.stroke(); g.restore();
      // muqarnas rows at the top
      for (let row = 0; row < 5; row++) { const yy = -370 + row * 44, n = 3 + row * 2, span = 110 + row * 48; for (let i = 0; i < n; i++) { const x = -span + (i + 0.5) * (2 * span / n); g.beginPath(); g.arc(x, yy, 26, Math.PI, 0); g.strokeStyle = 'rgba(249,226,154,0.8)'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(x, yy, 26, Math.PI, 0); g.closePath(); g.fillStyle = 'rgba(13,26,54,0.85)'; g.fill(); } }
    }, { outline: 14, blur: 26, offsetY: 14, doubleOutline: 5 });
    // side lattice panels (girih windows) left & right of the arch
    const latSt = makeSticker(250, 900, g => {
      const gr = g.createLinearGradient(-110, 0, 110, 0); gr.addColorStop(0, '#123a5e'); gr.addColorStop(1, '#0d2a46');
      g.fillStyle = gr; g.fillRect(-110, -420, 220, 840); g.lineWidth = 5; g.strokeStyle = '#0a1a2c'; g.strokeRect(-110, -420, 220, 840);
      g.lineWidth = 4; g.strokeStyle = 'rgba(249,226,154,0.75)';
      for (let y = -420; y <= 420; y += 60) { g.beginPath(); g.moveTo(-110, y); g.lineTo(110, y); g.stroke(); }
      for (let x = -110; x <= 110; x += 55) { g.beginPath(); g.moveTo(x, -420); g.lineTo(x, 420); g.stroke(); }
      for (let y = -420; y <= 420; y += 120) for (let i = 0; i < 4; i++) { const cx = -82.5 + i * 55, cy = y + (i % 2 ? 30 : 0); g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 22, cy); g.lineTo(cx, cy + 26); g.lineTo(cx - 22, cy); g.closePath(); g.fillStyle = 'rgba(170,220,240,0.22)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(249,226,154,0.8)'; g.stroke(); }
    }, { outline: 12, blur: 22, offsetY: 12 });
    this.latL = addSticker('b2_latL', latSt, -110); this.latR = addSticker('b2_latR', latSt, -110);
    addSticker('b2_arch', archW, -120);
    // columns stickers (turquoise)
    const colSt = makeSticker(150, 1300, g => {
      const cg = g.createLinearGradient(-62, 0, 62, 0); cg.addColorStop(0, '#0e4e55'); cg.addColorStop(0.38, '#2aa7a0'); cg.addColorStop(0.6, '#8fe6da'); cg.addColorStop(1, '#0e4e55');
      g.fillStyle = cg; g.fillRect(-56, -560, 112, 1120); g.lineWidth = 5; g.strokeStyle = '#0a1a1c'; g.strokeRect(-56, -560, 112, 1120);
      g.strokeStyle = 'rgba(10,26,28,0.55)'; g.lineWidth = 3.4; for (let y = -540; y < 560; y += 46) { g.beginPath(); g.moveTo(-56, y); g.quadraticCurveTo(0, y + 24, 56, y + 8); g.stroke(); }
      // capital
      g.beginPath(); g.moveTo(-86, -560); g.lineTo(86, -560); g.lineTo(62, -640); g.lineTo(-62, -640); g.closePath(); g.fillStyle = '#d9a640'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1e08'; g.stroke();
      // base
      g.beginPath(); g.moveTo(-78, 560); g.lineTo(78, 560); g.lineTo(92, 624); g.lineTo(-92, 624); g.closePath(); g.fillStyle = '#d9a640'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1e08'; g.stroke();
    }, { outline: 13, blur: 24, offsetY: 14 });
    stickers.col = colSt;
    addSticker('b2_colL', colSt, -100); addSticker('b2_colR', colSt, -100);
    addSticker('b2_lampL', lampWarm, -80); addSticker('b2_lampR', lampWarm, -80);
    // throne / dais sticker
    const throneSt = makeSticker(900, 420, g => {
      for (let i = 0; i < 3; i++) { const w = 800 - i * 90, y = 130 - i * 44; g.fillStyle = i % 2 ? '#1b3a5c' : '#12304f'; g.fillRect(-w / 2, y, w, 50); g.lineWidth = 5; g.strokeStyle = '#0a1a2e'; g.strokeRect(-w / 2, y, w, 50); g.fillStyle = '#d9a640'; g.fillRect(-w / 2, y, w, 9); }
      g.beginPath(); g.moveTo(0, -150); g.quadraticCurveTo(150, -60, 150, 130); g.lineTo(-150, 130); g.quadraticCurveTo(-150, -60, 0, -150); g.closePath(); g.fillStyle = '#1f5a6a'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#0a1a2e'; g.stroke(); g.lineWidth = 12; g.strokeStyle = '#d9a640'; g.stroke();
    }, { outline: 13, blur: 24, offsetY: 12 });
    addSticker('b2_throne', throneSt, -60);
    // Sam back & front stickers
    this.back = addSticker('b2_back', samBackSt(), -20, { renderOrder: 2 });
    this.front = addSticker('b2_front', samFrontSt('furious', 0.0), -20, { renderOrder: 2 });
    this.frontWeep = addSticker('b2_frontWeep', samFrontSt('sorrow', 0.95), -20, { renderOrder: 2 });
    // foreground: curtains / hanging drapes (depth +)
    addFull('b2_fg', 170, fullCanvasOf(g => {
      // rug floor band
      g.beginPath(); g.moveTo(-160, 1700); g.lineTo(1240, 1700); g.lineTo(1240, 2160); g.lineTo(-160, 2160); g.closePath(); const rg = g.createLinearGradient(0, 1700, 0, 2100); rg.addColorStop(0, '#6a1c22'); rg.addColorStop(1, '#2a0a10'); g.fillStyle = rg; g.fill(); g.lineWidth = 12; g.strokeStyle = '#d9a640'; g.beginPath(); g.moveTo(-160, 1700); g.lineTo(1240, 1700); g.stroke();
      g.fillStyle = '#d9a640'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(20 + i * 42, 1732, 9, 0, 7); g.fillStyle = i % 2 ? '#d9a640' : '#86e3d2'; g.fill(); }
      g.save(); g.beginPath(); g.ellipse(540, 1900, 360, 110, 0, 0, 7); g.fillStyle = 'rgba(20,60,90,0.85)'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#d9a640'; g.stroke(); g.restore();
      for (const sd of [-1, 1]) {
        const x0 = sd < 0 ? -160 : 1240; const w = 300 * -sd;
        g.beginPath(); g.moveTo(x0, -200); g.lineTo(x0 + w, -200); g.quadraticCurveTo(x0 + w * 0.82, 500, x0 + w * 0.92, 900); g.quadraticCurveTo(x0 + w * 0.8, 1300, x0 + w * 0.98, 2140); g.lineTo(x0, 2140); g.closePath();
        const cg = g.createLinearGradient(x0, 0, x0 + w, 0); cg.addColorStop(0, '#5a1620'); cg.addColorStop(0.55, '#8f2228'); cg.addColorStop(1, '#c9932d');
        g.fillStyle = cg; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1e0a0c'; g.stroke();
        g.strokeStyle = 'rgba(249,226,154,0.75)'; g.lineWidth = 4; for (let i = 0; i < 5; i++) { const fx = x0 + w * (0.2 + i * 0.16); g.beginPath(); g.moveTo(fx, -200); g.quadraticCurveTo(fx + 10 * -sd, 600, fx - 6 * sd, 2140); g.stroke(); }
        // gold trim edge
        g.beginPath(); g.moveTo(x0 + w, -200); g.quadraticCurveTo(x0 + w * 0.82, 500, x0 + w * 0.92, 900); g.quadraticCurveTo(x0 + w * 0.8, 1300, x0 + w * 0.98, 2140); g.lineWidth = 12; g.strokeStyle = '#d9a640'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#5a3410'; g.stroke();
        // gold tassel
        g.fillStyle = '#d9a640'; g.strokeStyle = '#3a1e08'; g.lineWidth = 4; g.beginPath(); g.arc(x0 + w * 0.9, 980, 22, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x0 + w * 0.9, 1000); g.lineTo(x0 + w * 0.9, 1090); g.lineWidth = 14; g.strokeStyle = '#c9932d'; g.stroke();
      }
    }));
  },
  update(t, ctx) {
    const D = 5.75 - 2.16, u = t / D, gt = ctx.gt, j = smJitter(gt, 2, 0.9);
    const st = smT(t);
    // camera: pull back from close on Sam to wide hall
    const z = key([[0, 1.95], [0.42, 1.55], [0.82, 1.0], [1, 1.02]], u, easeInOut);
    const cy = key([[0, 190], [0.42, 110], [1, 10]], u, easeInOut);
    stage.setCamera({ x: lerp(-20, 0, smooth(u)) + j.dx * 0.5, y: cy + j.dy * 0.5, dz: lerp(-100, 0, smooth(u)), zoom: z, roll: j.rot * 0.3 });
    // lattice panels behind columns
    placeSticker(this.latL, 140, 900, { scale: 1.0, rot: j.rot * 0.6 });
    placeSticker(this.latR, 940, 900, { scale: 1.0, rot: j.rot * 0.6 });
    // columns
    placeSticker(stage.layer('b2_colL'), 110, 900, { scale: 1.0, rot: j.rot * 0.6 });
    placeSticker(stage.layer('b2_colR'), 970, 900, { scale: 1.0, rot: j.rot * 0.6 });
    placeSticker(stage.layer('b2_lampL'), 250 + Math.sin(st * 3) * 2, 720, { scale: 0.95, rot: 0.03 * Math.sin(st * 2.1) + j.rot });
    placeSticker(stage.layer('b2_lampR'), 830 + Math.sin(st * 3 + 1) * 2, 720, { scale: 0.95, rot: 0.03 * Math.sin(st * 2.1 + 1) + j.rot });
    // Sam turn: back for u<0.46, front after (squash flip)
    const turn = smooth(clamp((u - 0.44) / 0.14));
    const sy = Math.max(0.08, Math.abs(Math.cos(turn * Math.PI)));
    const sign = turn < 0.5 ? 1 : -1;
    const samY = 800 + Math.sin(st * 1.5) * 2;
    const pg = popState(t, 0.0, { dur: 0.5, seed: 2, rotAmp: 0.12 });
    // front appears mid-turn
    const showWeep = t > 3.15; // "دستور داد رهایش کنند تا بمیرد" — anger melts to grief
    const hide = L => { L.mesh.visible = false; };
    if (turn < 0.5) {
      placeSticker(this.back, 540, samY, { sx: sy * (pg?.sx ?? 1), sy: (pg?.sy ?? 1), rot: 0.04 * Math.sin(st * 1.3) + j.rot, scale: 1 });
      hide(this.front); hide(this.frontWeep);
    } else if (!showWeep) {
      placeSticker(this.front, 540, samY, { sx: sy * sign * (pg?.sx ?? 1), sy: (pg?.sy ?? 1), rot: 0.03 * Math.sin(st * 1.6) + j.rot, alpha: 1 });
      hide(this.back); hide(this.frontWeep);
    } else {
      placeSticker(this.frontWeep, 540, samY, { sx: sy * sign, sy: 1, rot: 0.03 * Math.sin(st * 1.6) + j.rot, alpha: 1 });
      hide(this.back); hide(this.front);
    }
    // warm lamps glow overlay
    ctx.ov.flameGlow = [250, 700, 260, '#ffb347', 0.16 + 0.04 * Math.sin(gt * 8)];
    ctx.ov.vignette = 0.5;
    ctx.ov.tint = ['#1c3a66', 0.16, 'soft-light'];
    ctx.ov.snow = null;
  }
});

// =====================================================================
// B3 — ALBORZ: cold dawn, snow falls, baby is left on the ledge. 5.75 - 11.20
// =====================================================================
beat({
  id: 'b3', start: 5.75, end: 11.20,
  build() {
    addFull('b3_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#eef0ee', seed: 21, wash: [[0, '#1d4a78', 0.62], [0.45, '#6f9dc6', 0.48], [0.8, '#dfeaf4', 0.35], [1, '#f4f8fb', 0.30]], watermark: [540, 640, 430, 0.08, 'cold'] })));
    addFull('b3_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'cold' })));
    // mountain stickers at three depths
    const mtnFar = makeSticker(1200, 620, g => {
      const peaks = []; for (let i = 0; i < 6; i++) peaks.push({ x: -500 + i * 200 + (i % 2) * 40, y: -150 - (i % 3) * 70, w: 260, h: 240 });
      // build canvas-space ridge manually
      g.beginPath(); g.moveTo(-620, 300); for (let i = 0; i < 6; i++) { const x = -500 + i * 200 + (i % 2) * 40, y = -170 - (i % 3) * 70; g.lineTo(x - 120, y + 150); g.lineTo(x - 30, y + 60); g.lineTo(x, y); g.lineTo(x + 34, y + 70); g.lineTo(x + 130, y + 170); g.lineTo(x + 100, y + 240); } g.lineTo(620, 300); g.closePath();
      const gr = g.createLinearGradient(0, -260, 0, 300); gr.addColorStop(0, '#a9c2d6'); gr.addColorStop(1, '#6f8fae'); g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2c4058'; g.lineJoin = 'round'; g.stroke();
      // snow caps
      for (let i = 0; i < 6; i++) { const x = -500 + i * 200 + (i % 2) * 40, y = -170 - (i % 3) * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y + 70); g.lineTo(x + 10, y + 50); g.lineTo(x - 4, y + 80); g.lineTo(x - 22, y + 46); g.lineTo(x - 40, y + 78); g.closePath(); g.fillStyle = '#f6fafd'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = '#2c4058'; g.stroke(); }
    }, { outline: 12, blur: 22, offsetY: 12 });
    addSticker('b3_mtnFar', mtnFar, -150);
    addSticker('b3_cA', cloudA, -130); addSticker('b3_cB', cloudB, -125);
    // hero Alborz crag sticker
    const heroMtn = mtnHeroSt();
    addSticker('b3_hero', heroMtn, -95);
    // snow ground stickers
    addSticker('b3_m1', snowM3, -60); addSticker('b3_m2', snowM1, -60); addSticker('b3_m3', snowM2, -60);
    // baby sticker (tiny, swaddled, eyes closed) — design scale small
    this.baby = addSticker('b3_baby', babySt, 20, { renderOrder: 3 });
    // foreground: snow-laden branch + snow bank (depth +)
    addFull('b3_fg', 190, fullCanvasOf(g => {
      // branch top-left
      g.strokeStyle = '#1c1410'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(-160, 250); g.quadraticCurveTo(120, 330, 420, 240); g.stroke();
      g.lineWidth = 14; g.beginPath(); g.moveTo(180, 318); g.quadraticCurveTo(240, 400, 280, 470); g.stroke();
      g.beginPath(); g.moveTo(60, 280); g.quadraticCurveTo(40, 360, -10, 410); g.stroke();
      g.lineWidth = 8; g.beginPath(); g.moveTo(400, 250); g.quadraticCurveTo(470, 300, 500, 360); g.stroke();
      // snow on branch
      g.fillStyle = '#f7fafd'; g.strokeStyle = '#1c2c40'; g.lineWidth = 5;
      for (const [sx, sy, sw, sh] of [[30, 214, 150, 26], [220, 196, 130, 24], [360, 206, 80, 20], [-10, 380, 46, 18], [270, 448, 54, 20], [480, 348, 40, 16]]) { g.beginPath(); g.moveTo(sx - sw, sy + sh * 0.6); g.bezierCurveTo(sx - sw * 0.9, sy - sh * 1.6, sx - sw * 0.2, sy - sh * 1.2, sx - sw * 0.05, sy - sh * 0.4); g.bezierCurveTo(sx + sw * 0.1, sy - sh * 1.7, sx + sw * 0.9, sy - sh * 1.5, sx + sw, sy + sh * 0.6); g.closePath(); g.fill(); g.stroke(); }
      // snow bank bottom
      g.beginPath(); g.moveTo(-160, 2140); g.quadraticCurveTo(-60, 1700, 240, 1760); g.quadraticCurveTo(430, 1810, 520, 2140); g.closePath(); const bg = g.createLinearGradient(0, 1700, 0, 2100); bg.addColorStop(0, '#f6fafd'); bg.addColorStop(1, '#a9c2da'); g.fillStyle = bg; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1c2c40'; g.stroke();
    }));
  },
  update(t, ctx) {
    const D = 5.75, u = t / D, gt = ctx.gt, j = smJitter(gt, 3, 1.0);
    // camera: slow truck right + push (bigger push on "سپید بود" ~ u 0.62)
    const cx = key([[0, -110], [0.42, 10], [0.62, 90], [1, 130]], u, easeInOut);
    const cy = key([[0, 30], [0.4, 0], [0.62, 70], [1, 40]], u, easeInOut);
    const zm = key([[0, 1.0], [0.42, 1.04], [0.62, 1.2], [1, 1.12]], u, easeInOut);
    stage.setCamera({ x: cx + j.dx * 0.5, y: cy + j.dy * 0.5, dz: lerp(0, 100, smooth(u)), zoom: zm, roll: lerp(0.008, -0.006, u) + j.rot * 0.3 });
    placeSticker(stage.layer('b3_cA'), 210 - t * 16, 500 + Math.sin(t * 1.1) * 6, { scale: 1.0, rot: j.rot, alpha: 0.95 });
    placeSticker(stage.layer('b3_cB'), 880 + t * 10, 640 + Math.sin(t * 0.9 + 1) * 6, { scale: 1.0, rot: j.rot, alpha: 0.92 });
    // snow mounds arranged along ground (design y≈1700)
    const groundY = 1690;
    placeSticker(stage.layer('b3_m1'), 250, groundY + 30, { scale: 1.0, rot: j.rot });
    placeSticker(stage.layer('b3_m3'), 840, groundY + 40, { scale: 1.0, rot: j.rot });
    placeSticker(stage.layer('b3_m2'), 540, groundY + 70, { scale: 1.0, rot: j.rot });
    // baby on the mound: design (540, 1585); pop at t≈0.9 (after "سال‌ها در آرزوی پسر بود" breather) with slight shiver
    const pb = popState(t, 0.55, { dur: 0.42, seed: 5, rotAmp: 0.25 });
    const shiver = (Math.floor(gt * SM_FPS) % 3 === 0 ? 0.012 : -0.006) * Math.sin(gt * 20);
    placeSticker(stage.layer('b3_baby'), 540 + j.dx, 1590 + Math.sin(gt * 2) * 2, { scale: 1.6 * (pb ? pb.sx : 0), rot: (pb ? pb.rot : 0) + shiver + j.rot, alpha: pb ? pb.alpha : 0 });
    ctx.ov.snow = { n: 130, density: 0.85, alpha: 0.85, size: [2, 6.5], wind: -120, fall: 240, seed: 71 };
    ctx.ov.vignette = 0.46;
    ctx.ov.tint = ['#2a5a8c', 0.14, 'soft-light'];
  }
});

// =====================================================================
// B4 — BABY ALONE against the mountain; wind, snow, Sam's regret. 11.20 - 24.90
// (this beat covers "سام از ننگ مردم ترسید" + "نوزاد را به پای البرزکوه بردند و تنها گذاشتند" + silence 20.66-24.90)
// =====================================================================
beat({
  id: 'b4', start: 11.20, end: 24.90,
  build() {
    addFull('b4_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#e9ecee', seed: 33, wash: [[0, '#143a62', 0.70], [0.45, '#4d7ba8', 0.5], [0.78, '#d9e6f2', 0.34], [1, '#f1f6fa', 0.30]], watermark: [540, 600, 440, 0.08, 'cold'] })));
    addFull('b4_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'cold' })));
    // mountains (far + hero) — reuse style from B3
    const mtnFar = makeSticker(1200, 620, g => {
      g.beginPath(); g.moveTo(-620, 300); for (let i = 0; i < 6; i++) { const x = -500 + i * 200 + (i % 2) * 40, y = -170 - (i % 3) * 70; g.lineTo(x - 120, y + 150); g.lineTo(x - 30, y + 60); g.lineTo(x, y); g.lineTo(x + 34, y + 70); g.lineTo(x + 130, y + 170); g.lineTo(x + 100, y + 240); } g.lineTo(620, 300); g.closePath();
      const gr = g.createLinearGradient(0, -260, 0, 300); gr.addColorStop(0, '#a9c2d6'); gr.addColorStop(1, '#6f8fae'); g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2c4058'; g.lineJoin = 'round'; g.stroke();
    }, { outline: 12, blur: 22, offsetY: 12 });
    addSticker('b4_mtnFar', mtnFar, -150);
    const heroMtn = mtnHeroSt();
    addSticker('b4_hero', heroMtn, -95);
    addSticker('b4_cA', cloudD, -110); addSticker('b4_cB', cloudC, -105);
    // snow ground
    addSticker('b4_m1', snowM3, -60); addSticker('b4_m3', snowM2, -60);
    // baby sticker (tiny) — in front of mountain
    this.baby = addSticker('b4_baby', stickers.baby, 10, { renderOrder: 3 });
    // Sam profile sticker (regret/angry) approaching from right at "سام از ننگ مردم ترسید" then leaving at "تنها گذاشتند"
    this.sam = addSticker('b4_sam', samProfileSt('furious', 0.0), 0, { renderOrder: 2 });
    this.sam2 = addSticker('b4_sam2', samProfileSt('sorrow', 1.0), 0, { renderOrder: 2 });
    // fg: branch + bank (same as B3) for continuity
    addFull('b4_fg', 190, fullCanvasOf(g => {
      g.strokeStyle = '#1c1410'; g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(-160, 250); g.quadraticCurveTo(120, 330, 420, 240); g.stroke();
      g.lineWidth = 14; g.beginPath(); g.moveTo(180, 318); g.quadraticCurveTo(240, 400, 280, 470); g.stroke();
      g.fillStyle = '#f7fafd'; g.strokeStyle = '#1c2c40'; g.lineWidth = 5;
      for (const [sx, sy, sw, sh] of [[30, 214, 150, 26], [220, 196, 130, 24], [360, 206, 80, 20], [270, 448, 54, 20]]) { g.beginPath(); g.moveTo(sx - sw, sy + sh * 0.6); g.bezierCurveTo(sx - sw * 0.9, sy - sh * 1.6, sx - sw * 0.2, sy - sh * 1.2, sx - sw * 0.05, sy - sh * 0.4); g.bezierCurveTo(sx + sw * 0.1, sy - sh * 1.7, sx + sw * 0.9, sy - sh * 1.5, sx + sw, sy + sh * 0.6); g.closePath(); g.fill(); g.stroke(); }
      g.beginPath(); g.moveTo(-160, 2140); g.quadraticCurveTo(-60, 1700, 240, 1760); g.quadraticCurveTo(430, 1810, 520, 2140); g.closePath(); const bg = g.createLinearGradient(0, 1700, 0, 2100); bg.addColorStop(0, '#f6fafd'); bg.addColorStop(1, '#a9c2da'); g.fillStyle = bg; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1c2c40'; g.stroke();
    }));
  },
  update(t, ctx) {
    const D = 24.90 - 11.20, u = t / D, gt = ctx.gt, j = smJitter(gt, 4, 1.1);
    // Sub-beats (beat-local): 0-2.76 "اما کودک که به دنیا آمد" ; 2.6-5.5 "موهایش مثل برف سپید بود"; 6.8-9.7 "سام از ننگ مردم ترسید";
    // 9.7-13.7 "نوزاد را به پای البرزکوه بردند و تنها گذاشتند"; 13.7-16.0 silence (drift); 16-19.2 "ناگهان سایه‌ای..."→ handled in next beat (b_shadow starts 24.90 => local 13.7)
    // camera: slow push toward baby (3D through layers), slight rises; during silence gentle push-in
    const zm = key([[0, 1.0], [3.0, 1.05], [6.6, 1.02], [9.6, 1.1], [12.3, 1.16], [13.7, 1.2], [16.5, 1.0]], u, easeInOut);
    const cy = key([[0, 40], [4, 20], [9, 20], [12, 60], [16.5, 0]], u, easeInOut);
    const cxp = key([[0, -40], [4, 30], [9, -20], [13.7, 0]], u, easeInOut);
    stage.setCamera({ x: cxp + j.dx * 0.5, y: cy + j.dy * 0.5, dz: lerp(0, 140, smooth(u)), zoom: zm, roll: j.rot * 0.3 });
    placeSticker(stage.layer('b4_cA'), 760 - t * 12, 520 + Math.sin(t * 1.1) * 8, { scale: 1.15, rot: j.rot, alpha: 0.9 });
    placeSticker(stage.layer('b4_cB'), 230 - t * 8, 700 + Math.sin(t * 0.9 + 1) * 8, { scale: 1.0, rot: j.rot, alpha: 0.9 });
    const groundY = 1690;
    placeSticker(stage.layer('b4_m1'), 250, groundY + 30, { scale: 1.0, rot: j.rot });
    placeSticker(stage.layer('b4_m3'), 840, groundY + 40, { scale: 1.0, rot: j.rot });
    // baby at design (540, 1590), pop in on beat start (carried over), shiver, and "cry" (tiny pulses) 1.6-4.6 (when "کودک" is spoken) and again 10-13
    const chew = popState(t, -0.3, { dur: 0.4, seed: 5, rotAmp: 0.1 });
    const shiver = (Math.floor(gt * SM_FPS) % 3 === 0 ? 0.014 : -0.008) * Math.sin(gt * 22);
    const cry = (t > 1.8 && t < 4.8) || (t > 10.4 && t < 13.4);
    placeSticker(stage.layer('b4_baby'), 540 + j.dx + (cry ? Math.sin(gt * 26) * 1.8 : 0), 1590 + Math.sin(gt * 2) * 2 + (cry ? Math.sin(gt * 26) * 1.2 : 0), { scale: 1.62 * (chew ? chew.sx : 0), rot: (chew ? chew.rot : 0) + shiver + (cry ? Math.sin(gt * 26) * 0.02 : 0) + j.rot, alpha: chew ? chew.alpha : 0 });
    // Sam: enters (pops from right side) at t=6.7 on "سام از ننگ مردم ترسید" as profile facing left; peels off at 12.4 ("تنها گذاشتند")
    const samIn = popState(t, 6.55, { dur: 0.45, seed: 7, rotAmp: 0.2 });
    const samOut = peelState(t, 12.35, { dur: 0.4, dir: 1 });
    const showAngry = t >= 6.55 && t < 9.9;
    const showSad = t >= 9.9 && t < 12.75;
    this.sam.mesh.visible = Boolean(samIn && showAngry); this.sam2.mesh.visible = Boolean(showSad);
    const baseX = 760, baseY = 900;
    if (this.sam.mesh.visible && samIn) placeSticker(this.sam, baseX + (1 - samIn.sx) * 220 + j.dx, baseY + Math.sin(gt * 2) * 2, { scale: 0.82 * samIn.sx, rot: -0.05 + samIn.rot + j.rot });
    if (this.sam2.mesh.visible) {
      const o = samOut || { lift: 0, alpha: 1, rot: 0, scale: 1, dy: 0 };
      const pin = popState(t, 9.85, { dur: 0.3, seed: 9, rotAmp: 0.25 });
      placeSticker(this.sam2, baseX + 40 + o.lift * 260 + j.dx, baseY + 30 + o.dy + Math.sin(gt * 2) * 2, { scale: 0.82 * Math.min(1, o.scale) * (pin ? 0.7 + 0.3 * pin.sx : 1), rot: -0.12 + o.rot + (pin ? pin.rot : 0) - o.lift * 0.3 + j.rot, alpha: o.alpha });
    }
    // wind streaks during the leaving phrase
    const windOn = (t > 4.5 && t < 6.5) || (t > 10.5);
    ctx.ov.snow = { n: 150, density: 0.85 + 0.1 * Math.sin(t * 0.7), alpha: 0.9, size: [2, 7], wind: windOn ? -260 : -120, fall: windOn ? 300 : 220, seed: 83 };
    ctx.ov.vignette = 0.48;
    ctx.ov.tint = ['#24527f', 0.15 + 0.05 * smooth(clamp((t - 13) / 3)), 'soft-light'];
  }
});

// ---------- extra imports needed below ----------
import { drawChick } from './scenery.js';

// stickers shared by nest beats
const chickClosedSt = makeSticker(170, 170, g => drawChick(g, 0, 0, 1.0, { open: 0 }), { outline: 11, blur: 16, offsetY: 10 });
const chickOpenSt = makeSticker(190, 190, g => drawChick(g, 0, 0, 1.0, { open: 1 }), { outline: 11, blur: 16, offsetY: 10 });
const talonSt = makeSticker(300, 340, g => { drawTalon(g, -20, -10, 1.5, 0.35, 1); drawTalon(g, 60, -30, 1.35, 0.9, 1); }, { outline: 12, blur: 18, offsetY: 12 });
const nestSt = makeSticker(940, 420, g => {
  const w = 800;
  // bowl
  g.beginPath(); g.moveTo(-w / 2, -40); g.bezierCurveTo(-w * 0.42, 190, w * 0.42, 190, w / 2, -40); g.bezierCurveTo(w * 0.3, 20, -w * 0.3, 20, -w / 2, -40); g.closePath();
  const bg = g.createLinearGradient(0, -40, 0, 180); bg.addColorStop(0, '#9a6a30'); bg.addColorStop(0.5, '#6a4120'); bg.addColorStop(1, '#2e1a0c'); g.fillStyle = bg; g.fill(); g.lineWidth = 5; g.strokeStyle = '#2a1608'; g.stroke();
  g.save(); g.clip(); const r = rng(33);
  for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * w, y = -30 + r() * 170, len = 50 + r() * 120, ang = (r() - 0.5) * 0.8 + (x < 0 ? -0.2 : 0.2); g.strokeStyle = rgba(r() < 0.5 ? '#3a2410' : '#d9a35a', 0.5); g.lineWidth = 4 + r() * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.5); g.stroke(); }
  g.restore();
  // rim weaving
  g.beginPath(); g.moveTo(-w / 2, -40); g.bezierCurveTo(-w * 0.3, 40, w * 0.3, 40, w / 2, -40); g.lineWidth = 26; g.strokeStyle = '#7a5228'; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#2a1608'; g.stroke();
  for (let i = 0; i < 13; i++) { const x = -w / 2 + 40 + i * (w - 80) / 12, yy = 20 * Math.sin(Math.PI * (i + 0.5) / 13) - 6; g.beginPath(); g.ellipse(x, yy, 26, 10, (r() - 0.5) * 0.5, 0, 7); g.fillStyle = i % 2 ? '#d9a640' : '#a06a2a'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a1608'; g.stroke(); }
  // twigs poking out
  for (const sd of [-1, 1]) for (let i = 0; i < 5; i++) { const x = sd * (w / 2 - 30 - i * 26), y = -30 + i * 8; g.strokeStyle = '#4a2e14'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sd * (90 + r() * 70), y - 30 - r() * 40); g.stroke(); }
}, { outline: 14, blur: 24, offsetY: 12, doubleOutline: 5 });
const simPerchSt = makeSticker(1400, 1220, g => { drawSimurgh(g, { x: 10, y: 110, s: 1.28, wing: 0.3, pose: 'perch', tailSpread: 0.25, lw: 5 }); }, { outline: 16, blur: 30, offsetY: 16, doubleOutline: 6 });
const zalYouthSt = makeSticker(520, 620, g => { drawZalYouth(g, { x: 0, y: 0, s: 0.92, mood: 'calm' }); }, { outline: 13, blur: 22, offsetY: 12, doubleOutline: 5 });
stickers.zalYouth = zalYouthSt;

// =====================================================================
// B6 — NEST: the talon grips the baby; chicks below.  31.32 - 34.90
// =====================================================================
beat({
  id: 'b_nest1', start: 31.32, end: 34.90,
  build() {
    addFull('n1_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f0e4c6', seed: 41, wash: [[0, '#0f6a6a', 0.60], [0.45, '#2aa7a0', 0.42], [0.8, '#f2c45a', 0.34], [1, '#e8a63a', 0.46]], watermark: [540, 800, 470, 0.10, 'turq'] })));
    addFull('n1_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'turq' })));
    addSticker('n1_cA', cloudD, -140); addSticker('n1_cB', cloudC, -130);
    addSticker('n1_nest', nestSt, -60);
    this.chicks = [addSticker('n1_c1', chickClosedSt, -40), addSticker('n1_c2', chickOpenSt, -40), addSticker('n1_c3', chickClosedSt, -40)];
    addSticker('n1_sim', simPerchSt, -50, { renderOrder: 1 });
    this.talon = addSticker('n1_talon', talonSt, 10, { renderOrder: 3 });
    this.baby = addSticker('n1_baby', stickers.baby, 15, { renderOrder: 4 });
    // foreground: warm foliage sprig (depth +)
    addFull('n1_fg', 170, fullCanvasOf(g => {
      const leaf = (x, y, ang, L, col) => { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.4, -L * 0.28, L, 0); g.quadraticCurveTo(L * 0.4, L * 0.28, 0, 0); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = '#123a34'; g.stroke(); g.beginPath(); g.moveTo(4, 0); g.lineTo(L - 4, 0); g.lineWidth = 3; g.strokeStyle = 'rgba(255,240,190,0.6)'; g.stroke(); g.restore(); };
      for (const [x, y, a, L, c] of [[-110, 250, 0.5, 190, '#1f7a74'], [900, 1900, 3.2, 180, '#2aa7a0'], [1010, 320, 2.6, 170, '#d9a640']]) leaf(x, y, a, L, c);
    }));
  },
  update(t, ctx) {
    const D = 34.90 - 31.32, u = t / D, gt = ctx.gt, j = smJitter(gt, 6, 1.0), st = smT(t);
    const zm = key([[0, 1.0], [0.5, 1.07], [1, 1.14]], u, easeInOut);
    stage.setCamera({ x: lerp(-30, 10, smooth(u)) + j.dx * 0.5, y: lerp(60, 10, smooth(u)) + j.dy * 0.5, dz: lerp(0, 110, smooth(u)), zoom: zm, roll: lerp(0.01, -0.008, u) + j.rot * 0.3 });
    placeSticker(stage.layer('n1_cA'), 220 - t * 14, 470 + Math.sin(t * 1.1) * 6, { scale: 1.05, rot: j.rot, alpha: 0.92 });
    placeSticker(stage.layer('n1_cB'), 860 + t * 9, 620 + Math.sin(t * 0.9 + 1) * 6, { scale: 1.0, rot: j.rot, alpha: 0.9 });
    placeSticker(stage.layer('n1_nest'), 540, 1620, { scale: 1.0, rot: j.rot * 0.6 });
    const simP = popState(t, -0.2, { dur: 0.4, seed: 4, rotAmp: 0.08 });
    placeSticker(stage.layer('n1_sim'), 560 + j.dx, 760 + Math.sin(st * 1.4) * 4 + j.dy, { scale: 1.0 * (simP ? simP.sx : 0), rot: 0.02 * Math.sin(st * 1.8) + j.rot, alpha: 1 });
    // chicks: heads bob and open beaks alternately, looking up at the talon
    const chDefs = [[300, 1560, 0.52, 0.2], [800, 1570, 0.56, 1.1], [550, 1610, 0.48, 2.0]];
    chDefs.forEach(([cx, cy, sc, ph], i) => {
      const openNow = Math.sin(st * 5 + ph) > 0.1;
      const stL = openNow ? chickOpenSt : chickClosedSt;
      const L = this.chicks[i];
      // rebuild layer canvas isn't possible; instead scale-pulse when hungry: use closed sticker always but pulse
      const pulse = openNow ? 1.06 : 1.0;
      placeSticker(L, cx, cy + Math.sin(st * 4 + ph) * 4, { scale: 1.0 + i * 0.04, sx: sc * pulse, sy: sc, rot: 0.08 * Math.sin(st * 3 + ph) + j.rot });
    });
    // talon + baby descend from above with a pop at t≈0.25 ("او کودک را به چنگ گرفت")
    const desc = easeOut(clamp((t - 0.18) / 0.75));
    const px = 540 + Math.sin(st * 1.6) * 8, py = lerp(80, 1120, desc) + Math.sin(st * 1.5) * 6;
    placeSticker(this.talon, px + 150 + j.dx, py - 190 + j.dy, { scale: 0.8, rot: 0.15 + 0.06 * Math.sin(st * 2) + j.rot });
    const pb = popState(t, 0.2, { dur: 0.36, seed: 8, rotAmp: 0.3 });
    placeSticker(this.baby, px + j.dx, py + 30 + j.dy, { scale: 1.35 * (pb ? pb.sx : 0), rot: (pb ? pb.rot : 0) + 0.05 * Math.sin(st * 3) + j.rot });
    ctx.ov.vignette = 0.46;
    ctx.ov.tint = ['#12a098', 0.12, 'soft-light'];
    ctx.ov.motes = { n: 32, color: '#ffe27a', speed: 1.0, seed: 5, alpha: 0.7, drift: 40 };
  }
});

// =====================================================================
// B7 — MERCY: God puts love in her heart; the prey becomes her child. 34.90 - 40.66
// =====================================================================
beat({
  id: 'b_nest2', start: 34.90, end: 40.66,
  build() {
    addFull('n2_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f4e6c2', seed: 44, wash: [[0, '#7a3b12', 0.55], [0.4, '#e08a2a', 0.42], [0.75, '#ffd27a', 0.42], [1, '#fff0c4', 0.5]], watermark: [540, 760, 470, 0.12, 'gold'] })));
    addFull('n2_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'gold' })));
    addSticker('n2_cA', cloudC, -140); addSticker('n2_cB', cloudD, -135);
    addSticker('n2_nest', nestSt, -60);
    this.chicks = [addSticker('n2_c1', chickClosedSt, -40), addSticker('n2_c2', chickClosedSt, -40), addSticker('n2_c3', chickClosedSt, -40)];
    addSticker('n2_sim', simPerchSt, -50, { renderOrder: 1 });
    // soft golden halo behind the baby (light "mهر" descending) — drawn as a glow sticker (no outline)
    const haloSt = makeSticker(620, 620, g => { const rg = g.createRadialGradient(0, 0, 20, 0, 0, 300); rg.addColorStop(0, 'rgba(255,240,170,0.85)'); rg.addColorStop(0.5, 'rgba(255,210,110,0.45)'); rg.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 300, 0, 7); g.fill(); }, { outline: 0, blur: 0, offsetY: 0 });
    this.halo = addSticker('n2_halo', haloSt, -10, { renderOrder: 1.2, additive: true });
    this.baby = addSticker('n2_baby', stickers.baby, 0, { renderOrder: 1.5 });
    const heartSt = makeSticker(180, 180, g => { g.beginPath(); g.moveTo(0, 60); g.bezierCurveTo(-120, -10, -70, -90, 0, -34); g.bezierCurveTo(70, -90, 120, -10, 0, 60); g.closePath(); const gr = g.createRadialGradient(-16, -20, 4, 0, 0, 80); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.5, '#ffb347'); gr.addColorStop(1, '#e0562a'); g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = '#7a2a0c'; g.stroke(); g.beginPath(); g.ellipse(-24, -34, 14, 9, -0.5, 0, 7); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill(); }, { outline: 10, blur: 14, offsetY: 8 });
    this.hearts = [addSticker('n2_h1', heartSt, 30, { renderOrder: 5 }), addSticker('n2_h2', heartSt, 30, { renderOrder: 5 }), addSticker('n2_h3', heartSt, 30, { renderOrder: 5 })];
    this.spark = addSticker('n2_spark', burst, 40, { renderOrder: 6, additive: false });
    addFull('n2_fg', 170, fullCanvasOf(g => {
      const leaf = (x, y, ang, L, col) => { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.4, -L * 0.28, L, 0); g.quadraticCurveTo(L * 0.4, L * 0.28, 0, 0); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = '#123a34'; g.stroke(); g.restore(); };
      for (const [x, y, a, L, c] of [[-110, 250, 0.5, 190, '#1f7a74'], [900, 1900, 3.2, 180, '#d9a640'], [1010, 320, 2.6, 170, '#d9a640']]) leaf(x, y, a, L, c);
    }));
  },
  update(t, ctx) {
    const D = 40.66 - 34.90, u = t / D, gt = ctx.gt, j = smJitter(gt, 7, 1.0), st = smT(t);
    const zm = key([[0, 1.05], [0.5, 1.12], [1, 1.2]], u, easeInOut);
    stage.setCamera({ x: lerp(-16, 14, smooth(u)) + j.dx * 0.5, y: lerp(30, -30, smooth(u)) + j.dy * 0.5, dz: lerp(0, 110, smooth(u)), zoom: zm, roll: lerp(-0.006, 0.008, u) + j.rot * 0.3 });
    placeSticker(stage.layer('n2_cA'), 800 - t * 12, 560 + Math.sin(t * 1.0) * 6, { scale: 1.1, rot: j.rot, alpha: 0.9 });
    placeSticker(stage.layer('n2_cB'), 230 - t * 8, 660 + Math.sin(t * 0.8 + 1) * 6, { scale: 1.0, rot: j.rot, alpha: 0.9 });
    placeSticker(stage.layer('n2_nest'), 540, 1620, { scale: 1.0, rot: j.rot * 0.6 });
    placeSticker(stage.layer('n2_sim'), 560 + j.dx, 740 + Math.sin(st * 1.4) * 5 + j.dy, { scale: 1.02, rot: 0.02 * Math.sin(st * 1.8) + j.rot, alpha: 1 });
    [[290, 1560, 0.5, 0.3], [810, 1570, 0.52, 1.2], [550, 1610, 0.46, 2.1]].forEach(([cx, cy, sc, ph], i) => {
      placeSticker(this.chicks[i], cx, cy + Math.sin(st * 2 + ph) * 2, { scale: 1.0, sx: sc, sy: sc, rot: 0.05 * Math.sin(st * 1.6 + ph) + j.rot, alpha: 0.95 });
    });
    // baby resting in the nest (design 540, 1330) — pops when "مهری در دلش انداخت" begins (t≈0.6)
    const pb = popState(t, 0.5, { dur: 0.4, seed: 8, rotAmp: 0.2 });
    placeSticker(this.baby, 540 + j.dx, 1390 + Math.sin(st * 1.8) * 3, { scale: 1.32 * (pb ? pb.sx : 0), rot: (pb ? pb.rot : 0) + 0.03 * Math.sin(st * 1.7) + j.rot, alpha: pb ? pb.alpha : 0 });
    // golden halo descends onto the baby from t≈1.2 ("خدا مهری در دلش انداخت")
    const haloIn = smooth(clamp((t - 1.2) / 1.4));
    placeSticker(this.halo, 540 + j.dx, lerp(820, 1340, haloIn) + j.dy, { scale: lerp(0.75, 1.0, haloIn) * (1 + 0.04 * Math.sin(st * 2)), alpha: 0.25 + 0.6 * haloIn });
    // golden hearts floating up from the embrace when "فرزندش شد" (t≈3.9 → 5.7)
    this.hearts.forEach((h, i) => {
      const h0 = 3.75 + i * 0.34; const ht = t - h0;
      if (ht < -0.05) { h.mesh.visible = false; return; }
      const p = popState(t, h0, { dur: 0.3, seed: 20 + i, rotAmp: 0.35 });
      if (!p) { h.mesh.visible = false; return; }
      const rise = ht * 90;
      placeSticker(h, 400 + i * 140 + Math.sin(ht * 3 + i) * 16, 1230 - rise + Math.cos(ht * 2.4 + i) * 10, { scale: (0.55 + i * 0.08) * p.sx, rot: p.rot + 0.12 * Math.sin(ht * 3 + i), alpha: clamp(1.35 - ht * 0.35) });
    });
    // star burst when "شد" (t≈5.3)
    const sb = popState(t, 5.25, { dur: 0.45, seed: 4, rotAmp: 0.5 });
    if (sb) placeSticker(this.spark, 540, 1140, { scale: 1.35 * sb.sx, rot: (t - 5.25) * 1.2 + sb.rot, alpha: clamp(1.8 - (t - 5.25) * 1.4) }); else this.spark.mesh.visible = false;
    ctx.ov.vignette = 0.44;
    ctx.ov.tint = ['#ffb347', 0.16 + 0.06 * smooth(clamp((t - 2.4) / 1.2)), 'soft-light'];
    ctx.ov.motes = { n: 52, color: '#ffe27a', speed: 1.0 + 0.4 * smooth(clamp(t / 4)), seed: 9, alpha: 0.85, drift: 44, size: [1.5, 5] };
    ctx.ov.flameGlow = [540, 1150, 700, '#ffd27a', 0.16 + 0.12 * smooth(clamp((t - 2.4) / 1.0))];
  }
});

// =====================================================================
// B8 — TIME PASSES: baby → youth in one continuous move. 40.66 - 43.44
// =====================================================================
beat({
  id: 'b_time', start: 40.66, end: 43.44,
  build() {
    addFull('tp_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f3e4c0', seed: 47, wash: [[0, '#0f5f66', 0.55], [0.45, '#2aa7a0', 0.36], [0.8, '#f2c45a', 0.40], [1, '#ffe9a8', 0.5]], watermark: [540, 760, 480, 0.12, 'turq'] })));
    addFull('tp_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'turq' })));
    // rotating sun/moon disc sticker behind (time symbol)
    const sunSt = makeSticker(620, 620, g => { drawShamseh(g, 0, 0, 270, { tone: 'gold', petals: 24, lw: 3 }); }, { outline: 14, blur: 24, offsetY: 14, doubleOutline: 5 });
    this.sun = addSticker('tp_sun', sunSt, -140);
    addSticker('tp_cA', cloudC, -130); addSticker('tp_cB', cloudD, -125);
    addSticker('tp_nest', nestSt, -70);
    this.chicks = [addSticker('tp_c1', chickClosedSt, -50), addSticker('tp_c2', chickClosedSt, -50)];
    addSticker('tp_sim', simPerchSt, -60, { renderOrder: 1 });
    // baby & youth stickers interleaved (baby morphs: scale up slightly, cross-fade to youth with a rising swirl)
    this.baby = addSticker('tp_baby', stickers.baby, 0, { renderOrder: 2 });
    this.youth = addSticker('tp_youth', zalYouthSt, 0, { renderOrder: 2 });
  },
  update(t, ctx) {
    const D = 2.78, u = t / D, gt = ctx.gt, j = smJitter(gt, 8, 1.0), st = smT(t);
    stage.setCamera({ x: lerp(-10, 10, smooth(u)) + j.dx * 0.5, y: lerp(20, -20, smooth(u)) + j.dy * 0.5, dz: lerp(-30, 80, smooth(u)), zoom: lerp(1.05, 1.16, smooth(u)), roll: lerp(-0.01, 0.01, u) + j.rot * 0.3 });
    // sun rotates a full turn (time)
    placeSticker(this.sun, 540, 700, { scale: 1.0, rot: t * 1.5 + j.rot * 0.5, alpha: 0.95 });
    placeSticker(stage.layer('tp_cA'), 200 + t * 60, 540, { scale: 1.05, rot: j.rot, alpha: 0.9 });
    placeSticker(stage.layer('tp_cB'), 860 - t * 40, 640, { scale: 1.0, rot: j.rot, alpha: 0.9 });
    placeSticker(stage.layer('tp_nest'), 540, 1640, { scale: 1.0, rot: j.rot * 0.6 });
    placeSticker(stage.layer('tp_sim'), 600, 640 + Math.sin(st * 1.4) * 5, { scale: 0.78, rot: 0.02 * Math.sin(st * 1.8) + j.rot, alpha: 1 });
    placeSticker(this.chicks[0], 300, 1590, { scale: 1.0, sx: 0.55, sy: 0.55, rot: j.rot });
    placeSticker(this.chicks[1], 800, 1600, { scale: 1.0, sx: 0.55, sy: 0.55, rot: j.rot });
    // morph: baby (scale 1.3) → youth (scale ~0.9) via continuous scale-up & cross-fade, with upward drift
    const m = smooth(clamp((t - 0.25) / 1.75)); // 0 baby → 1 youth
    const babyA = clamp(1 - smooth(clamp((m - 0.25) / 0.4)));
    const youthA = smooth(clamp((m - 0.35) / 0.45));
    placeSticker(this.baby, 540 + j.dx, lerp(1440, 1330, m) + Math.sin(st * 2) * 2, { scale: lerp(1.32, 1.7, m), rot: lerp(0, 0.05, m) + j.rot, alpha: babyA });
    this.youth.mesh.visible = youthA > 0.01;
    if (youthA > 0.01) placeSticker(this.youth, 540 + j.dx, lerp(1500, 1320, m) + Math.sin(st * 1.8) * 3, { scale: lerp(0.62, 0.95, m), rot: lerp(-0.06, 0.02, m) + j.rot, alpha: youthA });
    // golden swirl overlay
    ctx.ov.motes = { n: 90, color: '#ffe27a', speed: 2.2, seed: 11, alpha: 0.9, drift: 70, size: [1.5, 6], twinkle: 0.7 };
    ctx.ov.vignette = 0.46;
    ctx.ov.tint = ['#ffcf6a', 0.12, 'soft-light'];
  }
});

// =====================================================================
// B9 — SAM'S DREAM: indigo/violet, the image spreads like ink in water. 43.44 - 45.90
// =====================================================================
beat({
  id: 'b_dream', start: 43.44, end: 45.90,
  build() {
    addFull('dr_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#1b1c46', seed: 53, wash: [[0, '#120f36', 0.75], [0.4, '#2c2360', 0.55], [0.75, '#4b3272', 0.45], [1, '#2a1838', 0.6]], watermark: null, stars: 110, starSeed: 9, starColor: '#ffe9b8' })));
    addFull('dr_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'gold' })));
    // moon sticker + tiny stars
    const moonSt = makeSticker(360, 360, g => { g.beginPath(); g.arc(0, 0, 130, 0, 7); g.fillStyle = '#fff3c4'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#8a5c14'; g.stroke(); g.beginPath(); g.arc(40, -30, 112, 0, 7); g.fillStyle = '#1b1c46'; g.fill(); g.beginPath(); g.arc(-30, 30, 18, 0, 7); g.fillStyle = 'rgba(201,147,45,0.5)'; g.fill(); }, { outline: 12, blur: 22, offsetY: 12 });
    addSticker('dr_moon', moonSt, -130);
    addSticker('dr_cA', cloudB, -120, { alpha: 0.85 });
    // Sam sleeping: use front face with closed calm eyes — drawSamFront mood 'calm' (eyes narrowed). Add Zzz sparks.
    const sleepSt = makeSticker(760, 980, g => { g.translate(0, -30); drawSamFront(g, { x: 0, y: 0, s: 0.95, mood: 'calm', crown: true, glowA: 0.4 }); }, { outline: 14, blur: 26, offsetY: 14, doubleOutline: 5 });
    this.sam = addSticker('dr_sam', sleepSt, -40, { renderOrder: 2 });
    // dream bubble: glowing white-haired baby vision sticker (oval with gold ring)
    const dreamSt = makeSticker(520, 560, g => {
      g.beginPath(); g.ellipse(0, 0, 210, 230, 0, 0, 7);
      const gr = g.createRadialGradient(-40, -60, 20, 0, 0, 240); gr.addColorStop(0, '#fff8dc'); gr.addColorStop(0.6, '#cfe9ff'); gr.addColorStop(1, '#6f9fd8'); g.fillStyle = gr; g.fill(); g.lineWidth = 14; g.strokeStyle = '#e7b54a'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#5a3410'; g.stroke();
      g.save(); g.beginPath(); g.ellipse(0, 0, 200, 220, 0, 0, 7); g.clip(); drawZalBaby(g, { x: 0, y: 20, s: 0.9, eyes: 'wide' }); g.restore();
      g.beginPath(); g.ellipse(0, 0, 210, 230, 0, 0, 7); g.lineWidth = 14; g.strokeStyle = '#e7b54a'; g.stroke(); g.lineWidth = 4; g.strokeStyle = '#5a3410'; g.stroke();
    }, { outline: 12, blur: 24, offsetY: 12 });
    this.bubble = addSticker('dr_bubble', dreamSt, 10, { renderOrder: 3 });
    // foreground: drifting violet wave curls
    addFull('dr_fg', 170, fullCanvasOf(g => {
      for (const [yy, col] of [[1800, '#4b3272'], [1880, '#2a1838']]) { g.beginPath(); g.moveTo(-160, yy + 60); for (let x = -160; x <= 1240; x += 140) { g.quadraticCurveTo(x + 35, yy - 50, x + 70, yy + 10); g.quadraticCurveTo(x + 105, yy + 60, x + 140, yy + 10); } g.lineTo(1240, 2140); g.lineTo(-160, 2140); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 5; g.strokeStyle = '#120c28'; g.stroke(); }
    }));
  },
  update(t, ctx) {
    const D = 2.46, u = t / D, gt = ctx.gt, j = smJitter(gt, 11, 0.9), st = smT(t);
    stage.setCamera({ x: lerp(-20, 16, smooth(u)) + j.dx * 0.5, y: lerp(20, -10, smooth(u)) + j.dy * 0.5, dz: lerp(-40, 70, smooth(u)), zoom: lerp(1.02, 1.12, smooth(u)), roll: lerp(0.012, -0.01, u) + j.rot * 0.3 });
    placeSticker(stage.layer('dr_moon'), 820 + Math.sin(st * 0.8) * 6, 430, { scale: 0.9, rot: 0.08 * Math.sin(st * 0.7) + j.rot });
    const cl = stage.layer('dr_cA'); this._cl = placeSticker(cl, 230 + t * 20, 560 + Math.sin(st * 0.9) * 8, { scale: 1.05, rot: j.rot, alpha: 0.8 });
    // Sam sleeps, breathing sway; he lies tilted (dream)
    const breath = 1 + 0.012 * Math.sin(st * 2.4);
    placeSticker(this.sam, 420 + j.dx, 1240 + Math.sin(st * 1.2) * 4 + j.dy, { scale: 0.86, sx: 0.86 * breath, sy: 0.86, rot: -0.1 + 0.015 * Math.sin(st * 2.2) + j.rot });
    // bubble pops at 0.35 ("خواب دید") and grows as "پسرش زنده است" (t≈0.9-2.2)
    const pb = popState(t, 0.3, { dur: 0.42, seed: 12, rotAmp: 0.3 });
    const grow = 1 + 0.1 * smooth(clamp((t - 0.8) / 1.2));
    placeSticker(this.bubble, 760 + j.dx * 1.4, 620 + Math.sin(st * 1.3) * 5 + j.dy * 1.4, { scale: 0.82 * grow * (pb ? pb.sx : 0), rot: 0.06 * Math.sin(st * 1.1) + (pb ? pb.rot : 0) + j.rot });
    // ink in water: indigo blotches spread from the bubble across the dream from t=0.15..2.1 then wash full (handled by engine via ctx.ov.ink)
    // ink-in-water: soft violet blooms spread from the dream bubble late in the beat, then wash the frame (into the gallop)
    ctx.ov.ink = { t0: 44.15, t1: 45.95, seeds: [
      { x: 760, y: 620, r: 520, delay: 0.0, seed: 3, a: 0.34, color: '#3a2a8a' },
      { x: 420, y: 980, r: 420, delay: 0.28, seed: 5, a: 0.28, color: '#4b3272' },
      { x: 300, y: 420, r: 380, delay: 0.3, seed: 7, a: 0.26, color: '#2a1c6e' },
      { x: 880, y: 1400, r: 420, delay: 0.34, seed: 9, a: 0.28, color: '#1c1538' },
    ], color: '#221a52', washFrom: 0.72 };
    ctx.ov.vignette = 0.42;
    ctx.ov.vignetteColor = '#0c0a24';
    ctx.ov.tint = ['#4a3aa0', 0.14, 'soft-light'];
    ctx.ov.motes = { n: 40, color: '#c9b8ff', speed: 0.8, seed: 15, alpha: 0.7, drift: 30 };
  }
});

// =====================================================================
// B10 — SAM GALLОPS TO ALBORZ, repentant & weeping. 45.90 - 50.40 (text 46.60-49.52)
// =====================================================================
beat({
  id: 'b_gallop', start: 45.90, end: 50.40,
  build() {
    addFull('gp_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#e9e0d2', seed: 61, wash: [[0, '#231f5a', 0.68], [0.42, '#4b3a7a', 0.5], [0.72, '#b3644a', 0.4], [1, '#f0a64a', 0.42]], watermark: [540, 640, 430, 0.08, 'cold'] })));
    addFull('gp_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'cold' })));
    addSticker('gp_mtnFar', mtnHeroSt(), -150, { alpha: 0.9 });
    addSticker('gp_cA', cloudB, -120); addSticker('gp_cB', cloudC, -115);
    // ground strip sticker (rolling snow plain)
    const groundSt = makeSticker(1500, 380, g => {
      g.beginPath(); g.moveTo(-700, 60); g.quadraticCurveTo(-350, -60, 0, 10); g.quadraticCurveTo(360, 70, 700, -20); g.lineTo(700, 190); g.lineTo(-700, 190); g.closePath();
      const gr = g.createLinearGradient(0, -40, 0, 190); gr.addColorStop(0, '#f3f7fb'); gr.addColorStop(1, '#9fb9d4'); g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1c2c40'; g.stroke();
      g.strokeStyle = 'rgba(40,66,96,0.4)'; g.lineWidth = 4; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-560 + i * 160, 60 + (i % 2) * 30); g.quadraticCurveTo(-520 + i * 160, 84 + (i % 2) * 30, -480 + i * 160, 66 + (i % 2) * 30); g.stroke(); }
    }, { outline: 13, blur: 22, offsetY: 10 });
    this.ground = addSticker('gp_ground', groundSt, 0);
    // dust/snow puffs stickers
    const puffSt = makeSticker(200, 130, g => { drawCloud(g, 0, 0, 0.55, { color: '#f4f8fb', line: '#5a7694', curls: false }); }, { outline: 9, blur: 12, offsetY: 6 });
    this.puffs = [addSticker('gp_p1', puffSt, 15, { renderOrder: 3 }), addSticker('gp_p2', puffSt, 15, { renderOrder: 3 }), addSticker('gp_p3', puffSt, 15, { renderOrder: 3 })];
    // horse+rider: 4 stop-motion gallop phase stickers (facing LEFT: flip)
    const mkHorse = (ph) => makeSticker(1200, 800, g => { drawHorse(g, { x: 30, y: 60, s: 1.45, gallop: ph, col: '#161a24', rim: '#f3d27c', rimA: 0.75, rider: true }); }, { outline: 13, blur: 24, offsetY: 14 });
    this.horses = [mkHorse(0.0), mkHorse(0.25), mkHorse(0.5), mkHorse(0.75)];
    // riders face right in drawHorse; we need to travel LEFT, so we flip via negative scale on placeSticker -> use sx negative
    this.horse = addSticker('gp_horse', this.horses[0], -10, { renderOrder: 2 });
    // foreground speed lines layer
    addFull('gp_fg', 170, fullCanvasOf(g => {
      g.lineCap = 'round';
      for (let i = 0; i < 14; i++) { const y = 500 + (i * 97) % 1200, x = (i * 173) % 900 - 100, L = 260 + (i * 67) % 320; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5 + (i % 3) * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y - 16); g.stroke(); }
      // snow drift bottom-left
      g.beginPath(); g.moveTo(-160, 2140); g.quadraticCurveTo(-40, 1760, 300, 1820); g.quadraticCurveTo(470, 1860, 540, 2140); g.closePath(); const bg = g.createLinearGradient(0, 1780, 0, 2100); bg.addColorStop(0, '#f6fafd'); bg.addColorStop(1, '#a9c2da'); g.fillStyle = bg; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1c2c40'; g.stroke();
    }));
  },
  update(t, ctx) {
    const D = 50.40 - 45.90, u = t / D, gt = ctx.gt, j = smJitter(gt, 13, 1.1), st = smT(t);
    const f = Math.floor(gt * SM_FPS);
    // camera: follow the horse right-to-left; slight shake; final push as they reach Alborz
    const arrive = smooth(clamp((t - 2.4) / 1.6));
    stage.setCamera({ x: lerp(60, -80, smooth(u)) + j.dx * 0.6 + Math.sin(gt * 22) * 2.2, y: lerp(40, -10, smooth(u)) + j.dy * 0.6 + Math.abs(Math.sin(gt * 11)) * 5, dz: lerp(0, 70, smooth(u)), zoom: lerp(1.02, 1.16, arrive), roll: lerp(0.02, -0.01, smooth(u)) + j.rot * 0.4 });
    // far mountain drifts slowly left (parallax)
    placeSticker(stage.layer('gp_mtnFar'), 560 - u * 120, 900, { scale: 1.02, rot: j.rot * 0.4, alpha: 0.94 });
    placeSticker(stage.layer('gp_cA'), 240 - t * 70, 500 + Math.sin(t) * 6, { scale: 1.1, rot: j.rot, alpha: 0.9 });
    placeSticker(stage.layer('gp_cB'), 840 - t * 110, 620 + Math.sin(t + 1) * 6, { scale: 1.0, rot: j.rot, alpha: 0.9 });
    // ground scrolls left quickly (parallax), loops via wobble
    placeSticker(this.ground, 540 - ((t * 420) % 480) + 240, 1520 + Math.sin(gt * 14) * 4, { scale: 1.0, rot: j.rot * 0.5 });
    // horse: travels from x=900 → 430, stop-motion phase cycles
    const prog = smooth(clamp(t / D));
    const hx = lerp(900, 470, prog), hy = 1180 + Math.sin(gt * 14) * 10;
    this.horse.canvas = this.horses[f % 4].canvas; this.horse.tex.image = this.horses[f % 4].canvas; this.horse.tex.needsUpdate = true; this.horse.st = this.horses[f % 4];
    // horse drawn facing right; flip to face left with negative sx
    placeSticker(this.horse, hx + j.dx, hy + j.dy, { scale: 0.82, sx: -0.82, sy: 0.82, rot: -0.06 + Math.sin(gt * 14) * 0.03 + j.rot });
    // snow puffs behind hooves (left-bottom of horse)
    this.puffs.forEach((p, i) => {
      const ph = frac(t * 2.6 + i / 3);
      placeSticker(p, hx - 300 - ph * 260, 1370 - ph * 90 + Math.sin(ph * 6) * 10, { scale: 0.42 + ph * 0.7, rot: ph * 0.5 + j.rot, alpha: (1 - ph) * 0.85 });
    });
    ctx.ov.snow = { n: 180, density: 0.85, alpha: 0.85, size: [2, 7], wind: -520, fall: 160, seed: 91 };
    ctx.ov.vignette = 0.5;
    ctx.ov.tint = ['#4a3a86', 0.16 - 0.06 * arrive, 'soft-light'];
    ctx.ov.motes = null;
  }
});

// =====================================================================
// B11 — FATHER & SON MEET; SIMURGH GIVES A FEATHER. 50.40 - 54.26
// =====================================================================
beat({
  id: 'b_gift', start: 50.40, end: 54.26,
  build() {
    addFull('gf_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f0e6cc', seed: 67, wash: [[0, '#0f6a6a', 0.55], [0.4, '#2aa7a0', 0.40], [0.75, '#f2c45a', 0.40], [1, '#ffe9a8', 0.52]], watermark: [540, 700, 470, 0.12, 'turq'] })));
    addFull('gf_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'turq' })));
    addSticker('gf_mtn', mtnHeroSt(), -150, { alpha: 0.92 });
    addSticker('gf_cA', cloudC, -130); addSticker('gf_cB', cloudD, -125);
    addSticker('gf_m1', snowM3, -60); addSticker('gf_m3', snowM2, -60);
    // ground ledge patch
    const ledgeSt = makeSticker(900, 220, g => { g.beginPath(); g.moveTo(-420, 40); g.quadraticCurveTo(-200, -40, 0, 0); g.quadraticCurveTo(220, 40, 420, -10); g.lineTo(420, 90); g.lineTo(-420, 90); g.closePath(); const gr = g.createLinearGradient(0, -40, 0, 90); gr.addColorStop(0, '#f6fafd'); gr.addColorStop(1, '#a9c2da'); g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1c2c40'; g.stroke(); }, { outline: 12, blur: 20, offsetY: 10 });
    addSticker('gf_ledge', ledgeSt, -20);
    // Simurgh hovering (wings up) above the ledge
    const simHover = makeSticker(1500, 1360, g => { drawSimurgh(g, { x: 10, y: 140, s: 1.22, wing: 0.42, tailSpread: 0.35, lw: 5 }); }, { outline: 16, blur: 30, offsetY: 16, doubleOutline: 6 });
    this.sim = addSticker('gf_sim', simHover, -40, { renderOrder: 2 });
    // Zal youth standing on ledge (left side)
    this.zal = addSticker('gf_zal', stickers.zalYouth, 0, { renderOrder: 3 });
    // Sam standing at right (profile, weeping)
    this.samW = addSticker('gf_samW', samProfileSt('sorrow', 1.0), 0, { renderOrder: 3 });
    this.samS = addSticker('gf_samS', samProfileSt('shock', 0.4), 0, { renderOrder: 3 });
    // the given feather: pops out from the wing and travels to Sam's hand, glowing
    this.feather = addSticker('gf_feather', featherHero, 40, { renderOrder: 5 });
    this.spark = addSticker('gf_spark', burst, 50, { renderOrder: 6 });
    // golden rays backdrop behind simurgh
    this.raysC = fullCanvasOf(g => { g.save(); g.translate(660, 620); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 80, Math.sin(a) * 80); g.lineTo(Math.cos(a - 0.05) * 1400, Math.sin(a - 0.05) * 1400); g.lineTo(Math.cos(a + 0.05) * 1400, Math.sin(a + 0.05) * 1400); g.closePath(); const gr = g.createLinearGradient(Math.cos(a) * 80, Math.sin(a) * 80, Math.cos(a) * 900, Math.sin(a) * 900); gr.addColorStop(0, 'rgba(255,236,160,0.5)'); gr.addColorStop(1, 'rgba(255,207,74,0)'); g.fillStyle = gr; g.fill(); } g.restore(); });
    this.rays = addFull('gf_rays', -70, this.raysC, { additive: true, alpha: 0 });
    addFull('gf_fg', 170, fullCanvasOf(g => {
      g.strokeStyle = '#1c1410'; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(1240, 240); g.quadraticCurveTo(980, 300, 760, 220); g.stroke();
      g.fillStyle = '#f7fafd'; g.strokeStyle = '#1c2c40'; g.lineWidth = 5;
      for (const [sx, sy, sw, sh] of [[1060, 190, 130, 22], [880, 170, 100, 20], [770, 200, 60, 16]]) { g.beginPath(); g.moveTo(sx - sw, sy + sh * 0.6); g.bezierCurveTo(sx - sw * 0.9, sy - sh * 1.6, sx - sw * 0.2, sy - sh * 1.2, sx - sw * 0.05, sy - sh * 0.4); g.bezierCurveTo(sx + sw * 0.1, sy - sh * 1.7, sx + sw * 0.9, sy - sh * 1.5, sx + sw, sy + sh * 0.6); g.closePath(); g.fill(); g.stroke(); }
    }));
  },
  update(t, ctx) {
    const D = 54.26 - 50.40, u = t / D, gt = ctx.gt, j = smJitter(gt, 14, 1.0), st = smT(t);
    const zm = key([[0, 1.04], [0.5, 1.1], [1, 1.18]], u, easeInOut);
    stage.setCamera({ x: lerp(-20, 14, smooth(u)) + j.dx * 0.5, y: lerp(20, -20, smooth(u)) + j.dy * 0.5, dz: lerp(0, 90, smooth(u)), zoom: zm, roll: lerp(-0.008, 0.008, u) + j.rot * 0.3 });
    placeSticker(stage.layer('gf_cA'), 250 + t * 16, 520 + Math.sin(t) * 6, { scale: 1.05, rot: j.rot, alpha: 0.88 });
    placeSticker(stage.layer('gf_cB'), 840 - t * 10, 640 + Math.sin(t + 1) * 6, { scale: 1.0, rot: j.rot, alpha: 0.88 });
    placeSticker(stage.layer('gf_m1'), 230, 1710, { scale: 1.0, rot: j.rot * 0.5 });
    placeSticker(stage.layer('gf_m3'), 860, 1720, { scale: 1.0, rot: j.rot * 0.5 });
    placeSticker(stage.layer('gf_ledge'), 540, 1640, { scale: 1.0, rot: j.rot * 0.4 });
    // Simurgh descends (first 1.2s: "سیمرغ، زال را پایین آورد") then hovers; slow wing bob (stop-motion)
    const desc = easeOut(clamp(t / 1.2));
    const hoverY = 640 + Math.sin(st * 2.4) * 14;
    const simP = popState(t, -0.1, { dur: 0.4, seed: 6, rotAmp: 0.1 });
    placeSticker(this.sim, 640 + j.dx + Math.sin(st * 1.1) * 8, lerp(180, hoverY, desc) + j.dy, { scale: 0.94 * (simP ? simP.sx : 1) * (1 + 0.015 * Math.sin(st * 2.4)), rot: 0.03 * Math.sin(st * 2.2) + j.rot, alpha: 1 });
    this.rays.mat.opacity = 0.28 + 0.08 * Math.sin(gt * 5);
    // Zal on ledge (design 400, 1430): pops at 0.45 ("زال را پایین آورد")
    const pz = popState(t, 0.45, { dur: 0.42, seed: 15, rotAmp: 0.2 });
    placeSticker(this.zal, 400 + j.dx, 1430 + Math.sin(st * 1.6) * 3 + j.dy, { scale: 0.95 * (pz ? pz.sx : 0), rot: (pz ? pz.rot : 0) + 0.03 * Math.sin(st * 1.5) + j.rot, alpha: pz ? pz.alpha : 0 });
    // Sam at right (design 790, 1440): shock first, then weeping; arrives with pop at 0.9
    const ps = popState(t, 0.85, { dur: 0.42, seed: 17, rotAmp: 0.2 });
    const weeping = t > 1.9;
    this.samW.mesh.visible = false; this.samS.mesh.visible = false;
    if (ps) {
      const L = weeping ? this.samW : this.samS;
      placeSticker(L, 800 + j.dx, 1450 + Math.sin(st * 1.6) * 3 + j.dy, { scale: 0.86 * ps.sx, rot: ps.rot + 0.03 * Math.sin(st * 1.4) + j.rot, alpha: ps.alpha });
    }
    // feather gift: appears at wing (720, 760) at t=2.44 ("و پَری از بال خود به او داد") → flies in an arc to Sam's hands (800, 1240) by t=3.5, glow pulses
    const ft = t - 2.4;
    if (ft > -0.02) {
      const fp = popState(t, 2.4, { dur: 0.3, seed: 19, rotAmp: 0.4 });
      const v = easeInOut(clamp(ft / 1.05));
      const x = lerp(700, 790, v) + Math.sin(v * Math.PI) * -90, y = lerp(760, 1230, v) - Math.sin(v * Math.PI) * 90;
      placeSticker(this.feather, x + j.dx, y + j.dy + (v >= 1 ? Math.sin(st * 2.2) * 3 : 0), { scale: 0.72 * (fp ? fp.sx : 0), rot: lerp(-0.5, 0.25, v) + (fp ? fp.rot : 0) + j.rot, alpha: 1 });
      this.feather.mat.opacity = 1;
    } else { this.feather.mesh.visible = false; }
    const sb = popState(t, 2.44, { dur: 0.42, seed: 4, rotAmp: 0.6 });
    if (sb) placeSticker(this.spark, 700, 760, { scale: 1.1 * sb.sx, rot: (t - 2.44) * 1.5 + sb.rot, alpha: clamp(1.6 - (t - 2.44) * 1.8) }); else this.spark.mesh.visible = false;
    ctx.ov.vignette = 0.45;
    ctx.ov.tint = ['#ffcf6a', 0.1, 'soft-light'];
    ctx.ov.motes = { n: 48, color: '#ffe27a', speed: 1.1, seed: 21, alpha: 0.85, drift: 44 };
    ctx.ov.snow = { n: 40, density: 0.55, alpha: 0.5, size: [1.5, 4.5], wind: -40, fall: 90, seed: 97 };
  }
});

// =====================================================================
// B12 — «هرگاه درمانده شدی، این پر را در آتش بیفکن.» 54.26 - 58.58
// =====================================================================
beat({
  id: 'b_fire', start: 54.26, end: 58.58,
  build() {
    addFull('fi_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f1e2c0', seed: 71, wash: [[0, '#1c1230', 0.72], [0.45, '#4a1c2a', 0.6], [0.78, '#a3441c', 0.5], [1, '#ff9a3a', 0.45]], watermark: [540, 760, 460, 0.09, 'fire'] })));
    addFull('fi_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'fire' })));
    addSticker('fi_mtn', mtnHeroSt(), -150, { alpha: 0.8 });
    // brazier sticker: a wide gold fire bowl on legs
    const bowlSt = makeSticker(620, 520, g => {
      for (const sd of [-1, 1]) { g.strokeStyle = '#8f5f17'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(sd * 150, 20); g.lineTo(sd * 230, 210); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#2a1408'; g.stroke(); }
      g.beginPath(); g.moveTo(-260, -80); g.quadraticCurveTo(0, 200, 260, -80); g.lineTo(210, -150); g.lineTo(-210, -150); g.closePath();
      const bg = g.createLinearGradient(0, -150, 0, 120); bg.addColorStop(0, '#f7dc82'); bg.addColorStop(0.5, '#c9932d'); bg.addColorStop(1, '#6b4713'); g.fillStyle = bg; g.fill(); g.lineWidth = 6; g.strokeStyle = '#2a1408'; g.stroke();
      g.strokeStyle = '#2a1408'; g.lineWidth = 4; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 52, -146); g.lineTo(i * 60, 10 + Math.abs(i) * 10); g.stroke(); }
      g.fillStyle = '#a3201c'; for (let i = -4; i <= 4; i++) { g.beginPath(); g.arc(i * 52, -128, 8, 0, 7); g.fill(); }
    }, { outline: 14, blur: 24, offsetY: 14, doubleOutline: 5 });
    this.bowl = addSticker('fi_bowl', bowlSt, -10, { renderOrder: 2 });
    // flame tongues (3 stickers) blazing from the bowl
    const flameTongue = (tw, th) => makeSticker(tw + 90, th + 60, g => {
      g.beginPath(); g.moveTo(-tw / 2, th / 2); g.bezierCurveTo(-tw * 0.62, th * 0.1, -tw * 0.18, -th * 0.2, 0, -th / 2); g.bezierCurveTo(tw * 0.2, -th * 0.2, tw * 0.62, th * 0.1, tw / 2, th / 2); g.quadraticCurveTo(0, th * 0.72, -tw / 2, th / 2); g.closePath();
      const gr = g.createLinearGradient(0, th / 2, 0, -th / 2); gr.addColorStop(0, '#fff3c0'); gr.addColorStop(0.25, '#ffe066'); gr.addColorStop(0.55, '#ff9a2a'); gr.addColorStop(0.85, '#e2411c'); gr.addColorStop(1, '#a3201c'); g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1206'; g.lineJoin = 'round'; g.stroke();
      g.beginPath(); g.moveTo(-tw * 0.2, th * 0.4); g.bezierCurveTo(-tw * 0.26, th * 0.08, -tw * 0.05, -th * 0.1, 0, -th * 0.3); g.bezierCurveTo(tw * 0.06, -th * 0.1, tw * 0.26, th * 0.08, tw * 0.2, th * 0.4); g.closePath(); g.fillStyle = 'rgba(255,246,196,0.85)'; g.fill();
    }, { outline: 12, blur: 22, offsetY: 10 });
    this.flames = [addSticker('fi_f1', flameTongue(300, 420), -5, { renderOrder: 1 }), addSticker('fi_f2', flameTongue(220, 340), -5, { renderOrder: 1.5 }), addSticker('fi_f3', flameTongue(150, 250), 0, { renderOrder: 3 })];
    // the feather: pops in at t≈2.37 ("این پر") held above bowl, drops into flames at t≈3.55 ("در آتش بیفکن")
    this.feather = addSticker('fi_feather', featherHero, 30, { renderOrder: 4 });
    this.spark = addSticker('fi_spark', burst, 45, { renderOrder: 6 });
    this.rays = addFull('fi_rays', -70, fullCanvasOf(g => { g.save(); g.translate(540, 1240); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); g.lineTo(Math.cos(a - 0.05) * 1300, Math.sin(a - 0.05) * 1300); g.lineTo(Math.cos(a + 0.05) * 1300, Math.sin(a + 0.05) * 1300); g.closePath(); const gr = g.createLinearGradient(Math.cos(a) * 60, Math.sin(a) * 60, Math.cos(a) * 800, Math.sin(a) * 800); gr.addColorStop(0, 'rgba(255,200,90,0.5)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fill(); } g.restore(); }), { additive: true, alpha: 0 });
  },
  update(t, ctx) {
    const D = 58.58 - 54.26, u = t / D, gt = ctx.gt, j = smJitter(gt, 15, 1.0), st = smT(t), f = Math.floor(gt * SM_FPS);
    stage.setCamera({ x: lerp(10, -10, smooth(u)) + j.dx * 0.5, y: lerp(20, -30, smooth(u)) + j.dy * 0.5 + Math.sin(st * 2) * 2, dz: lerp(0, 120, smooth(u)), zoom: lerp(1.02, 1.18, smooth(u)), roll: lerp(-0.006, 0.006, u) + j.rot * 0.3 });
    // brazier at bottom center (design 540, 1320)
    placeSticker(this.bowl, 540 + j.dx, 1340 + j.dy, { scale: 1.0, rot: j.rot * 0.5 });
    // flame tongues flicker via stop-motion
    const flicks = [[540, 1080, 1.0, 0.95], [470, 1130, 0.78, 0.85], [615, 1120, 0.8, 0.9]];
    this.flames.forEach((L, i) => {
      const [fx, fy, s, base] = flicks[i];
      const fy2 = 1 + 0.16 * (hash2(f, 30 + i, 5) - 0.5);
      const fx2 = 1 + 0.1 * (hash2(f, 40 + i, 5) - 0.5);
      placeSticker(L, fx + j.dx + Math.sin(st * 3 + i) * 4, fy + j.dy - Math.sin(st * 2.2 + i) * 6, { scale: 1.0, sx: s * fx2, sy: s * fy2, rot: 0.05 * Math.sin(st * 2.6 + i) + j.rot });
      L.mat.opacity = (i === 2 && t < 2.6) ? 0.85 : 1;
    });
    // rays grow with the fire after the feather drops
    const heat = smooth(clamp((t - 3.45) / 0.6));
    this.rays.mat.opacity = 0.15 + 0.3 * heat;
    // feather: between fingers (640, 690) until 3.5, drops to (540, 1180) accelerating, then burns (fades + pops)
    const drop = clamp((t - 3.5) / 0.42);
    if (t > 1.95 && t < 4.5) {
      const fp = popState(t, 2.0, { dur: 0.3, seed: 31, rotAmp: 0.4 });
      const fx_ = lerp(560, 545, drop), fy_ = lerp(700, 1165, drop * drop) - (drop > 0 ? 0 : Math.sin(st * 2.2) * 6);
      const burn = clamp((t - 3.88) / 0.5); // burns away
      placeSticker(this.feather, fx_ + j.dx, fy_ + j.dy, { scale: 0.74 * (fp ? fp.sx : 0) * (1 - burn * 0.5), rot: 0.3 + Math.sin(st * 2.4) * 0.12 + drop * 2.0 + burn * 0.8 + j.rot + (fp ? fp.rot : 0), alpha: 1 - burn });
      if (burn > 0.05) { ctx.ov.flameGlow = ctx.ov.flameGlow || null; }
    } else this.feather.mesh.visible = false;
    // burst when the feather catches (t≈3.9)
    const sb = popState(t, 3.86, { dur: 0.42, seed: 4, rotAmp: 0.6 });
    if (sb) placeSticker(this.spark, 545, 1160, { scale: 1.1 * sb.sx, rot: (t - 3.86) * 1.5 + sb.rot, alpha: clamp(1.6 - (t - 3.86) * 1.5) }); else this.spark.mesh.visible = false;
    ctx.ov.flameGlow = [540, 1200, 760, '#ff7a2a', 0.24 + 0.09 * heat + 0.05 * Math.sin(gt * 12)];
    ctx.ov.motes = { n: 60, color: '#ffb347', speed: 1.8 + heat * 1.2, seed: 23, alpha: 0.9, drift: 60, size: [1.5, 5] };
    ctx.ov.vignette = 0.52;
    ctx.ov.tint = ['#ff8a3a', 0.12 + 0.08 * heat, 'soft-light'];
  }
});

// =====================================================================
// B13 — FROM THE SMOKE, THE SIMURGH TAKES SHAPE; the feather saved a mother & child. 58.58 - 63.92
// =====================================================================
beat({
  id: 'b_smoke', start: 58.58, end: 63.92,
  build() {
    addFull('sm_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f2e4c4', seed: 79, wash: [[0, '#3a1410', 0.72], [0.4, '#7a2a18', 0.55], [0.72, '#e0531c', 0.45], [1, '#ffb340', 0.42]], watermark: [540, 760, 470, 0.1, 'fire'] })));
    addFull('sm_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'fire' })));
    // smoke stickers: puffy gray-violet clouds (5) that drift and thin out
    const puff = (col, s) => makeSticker(Math.ceil(520 * s), Math.ceil(300 * s), g => {
      const lobes = [[-150, 20, 90, 60], [-60, -30, 100, 76], [60, -20, 96, 70], [160, 26, 80, 54], [0, 30, 150, 50]];
      g.beginPath(); for (const [x, y, rx, ry] of lobes) { g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, 7); } const gr = g.createLinearGradient(0, -90, 0, 70); gr.addColorStop(0, shade(col, 0.25)); gr.addColorStop(1, shade(col, -0.25)); g.fillStyle = gr; g.fill(); g.lineWidth = 4; g.strokeStyle = '#3a2a30'; g.stroke();
    }, { outline: 12, blur: 20, offsetY: 12, outlineColor: '#f4ecdc' });
    this.smoke = [puff('#9a8ea0', 1.0), puff('#7e7490', 0.9), puff('#b9a2a8', 0.8), puff('#6c5a70', 1.1), puff('#c9a890', 0.75)].map((st, i) => addSticker('sm_s' + i, st, -100 + i * 12, { renderOrder: 1 }));
    // Simurgh rises out of the smoke: the hero sticker (same art as entrance) pops at 1.15 ("جان مادر و کودکی را نجات داد" begins ~59.28 → t=0.7)
    this.sim = addSticker('sm_sim', stickers.simurgh, 10, { renderOrder: 3 });
    // small pyre glow at bottom (reuse flames idea: 2 tongues)
    const tongue = (tw, th) => makeSticker(tw + 90, th + 60, g => { g.beginPath(); g.moveTo(-tw / 2, th / 2); g.bezierCurveTo(-tw * 0.62, th * 0.1, -tw * 0.18, -th * 0.2, 0, -th / 2); g.bezierCurveTo(tw * 0.2, -th * 0.2, tw * 0.62, th * 0.1, tw / 2, th / 2); g.quadraticCurveTo(0, th * 0.72, -tw / 2, th / 2); g.closePath(); const gr = g.createLinearGradient(0, th / 2, 0, -th / 2); gr.addColorStop(0, '#fff3c0'); gr.addColorStop(0.3, '#ffb02e'); gr.addColorStop(0.7, '#e2411c'); gr.addColorStop(1, '#a3201c'); g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1206'; g.stroke(); }, { outline: 11, blur: 18, offsetY: 10 });
    this.fire = [addSticker('sm_f1', tongue(240, 300), -20, { renderOrder: 2 }), addSticker('sm_f2', tongue(160, 210), -15, { renderOrder: 4 })];
    // golden rays
    this.rays = addFull('sm_rays', -60, fullCanvasOf(g => { g.save(); g.translate(540, 760); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 80, Math.sin(a) * 80); g.lineTo(Math.cos(a - 0.045) * 1400, Math.sin(a - 0.045) * 1400); g.lineTo(Math.cos(a + 0.045) * 1400, Math.sin(a + 0.045) * 1400); g.closePath(); const gr = g.createLinearGradient(Math.cos(a) * 80, Math.sin(a) * 80, Math.cos(a) * 900, Math.sin(a) * 900); gr.addColorStop(0, 'rgba(255,226,140,0.5)'); gr.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = gr; g.fill(); } g.restore(); }), { additive: true, alpha: 0 });
    this.spark = addSticker('sm_spark', burst, 60, { renderOrder: 6 });
    // rescued mother & child silhouettes: a small warm cameo sticker (a cradle + a hand) — simple: a glowing crib sticker at left bottom
    const cribSt = makeSticker(420, 300, g => { g.beginPath(); g.moveTo(-150, 40); g.quadraticCurveTo(-160, -40, -100, -50); g.lineTo(100, -50); g.quadraticCurveTo(160, -40, 150, 40); g.closePath(); g.fillStyle = '#f6dc94'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1e08'; g.stroke(); g.strokeStyle = '#8f5f17'; g.lineWidth = 8; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 30, -50); g.lineTo(i * 30, 40); g.stroke(); } g.beginPath(); g.arc(-70, 40, 30, 0, 7); g.strokeStyle = '#c9932d'; g.lineWidth = 9; g.stroke(); g.beginPath(); g.ellipse(0, -56, 60, 26, 0, 0, 7); g.fillStyle = '#e9d9c0'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#3a1e08'; g.stroke(); g.beginPath(); g.arc(10, -78, 22, 0, 7); g.fillStyle = '#f6dc94'; g.fill(); g.stroke(); }, { outline: 12, blur: 20, offsetY: 10 });
    this.crib = addSticker('sm_crib', cribSt, 30, { renderOrder: 5 });
  },
  update(t, ctx) {
    const D = 63.92 - 58.58, u = t / D, gt = ctx.gt, j = smJitter(gt, 16, 1.0), st = smT(t), f = Math.floor(gt * SM_FPS);
    const burstT = 0.62; // 59.2s: "جان مادر و کودکی را نجات داد"
    const tb = t - burstT;
    // camera: slow push; on burst a little shake
    const sh = tb >= 0 ? 10 * Math.exp(-tb * 3) : 0;
    stage.setCamera({ x: lerp(-14, 14, smooth(u)) + j.dx * 0.5 + Math.sin(gt * 50) * sh * 0.5, y: lerp(30, -20, smooth(u)) + j.dy * 0.5 + Math.cos(gt * 44) * sh * 0.4, dz: lerp(0, 110, smooth(u)), zoom: lerp(1.0, 1.14, smooth(u)), roll: lerp(-0.006, 0.008, u) + j.rot * 0.3 + Math.sin(gt * 46) * 0.004 * sh });
    // fire at bottom
    this.fire[0].mesh.visible = true; this.fire[1].mesh.visible = true;
    const fy1 = 1 + 0.16 * (hash2(f, 51, 5) - 0.5), fy2 = 1 + 0.16 * (hash2(f, 52, 5) - 0.5);
    placeSticker(this.fire[0], 540 + j.dx, 1500 + j.dy, { scale: 1.0, sx: 1.0, sy: fy1, rot: j.rot });
    placeSticker(this.fire[1], 540 + j.dx, 1560 + j.dy, { scale: 0.9, sx: 1.0, sy: fy2, rot: -j.rot });
    // smoke rises, spreads, then thins after the burst
    const thin = tb > 0 ? clamp(1 - tb * 0.45) : 1;
    const sPos = [[450, 1300, 1.5, 0.1], [640, 1250, 1.3, 1.2], [560, 1150, 1.5, 2.1], [410, 1080, 1.2, 3.0], [670, 1360, 1.1, 4.1]];
    this.smoke.forEach((L, i) => {
      const [bx, by, sc, ph] = sPos[i];
      const x = bx + Math.sin(t * 1.1 + ph) * 40 + (i - 2) * tb * 40, y = by - t * 46 * (0.6 + 0.2 * i) + Math.cos(t * 1.3 + ph) * 16;
      placeSticker(L, x + j.dx, y + j.dy, { scale: sc * (1 + 0.12 * Math.sin(t * 1.5 + ph)), rot: Math.sin(t * 0.8 + ph) * 0.12 + j.rot, alpha: (0.92 - 0.1 * i) * thin });
    });
    // simurgh pops out at burst
    const sp = popState(t, burstT, { dur: 0.42, seed: 8, rotAmp: 0.15 });
    const rise = tb >= 0 ? easeOut(clamp(tb / 0.7)) : 0;
    placeSticker(this.sim, 540 + j.dx * 1.2, lerp(1150, 800, rise) + Math.sin(st * 2.0) * 10 + j.dy * 1.2, { scale: lerp(0.6, 0.92, rise) * (sp ? sp.sx : 0) * (1 + 0.012 * Math.sin(st * 2.4)), rot: Math.sin(st * 1.6) * 0.03 + (sp ? sp.rot : 0) + j.rot, alpha: 1 });
    this.rays.mat.opacity = tb >= 0 ? clamp(tb / 0.3) * (0.35 + 0.15 * Math.sin(gt * 5)) : 0;
    this.rays.mesh.rotation.z = gt * 0.18;
    // sparkle burst + flash
    if (tb >= 0) {
      const sb = popState(t, burstT, { dur: 0.4, seed: 4, rotAmp: 0.6 });
      if (sb) placeSticker(this.spark, 540, 800, { scale: 1.5 * sb.sx, rot: tb * 1.5 + sb.rot, alpha: clamp(1.5 - tb * 1.6) }); else this.spark.mesh.visible = false;
      ctx.ov.flash = [Math.max(0, 0.55 - tb * 1.6) * 0.7, '#fff3c4'];
    } else this.spark.mesh.visible = false;
    // rescued crib cameo pops at t≈2.2 (60.8s "مادر و کودکی") and floats at lower-left
    const cp = popState(t, 2.1, { dur: 0.4, seed: 21, rotAmp: 0.25 });
    placeSticker(this.crib, 270 + j.dx, 1500 + Math.sin(st * 1.6) * 5 + j.dy, { scale: 0.86 * (cp ? cp.sx : 0), rot: (cp ? cp.rot : 0) + 0.04 * Math.sin(st * 1.5) + j.rot, alpha: cp ? cp.alpha : 0 });
    ctx.ov.flameGlow = [540, 1400, 820, '#ff9a3a', 0.22 + 0.07 * Math.sin(gt * 11)];
    ctx.ov.motes = { n: 54, color: '#ffe27a', speed: 1.4, seed: 27, alpha: 0.85, drift: 60, size: [1.5, 5] };
    ctx.ov.vignette = 0.52;
    ctx.ov.tint = ['#ffb45a', 0.1 + 0.08 * (tb >= 0 ? clamp(1 - tb / 2) : 0), 'soft-light'];
  }
});
