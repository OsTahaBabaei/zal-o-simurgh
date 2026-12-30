// Sticker-collage beats (new visual style, same timing/narration). Each beat: layered aged-paper washes + tazhib ornaments,
// die-cut stickers with white outline & soft shadow, pop/peel entry-exit, stop-motion jitter, 5+ parallax layers.
import { stage, beat, addFull } from './core.js';
import { W, H, CAM_Z } from './engine.js';
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, easeOut, easeIn, easeOutBack, key, mix, rgba, shade, frac, hash2 } from './util.js';
import { PAL, drawFeather, drawSimurgh, drawSimurghShadow, drawCloud, glow } from './paint.js';
import { drawSamFront, drawSamBack, drawZalBaby, drawZalYouth, drawTalon } from './chars.js';
import * as SC from './scenery.js';
import { FW, FH, FX0, FY0 } from './scenery.js';
import { makeSticker, addSticker, placeSticker, popState, peelState, smT, smJitter, paperBg, drawShamseh, drawTazhibFrame, tazhibLayer, fullCanvasOf, drawGoldText, key2, SM_FPS } from './sticker.js';

// small cloud sticker draw (uses paint.drawCloud)
const cloudDraw = (x, y, s, color = '#fbf6ea', line = '#3a4a5e', flip = 1, curls = true) => g => drawCloud(g, x, y, s, { color, line, flip, curls });
const stickers = {}; // saved for sheets
export { stickers, mound };

// shared: a paper "sun/moon disc" sticker
function disc(g, r, opt = {}) {
  const { c0 = '#fff4cc', c1 = '#f0b23a', c2 = '#8f4f14', ring = true } = opt;
  const gr = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r); gr.addColorStop(0, c0); gr.addColorStop(0.7, c1); gr.addColorStop(1, c2);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = gr; g.fill(); g.lineWidth = Math.max(3, r * 0.035); g.strokeStyle = '#3a1e08'; g.stroke();
  if (ring) { g.beginPath(); g.arc(0, 0, r * 0.82, 0, 7); g.lineWidth = Math.max(2, r * 0.02); g.strokeStyle = 'rgba(70,34,8,0.5)'; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.03, 0, 7); g.fillStyle = 'rgba(90,44,10,0.55)'; g.fill(); } }
}
// snow mound sticker
function mound(g, w, h, opt = {}) {
  const { c0 = '#ffffff', c1 = '#bcd2e6', line = '#33465c' } = opt;
  g.beginPath(); g.moveTo(-w / 2, h * 0.5); g.bezierCurveTo(-w * 0.42, -h * 0.35, -w * 0.12, -h * 0.5, 0, -h * 0.5); g.bezierCurveTo(w * 0.16, -h * 0.5, w * 0.42, -h * 0.3, w / 2, h * 0.5); g.closePath();
  const gr = g.createLinearGradient(0, -h * 0.5, 0, h * 0.5); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fill(); g.lineWidth = 4.5; g.strokeStyle = line; g.lineJoin = 'round'; g.stroke();
  g.strokeStyle = 'rgba(70,100,130,0.45)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-w * 0.28 + i * w * 0.16, h * 0.12); g.quadraticCurveTo(-w * 0.2 + i * w * 0.16, h * 0.26, -w * 0.12 + i * w * 0.16, h * 0.2); g.stroke(); }
}

// =====================================================================
// B1 — HOOK (sticker collage): giant eye sticker + "white hair" sticker + paper
// 0.00 - 2.16
// =====================================================================
{
  const eyeDraw = (g) => {
    // big baby eye (design ~ 700x440) drawn around origin
    g.save();
    g.beginPath(); g.moveTo(-330, 20); g.quadraticCurveTo(-80, -230, 320, -70); g.quadraticCurveTo(60, 220, -330, 20); g.closePath();
    g.fillStyle = '#fbf6ec'; g.fill(); g.save(); g.clip();
    const ig = g.createRadialGradient(0, 0, 10, 10, 5, 172); ig.addColorStop(0, '#5a7fa0'); ig.addColorStop(0.55, '#2c4661'); ig.addColorStop(0.88, '#16283c'); ig.addColorStop(1, '#0c1622');
    g.fillStyle = ig; g.beginPath(); g.arc(10, 5, 170, 0, 7); g.fill();
    const rr = rng(5); g.strokeStyle = 'rgba(156,192,220,0.4)'; g.lineWidth = 3;
    for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283 + rr() * 0.1, r0 = 62 + rr() * 20, r1 = 150 + rr() * 16; g.beginPath(); g.moveTo(10 + Math.cos(a) * r0, 5 + Math.sin(a) * r0); g.lineTo(10 + Math.cos(a) * r1, 5 + Math.sin(a) * r1); g.stroke(); }
    g.strokeStyle = 'rgba(11,18,28,0.6)'; g.lineWidth = 6; g.beginPath(); g.arc(10, 5, 158, 0, 7); g.stroke();
    g.fillStyle = '#06080c'; g.beginPath(); g.arc(10, 5, 78, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(-42, -48, 36, 26, -0.5, 0, 7); g.fill();
    g.fillStyle = 'rgba(223,243,255,0.85)'; g.beginPath(); g.arc(52, 50, 14, 0, 7); g.fill();
    const sh = g.createLinearGradient(0, -240, 0, -40); sh.addColorStop(0, 'rgba(26,40,60,0.45)'); sh.addColorStop(1, 'rgba(26,40,60,0)'); g.fillStyle = sh; g.fillRect(-360, -260, 720, 240);
    g.restore();
    g.strokeStyle = PAL.ink; g.lineWidth = 24; g.lineCap = 'round'; g.beginPath(); g.moveTo(-336, 18); g.quadraticCurveTo(-80, -246, 326, -72); g.stroke();
    g.lineWidth = 13; g.beginPath(); g.moveTo(-326, 26); g.quadraticCurveTo(60, 238, 322, -62); g.stroke();
    g.lineWidth = 8; for (let i = 0; i < 6; i++) { const lx = 280 + i * 12, ly = -62 + i * 13; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 44, ly - 16 + i * 8); g.stroke(); }
    g.restore();
  };
  const locksDraw = (g) => {
    // bundle of white snow-hair locks (design ~ 560x900) around origin; drawn so strands sweep from top-right to bottom-left
    const lock = (x0, y0, cx1, cy1, x1, y1, wdt, col = '#ffffff') => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = wdt + 13; g.strokeStyle = '#22303e'; g.stroke();
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = wdt; g.strokeStyle = col; g.stroke();
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = Math.max(2, wdt * 0.16); g.strokeStyle = 'rgba(160,190,215,0.8)'; g.stroke();
    };
    // many short spiky locks (like the sheet) fanning from a top-right corner
    const r = rng(21);
    for (let i = 0; i < 11; i++) {
      const a = -0.05 - i * 0.11; // fan angles (pointing left-down)
      const bx = 200 - i * 14, by = -300 + i * 44;
      const L = 300 + r() * 150 + i * 14;
      const tx = bx - Math.cos(a) * L, ty = by + Math.abs(Math.sin(a)) * L * 0.95 + 60;
      lock(bx, by, (bx + tx) / 2 + 18 * (r() - 0.5), (by + ty) / 2 - 24 - i * 4, tx, ty, 44 + r() * 22, i % 3 === 0 ? '#f2f8ff' : '#ffffff');
    }
    // a single hero strand crossing the eye, with a curl
    lock(230, -200, 40, 60, -190, 500, 50, '#ffffff');
    lock(120, -270, -160, 30, -300, 330, 40, '#f4f9ff');
  };
  const crossDraw = (g) => { // single hero strand for the eye-crossing layer (spins/breathes)
    g.lineCap = 'round'; g.beginPath(); g.moveTo(210, -260); g.quadraticCurveTo(-20, 20, -190, 300); g.lineWidth = 55 + 11; g.strokeStyle = '#22303e'; g.stroke(); g.beginPath(); g.moveTo(210, -260); g.quadraticCurveTo(-20, 20, -190, 300); g.lineWidth = 55; g.strokeStyle = '#ffffff'; g.stroke(); g.beginPath(); g.moveTo(210, -260); g.quadraticCurveTo(-20, 20, -190, 300); g.lineWidth = 9; g.strokeStyle = 'rgba(160,190,215,0.85)'; g.stroke();
  };
  const c1 = makeCanvas(900, 640), g1 = c1.getContext('2d'); g1.translate(450, 320); eyeDraw(g1);
  const eyeSt = makeSticker(900, 640, eyeDraw, { outline: 15, blur: 26, offsetY: 16, doubleOutline: 5 });
  // the hook: eye sticker placed large, slightly rotated so it reads as a scrapbook scrap
  stickers.hookEye = eyeSt;
  // hero white strand crossing the eye (own sticker, sways)
  const heroStrand = makeSticker(520, 660, g => {
    g.lineCap = 'round'; g.beginPath(); g.moveTo(170, -300); g.bezierCurveTo(150, -120, 20, 80, -150, 300); g.lineWidth = 38 + 11; g.strokeStyle = '#22303e'; g.stroke();
    g.beginPath(); g.moveTo(170, -300); g.bezierCurveTo(150, -120, 20, 80, -150, 300); g.lineWidth = 38; g.strokeStyle = '#ffffff'; g.stroke();
    g.beginPath(); g.moveTo(170, -300); g.bezierCurveTo(150, -120, 20, 80, -150, 300); g.lineWidth = 4; g.strokeStyle = 'rgba(150,180,208,0.75)'; g.stroke();
    g.beginPath(); g.moveTo(150, -260); g.bezierCurveTo(130, -100, 30, 60, -100, 240); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.stroke();
  }, { outline: 15, blur: 24, offsetY: 14 });
  stickers.heroStrand = heroStrand;
  // white hair tuft sticker (fan of snow locks) placed at upper right of the eye
  const tuftSt = makeSticker(620, 700, g => {
    const lock = (x0, y0, cx1, cy1, x1, y1, wdt, col = '#ffffff') => {
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = wdt + 13; g.strokeStyle = '#22303e'; g.stroke();
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = wdt; g.strokeStyle = col; g.stroke();
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = Math.max(2, wdt * 0.16); g.strokeStyle = 'rgba(160,190,215,0.8)'; g.stroke();
    };
    const r = rng(27);
    for (let i = 0; i < 9; i++) {
      const a = -0.25 + i * 0.3; // pointing left/down-left
      const bx = 250 - i * 34, by = -40 + i * 44;
      const L = 320 + r() * 120 + i * 22;
      const tx = bx - Math.cos(a) * L, ty = by + Math.sin(a) * L + 80;
      lock(bx, by, (bx + tx) / 2 + 14 * (r() - 0.5), (by + ty) / 2 - 26, tx, ty, 46 + r() * 20, i % 3 === 0 ? '#f2f8ff' : '#ffffff');
    }
  }, { outline: 15, blur: 24, offsetY: 14 });
  stickers.tuft = tuftSt;
  beat({
    id: 'b1', start: 0.0, end: 2.16,
    build() {
      const S = stage;
      addFull('b1_paper', -250, fullCanvasOf(g => paperBg(g, { base: '#efe2c4', seed: 11, wash: [[0, '#1c3d62', 0.62], [0.48, '#4f7ea8', 0.45], [1, '#cfe0ee', 0.28]], watermark: [540, 700, 430, 0.08, 'cold'] })));
      addFull('b1_taz', -160, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'cold' })));
      // washi tape + snow "paper" torn strip behind the eye
      const sew = S.addLayer('b1_snowpaper', { canvas: fullCanvasOf(g => { const r = rng(8); g.save(); g.translate(540, 980); g.rotate(-0.16); g.beginPath(); g.moveTo(-470, -160); for (let i = 0; i <= 20; i++) g.lineTo(-470 + i * 47, -160 + (i % 2 ? 14 : -12)); g.lineTo(470, 210); for (let i = 20; i >= 0; i--) g.lineTo(-470 + i * 47, 210 + (i % 2 ? -16 : 12)); g.closePath(); g.fillStyle = 'rgba(236,244,251,0.93)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2c3e52'; g.stroke(); g.restore(); const rr = rng(4); for (let i = 0; i < 16; i++) { g.fillStyle = rgba('#ffffff', 0.9); g.beginPath(); g.arc(rr() * 1080, rr() * 1920, 3 + rr() * 8, 0, 7); g.fill(); } }), z: -110, px: 0, py: 0 });
      // stickers
      this.tuft = addSticker('b1_tuft', tuftSt, -70, { renderOrder: 0 });
      addSticker('b1_eye', eyeSt, -40, { renderOrder: 1 });
      this.strand = addSticker('b1_strand', heroStrand, 10, { renderOrder: 2 });
      this.fx1 = addFull('b1_fx', 0, fullCanvasOf(g => { const r = rng(31); for (let i = 0; i < 9; i++) { const x = r() * 1080, y = r() * 1920, rad = 60 + r() * 150, gr = g.createRadialGradient(x, y, rad * 0.62, x, y, rad); gr.addColorStop(0, 'rgba(240,248,255,0)'); gr.addColorStop(0.8, 'rgba(240,248,255,0.34)'); gr.addColorStop(1, 'rgba(240,248,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); } }));
      this.fgSnow = addFull('b1_fgsnow', 170, fullCanvasOf(g => { const r = rng(44); for (let i = 0; i < 14; i++) { const x = r() * 1080, y = r() * 1920, rad = 30 + r() * 80; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.92)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); } }));
    },
    update(t, ctx) {
      const D = 2.16, u = t / D, st = smT(t), gt = ctx.gt;
      const j = smJitter(gt, 1, 1.1);
      // camera: gentle push + sway
      stage.setCamera({ x: lerp(26, -18, smooth(u)), y: lerp(18, -10, smooth(u)), dz: lerp(0, 120, smooth(u)), zoom: lerp(1.0, 1.06, smooth(u)), roll: lerp(-0.018, 0.012, u) });
      // eye sticker: pop-in quick at start (arrives already mid-pop to be alive frame 1) then slow push & wobble
      const pop = popState(t, -0.10, { dur: 0.42, seed: 3, rotAmp: 0.2 });
      const drift = { x: lerp(545, 515, smooth(u)), y: lerp(960, 910, smooth(u)), s: lerp(1.04, 1.14, smooth(u)), rot: lerp(0.12, 0.04, smooth(u)) };
      placeSticker(stage.layer('b1_eye'), drift.x + j.dx, drift.y + j.dy, { scale: drift.s * pop.sx, rot: drift.rot + j.rot + (1 - pop.sx) * -0.3, alpha: clamp(pop.alpha * 1.0) });
      // white tuft at upper-right & the hero strand sweeping across the eye (slow sway)
      placeSticker(this.tuft, lerp(880, 840, smooth(u)) + j.dx, lerp(470, 430, smooth(u)) + j.dy, { scale: 0.78, rot: -0.22 + 0.03 * Math.sin(st * 2.1) + j.rot });
      placeSticker(this.strand, lerp(540, 505, smooth(u)) + j.dx * 1.4, lerp(960, 930, smooth(u)) + j.dy * 1.4 + Math.sin(st * 1.6) * 4, { scale: 1.12, rot: 0.42 + 0.04 * Math.sin(st * 1.9) + j.rot * 1.2 });
      // clouds/fx drift
      const fx = stage.layer('b1_fx'); fx.mesh.position.x = 0.5 * ((CAM_Z) / CAM_Z) + Math.sin(t * 1.1) * 3; fx.mesh.position.y = 0.7 + Math.sin(t * 0.8) * 3;
      const fs = stage.layer('b1_fgsnow'); fs.mesh.position.y = 0.7 + ((t * 120) % 60) - 30; fs.mesh.position.x = 0.5 + Math.sin(t * 0.9) * 5;
      // overlay: soft snow + blue bokeh + vignette
      ctx.ov.snow = { n: 46, density: 0.75, alpha: 0.75, size: [2, 7], wind: -60, fall: 140, seed: 51 };
      ctx.ov.bokeh = { color: '#e6f3ff', n: 18, alpha: 0.28, t: gt, seed: 3 };
      ctx.ov.tint = ['#1b4a86', 0.34, 'soft-light'];
      ctx.ov.vignette = 0.46;
    }
  });
}

// =====================================================================
// B-shadow — SIMURGH'S ENTRANCE (sticker collage): shadow spreads across sky, beat of stillness (silence 24.90-29.44), then WINGS FILL THE FRAME + camera shake 29.44-31.32
// beat: 24.90 - 31.32
// =====================================================================
{
  // far sky sticker disc (huge turquoise-gold sun disc) + shadow silhouette of simurgh
  const shadowSt = makeSticker(1300, 1000, g => {
    // dark silhouette silhouette of simurgh in 'flight' pose: we draw the simurgh then flatten to ink via source-atop
    g.save(); g.translate(0, 30); drawSimurgh(g, { x: 0, y: 0, s: 1.22, wing: 0.62, tailSpread: 0.34, body: '#0a1118', body2: '#0a1118', goldC: '#12202a', gold2: '#1a2c38', ink: '#060b10', eye: '#05080c', beak: '#0c131a', lw: 3, crest: true }); g.restore();
  }, { outline: 16, blur: 30, offsetY: 18, outlineColor: '#0d1822', shadow: 'rgba(0,0,0,0.5)' });
  // turquoise-gold full simurgh sticker (hero)
  const simSt = makeSticker(1400, 1120, g => { g.save(); g.translate(0, 40); drawSimurgh(g, { x: 0, y: 0, s: 1.32, wing: 0.66, tailSpread: 0.34, lw: 5 }); g.restore(); }, { outline: 18, blur: 34, offsetY: 18, doubleOutline: 6 });
  stickers.simurgh = simSt;
  const cloudA = makeSticker(420, 200, cloudDraw(0, 0, 1.18, '#e9f6f4', '#1f5a66', 1), { outline: 13, blur: 20, offsetY: 12 });
  const cloudB = makeSticker(400, 190, cloudDraw(0, 0, 1.12, '#d7efee', '#1f5a66', -1), { outline: 13, blur: 20, offsetY: 12 });
  const cloudC = makeSticker(360, 170, cloudDraw(0, 0, 1.0, '#fff3cf', '#8a5a14', 1), { outline: 13, blur: 20, offsetY: 12 });
  const sunSt = makeSticker(520, 520, g => { disc(g, 236, { c0: '#eafff8', c1: '#4fc3b8', c2: '#156b70' }); }, { outline: 14, blur: 24, offsetY: 14, doubleOutline: 5 });
  // foreground cloud frame (top & bottom paper clouds) for depth
  const fgClouds = fullCanvasOf(g => {
    const r = rng(77);
    for (let i = 0; i < 7; i++) { const x = i < 4 ? 60 + i * 260 : 900 - (i - 4) * 210; const y = i < 4 ? 1930 + (i % 2) * 60 : 340 - (i % 2) * 40; drawCloud(g, x, y, 1.55, { color: i % 2 ? '#d9f1ee' : '#f6e8c0', line: '#1f5a66', alpha: 0.9, flip: i % 2 ? 1 : -1 }); }
  });
  stickers.simClouds = [cloudA, cloudB, cloudC];

  beat({
    id: 'b_shadow', start: 24.90, end: 31.32,
    build() {
      addFull('bs_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f0e4c6', seed: 19, wash: [[0, '#0f6a6a', 0.55], [0.42, '#2aa7a0', 0.38], [0.75, '#f2c45a', 0.30], [1, '#e8a63a', 0.42]], watermark: [540, 820, 470, 0.10, 'turq'] })));
      addFull('bs_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'turq' })));
      addSticker('bs_sun', sunSt, -150);
      addSticker('bs_c1', cloudA, -110); addSticker('bs_c2', cloudB, -100); addSticker('bs_c3', cloudC, -95);
      // shadow sticker (dark) between clouds and foreground
      addSticker('bs_shadow', shadowSt, -30, { renderOrder: 2 });
      // the real simurgh appears at 29.44
      addSticker('bs_sim', simSt, 20, { renderOrder: 4 });
      addFull('bs_fgclouds', 150, fgClouds);
      // gold rays burst layer (dynamic)
      this.rays = fullCanvasOf(g => {
        g.save(); g.translate(540, 900);
        for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a - 0.045) * 1500, Math.sin(a - 0.045) * 1500); g.lineTo(Math.cos(a + 0.045) * 1500, Math.sin(a + 0.045) * 1500); g.closePath(); const gr = g.createLinearGradient(Math.cos(a) * 120, Math.sin(a) * 120, Math.cos(a) * 900, Math.sin(a) * 900); gr.addColorStop(0, 'rgba(255,236,160,0.55)'); gr.addColorStop(1, 'rgba(255,207,74,0)'); g.fillStyle = gr; g.fill(); }
        g.restore();
      });
      this.raysL = addFull('bs_rays', -60, this.rays, { additive: true, alpha: 0 });
    },
    update(t, ctx) {
      const gt = ctx.gt, j = smJitter(gt, 5, 1.0);
      // --- phase 1: 0 .. 4.54 (24.90-29.44) shadow spreads, then stillness; phase 2: 4.54.. (29.44-31.32) simurgh bursts + shake
      const tBurst = 29.44 - 24.90; // 4.54
      const tb = t - tBurst;
      // camera
      let cam = { x: 0, y: 0, dz: 0, zoom: 1, roll: 0 };
      // shadow sweep: from top-left across the sky downward, covering the light
      const spread = smooth(clamp(t / 2.6));
      const shX = lerp(-480, 560, spread), shY = lerp(-360, 700, smooth(clamp(t / 3.2))), shS = lerp(0.8, 1.04, spread), shRot = lerp(-0.35, -0.06, spread);
      // cover-the-sky wipe: a dark ink wash layer grows with spread (we fake with a second darkened paper layer top)
      const sh = stage.layer('bs_shadow');
      const shIn = popState(t, 0.06, { dur: 0.5, seed: 2, rotAmp: 0.1 });
      placeSticker(sh, shX, shY, { scale: shS * (shIn ? shIn.sx : 0), rot: shRot + j.rot, alpha: 1 });
      // shadow darkens whole scene between spread 0.35..1 (dusk)
      ctx.ov.tint = ['#3b5668', 0.34 * smooth(clamp((t - 0.4) / 2.0)) * (tb < 0 ? 1 : Math.max(0, 1 - tb / 0.35)), 'multiply'];
      // sun + clouds drift, dim with shadow
      placeSticker(stage.layer('bs_sun'), 760 + Math.sin(t * 0.6) * 10, 560 + Math.cos(t * 0.5) * 8, { scale: 0.92 + 0.04 * spread, rot: 0.05 * Math.sin(t * 0.4) + j.rot * 0.4 });
      placeSticker(stage.layer('bs_c1'), 200 + t * 14, 1400 + Math.sin(t * 0.8) * 10, { scale: 1.0, rot: j.rot, alpha: 0.95 });
      placeSticker(stage.layer('bs_c2'), 850 - t * 10, 1560 + Math.sin(t * 0.7 + 1) * 10, { scale: 1.0, rot: j.rot, alpha: 0.95 });
      placeSticker(stage.layer('bs_c3'), 560 + Math.sin(t * 0.5) * 16, 1640, { scale: 0.9, rot: j.rot, alpha: 0.9 });
      // sun disc dimming overlay: draw tint via pop of clouds
      // --- phase 2: burst ---
      const sim = stage.layer('bs_sim'); const rays = stage.layer('bs_rays');
      if (tb < 0) {
        // before burst: hide simurgh/rays
        sim.mat.opacity = 0; sim.mesh.visible = false; rays.mat.opacity = 0;
        // silence beat: slow push towards centre while shadow sits
        cam.zoom = lerp(1.0, 1.05, smooth(t / tBurst)); cam.y = lerp(10, -20, smooth(t / tBurst));
      } else {
        // burst: simurgh sticker P O P S in big, wings fill the frame; camera shakes hard (decreasing)
        const b = tb / (31.32 - 29.44); // 0..1
        const pop = easeOutBack(clamp(tb / 0.32));
        const sBase = lerp(0.55, 1.18, smooth(clamp(tb / 0.5))) + 0.16 * smooth(clamp((tb - 0.3) / 1.0));
        const shakeAmp = 26 * Math.exp(-tb * 2.6) + 5;
        const sx = Math.sin(gt * 61) * shakeAmp * 0.6 + (hash2(Math.floor(gt * 30), 5, 9) - 0.5) * shakeAmp;
        const sy = Math.cos(gt * 53) * shakeAmp * 0.5 + (hash2(Math.floor(gt * 30), 6, 9) - 0.5) * shakeAmp;
        cam.x = sx; cam.y = sy + lerp(40, -30, b); cam.zoom = lerp(1.28, 1.08, smooth(b)); cam.dz = lerp(-40, 90, smooth(b)); cam.roll = Math.sin(gt * 47) * 0.012 * Math.exp(-tb * 2) + 0.004 * Math.sin(gt * 5);
        // simurgh sticker grows until wings fill frame (scale 1.32 base → about 1.05 at z=20 so it overflows 1080 width)
        const sc = sBase * 1.02;
        placeSticker(sim, 540 + j.dx * 2 + Math.sin(gt * 40) * 4 * Math.exp(-tb * 2), 880 + j.dy * 2 + Math.sin(gt * 33) * 4 * Math.exp(-tb * 2), { scale: sc * (0.9 + 0.1 * pop), rot: lerp(-0.12, 0.0, smooth(clamp(tb / 0.4))) + j.rot, alpha: clamp(tb / 0.08) });
        rays.mesh.visible = true; rays.mat.opacity = clamp(tb / 0.15) * (0.55 + 0.25 * Math.sin(gt * 6)); rays.mesh.rotation.z = gt * 0.22;
        // flash on burst
        ctx.ov.flash = [Math.max(0, 0.75 - tb * 2.6) * 0.8, '#fff3c4'];
        ctx.ov.tint = ['#ffd27a', 0.16 * smooth(clamp(tb / 0.3)), 'soft-light'];
        ctx.ov.flameGlow = [540, 880, 900, '#ffe9a8', 0.16 + 0.05 * Math.sin(gt * 9)];
        ctx.ov.snow = { n: 24, density: 0.6, alpha: 0.45, size: [1.5, 4], wind: -30, fall: 110, seed: 17 };
      }
      // cam + stop-motion stage jitter
      stage.setCamera({ x: cam.x + j.dx * 0.6, y: cam.y + j.dy * 0.6, dz: cam.dz, zoom: cam.zoom, roll: cam.roll + j.rot * 0.3 });
      const fc = stage.layer('bs_fgclouds'); fc.mesh.position.x = 0.5 + Math.sin(gt * 0.8) * 4; fc.mesh.position.y = 0.7 + Math.cos(gt * 0.7) * 3;
      // tazhib & paper layers micro-jitter (paper stops)
      const tz = stage.layer('bs_taz'); if (tz) { tz.mesh.position.x += (hash2(Math.floor(gt * SM_FPS), 12, 1) - 0.5) * 0.3 * 0.5; }
      ctx.ov.vignette = 0.46 + (tb >= 0 ? 0.1 : 0.12 * spread);
      ctx.ov.motes = tb >= 0 ? { n: 44, color: '#ffd97a', speed: 1.4, seed: 7, alpha: 0.8, drift: 60 } : null;
    }
  });
}

// =====================================================================
// B-finale — ROSTAM (sticker collage): great pyre, Rostam's shadow rises from the fire, «رستم» carved in gold; ends with a feather falling to loop into B1
// beat: 63.92 - 67.81
// =====================================================================
{
  // --- pyre sticker: a blazing bonfire of teardrop flames + crossed logs ---
  const flameShape = (g, x, y, w, h, lean, cLow, cMid, cTop) => {
    g.beginPath(); g.moveTo(x - w, y);
    g.bezierCurveTo(x - w * 1.25, y - h * 0.38, x - w * 0.2 + lean * 0.2, y - h * 0.66, x + lean, y - h);
    g.bezierCurveTo(x + lean * 0.5 + w * 0.35, y - h * 0.66, x + w * 1.22, y - h * 0.34, x + w, y);
    g.quadraticCurveTo(x, y + w * 0.45, x - w, y); g.closePath();
    const gr = g.createLinearGradient(0, y, 0, y - h); gr.addColorStop(0, cLow); gr.addColorStop(0.35, cMid); gr.addColorStop(1, cTop);
    g.fillStyle = gr; g.fill(); g.lineWidth = 4.4; g.strokeStyle = '#3a1206'; g.lineJoin = 'round'; g.stroke();
    // inner tongue
    g.beginPath(); g.moveTo(x - w * 0.42, y - 8); g.bezierCurveTo(x - w * 0.5, y - h * 0.3, x - w * 0.05 + lean * 0.3, y - h * 0.45, x + lean * 0.55, y - h * 0.62); g.bezierCurveTo(x + lean * 0.3 + w * 0.18, y - h * 0.4, x + w * 0.42, y - h * 0.25, x + w * 0.42, y - 8); g.closePath();
    g.fillStyle = 'rgba(255,240,170,0.85)'; g.fill();
  };
  const pyreSt = makeSticker(900, 820, g => {
    // crossed charred logs
    const log = (x0, y0, x1, y1, th) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = th + 9; g.strokeStyle = '#22120a'; g.stroke(); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = th; g.strokeStyle = '#6b3d1c'; g.stroke(); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = th * 0.3; g.strokeStyle = '#a8642e'; g.stroke(); };
    // back flames first
    flameShape(g, -250, 300, 96, 520, -60, '#ffb02e', '#f05a24', '#d8351a');
    flameShape(g, 250, 300, 96, 500, 55, '#ffb02e', '#f05a24', '#d8351a');
    flameShape(g, 0, 300, 200, 700, 10, '#ffc23a', '#f25c22', '#b3201c');
    flameShape(g, -130, 300, 120, 560, -24, '#ffd34d', '#ff7a26', '#d83a1a');
    flameShape(g, 135, 300, 118, 540, 22, '#ffd34d', '#ff7a26', '#d83a1a');
    // logs
    log(-330, 300, 330, 190, 52); log(330, 300, -330, 190, 52);
    // front flames (brighter, central tongue)
    flameShape(g, 0, 320, 150, 430, -8, '#fff0a0', '#ffb02e', '#ff6a1e');
    flameShape(g, -58, 320, 80, 330, -18, '#fff6c4', '#ffc94a', '#ff8a2a');
    flameShape(g, 64, 320, 76, 310, 16, '#fff6c4', '#ffc94a', '#ff8a2a');
    g.fillStyle = '#ffe98a'; for (let i = 0; i < 26; i++) { const r = rng(100 + i); g.beginPath(); g.arc((r() - 0.5) * 520, 240 - r() * 420, 3 + r() * 6, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#7a2a0c'; g.stroke(); }
  }, { outline: 15, blur: 26, offsetY: 14, doubleOutline: 5 });
  stickers.pyre = pyreSt;
  // embers sticker sheet (gold sparks floating upward)
  const emberSt = makeSticker(900, 1100, g => { const r = rng(9); for (let i = 0; i < 34; i++) { const x = (r() - 0.5) * 720, y = (r() - 0.5) * 980; const s = 4 + r() * 8; g.beginPath(); g.moveTo(x, y - s * 1.6); g.quadraticCurveTo(x + s, y, x, y + s * 0.8); g.quadraticCurveTo(x - s, y, x, y - s * 1.6); g.closePath(); g.fillStyle = i % 3 ? '#ffd24a' : '#fff0a0'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#ff8a1e'; g.stroke(); } }, { outline: 4, blur: 8, offsetY: 4 });

  // --- Rostam's giant shadow: a soaring, colossal silhouette seen from the pyre (heroic profile, mace on shoulder, plume, cape) ---
  const rostamShadow = (g) => {
    const fillP = (fn, lw = 5) => { g.beginPath(); fn(g); const gr = g.createLinearGradient(0, -460, 0, 480); gr.addColorStop(0, '#2a1a18'); gr.addColorStop(0.45, '#161018'); gr.addColorStop(1, '#0a070c'); g.fillStyle = gr; g.fill(); g.lineWidth = lw; g.strokeStyle = '#050308'; g.lineJoin = 'round'; g.stroke(); };
    // cape streaming to the left
    fillP(gg => { gg.moveTo(-70, -250); gg.bezierCurveTo(-210, -240, -300, -180, -360, -220); gg.bezierCurveTo(-320, -140, -260, -80, -180, -40); gg.bezierCurveTo(-240, 0, -290, 30, -310, 90); gg.bezierCurveTo(-220, 80, -150, 60, -90, 30); gg.closePath(); });
    // legs: wide power stance, knees out
    fillP(gg => { gg.moveTo(-70, 90); gg.bezierCurveTo(-110, 150, -140, 190, -150, 250); gg.lineTo(-120, 380); gg.lineTo(-30, 380); gg.lineTo(-48, 250); gg.bezierCurveTo(-30, 200, -20, 160, 0, 130); gg.bezierCurveTo(20, 160, 30, 200, 48, 250); gg.lineTo(30, 380); gg.lineTo(120, 380); gg.lineTo(150, 250); gg.bezierCurveTo(140, 190, 110, 150, 70, 90); gg.closePath(); });
    // boots
    fillP(gg => { gg.moveTo(-130, 360); gg.lineTo(-20, 360); gg.lineTo(-10, 410); gg.lineTo(-150, 410); gg.closePath(); });
    fillP(gg => { gg.moveTo(130, 360); gg.lineTo(20, 360); gg.lineTo(10, 410); gg.lineTo(150, 410); gg.closePath(); });
    // torso: broad V shoulders tapering to waist
    fillP(gg => { gg.moveTo(-120, 60); gg.bezierCurveTo(-160, 0, -190, -90, -186, -190); gg.bezierCurveTo(-160, -230, -90, -252, 0, -252); gg.bezierCurveTo(90, -252, 160, -230, 186, -190); gg.bezierCurveTo(190, -90, 160, 0, 120, 60); gg.quadraticCurveTo(0, 100, -120, 60); gg.closePath(); });
    // tiger-skin mantle (jagged fur collar) over the shoulders
    g.beginPath(); g.moveTo(-196, -168);
    for (let i = 0; i < 11; i++) { const u = i / 10; const px = -216 + u * 432, py = -224 - (i % 2 ? 34 : 6) - 14 * Math.sin(u * Math.PI); g.lineTo(px, py); g.lineTo(-192 + u * 384, -176); }
    g.lineTo(192, -128); g.lineTo(150, -42); g.lineTo(60, -86); g.lineTo(0, -66); g.lineTo(-60, -86); g.lineTo(-150, -42); g.lineTo(-192, -128); g.closePath(); g.fillStyle = '#1d1416'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#050308'; g.stroke();
    // fur stripes
    g.strokeStyle = 'rgba(255,170,80,0.35)'; g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-150 + i * 60, -208 + (i % 2) * 10); g.quadraticCurveTo(-140 + i * 60, -150, -156 + i * 60, -96); g.stroke(); }
    // head + neck
    fillP(gg => { gg.moveTo(-50, -252); gg.bezierCurveTo(-58, -306, -46, -360, 0, -372); gg.bezierCurveTo(46, -360, 58, -306, 50, -252); gg.closePath(); });
    // helmet dome with visor
    fillP(gg => { gg.moveTo(-64, -336); gg.bezierCurveTo(-70, -420, -30, -462, 0, -470); gg.bezierCurveTo(30, -462, 70, -420, 64, -336); gg.lineTo(56, -318); gg.lineTo(-56, -318); gg.closePath(); });
    // cheek guards
    fillP(gg => { gg.moveTo(-62, -340); gg.lineTo(-40, -290); gg.lineTo(-52, -262); gg.lineTo(-70, -318); gg.closePath(); }, 4);
    fillP(gg => { gg.moveTo(62, -340); gg.lineTo(40, -290); gg.lineTo(52, -262); gg.lineTo(70, -318); gg.closePath(); }, 4);
    // wing-horns of the helmet
    fillP(gg => { gg.moveTo(-58, -400); gg.bezierCurveTo(-110, -430, -140, -500, -116, -560); gg.bezierCurveTo(-88, -520, -60, -486, -38, -452); gg.closePath(); });
    fillP(gg => { gg.moveTo(58, -400); gg.bezierCurveTo(110, -430, 140, -500, 116, -560); gg.bezierCurveTo(88, -520, 60, -486, 38, -452); gg.closePath(); });
    // tall plume
    fillP(gg => { gg.moveTo(-6, -468); gg.bezierCurveTo(-44, -540, -26, -630, 26, -696); gg.bezierCurveTo(22, -626, 30, -566, 18, -468); gg.closePath(); });
    // face: eyes glow (battle fury), beard mass
    g.fillStyle = '#ffd24a'; g.shadowColor = 'rgba(255,190,60,0.95)'; g.shadowBlur = 20; g.beginPath(); g.ellipse(-24, -330, 12, 6.5, 0.28, 0, 7); g.fill(); g.beginPath(); g.ellipse(24, -330, 12, 6.5, -0.28, 0, 7); g.fill(); g.shadowBlur = 0; g.shadowColor = 'transparent';
    fillP(gg => { gg.moveTo(-44, -300); gg.bezierCurveTo(-70, -244, -36, -190, 0, -168); gg.bezierCurveTo(36, -190, 70, -244, 44, -300); gg.closePath(); }, 4);
    // RIGHT arm: bent, holding the mace upright on the shoulder (gorz rising at right)
    fillP(gg => { gg.moveTo(150, -200); gg.bezierCurveTo(230, -210, 270, -260, 268, -330); gg.lineTo(320, -330); gg.bezierCurveTo(320, -230, 260, -130, 160, -110); gg.closePath(); });
    // mace shaft + bull-head mace
    fillP(gg => { gg.moveTo(270, -320); gg.lineTo(292, -640); gg.lineTo(322, -636); gg.lineTo(308, -318); gg.closePath(); }, 4);
    fillP(gg => { gg.moveTo(280, -636); gg.bezierCurveTo(220, -670, 196, -730, 220, -776); gg.bezierCurveTo(236, -760, 262, -740, 290, -746); gg.bezierCurveTo(300, -796, 330, -816, 356, -800); gg.bezierCurveTo(352, -760, 366, -710, 346, -680); gg.bezierCurveTo(330, -650, 306, -640, 280, -636); gg.closePath(); }, 5);
    fillP(gg => { gg.moveTo(224, -770); gg.bezierCurveTo(180, -790, 150, -840, 162, -880); gg.bezierCurveTo(184, -850, 214, -826, 244, -812); gg.closePath(); }, 4);
    fillP(gg => { gg.moveTo(350, -806); gg.bezierCurveTo(396, -830, 420, -882, 404, -926); gg.bezierCurveTo(390, -890, 364, -860, 336, -846); gg.closePath(); }, 4);
    fillP(gg => { gg.moveTo(300, -700); gg.bezierCurveTo(370, -700, 400, -750, 410, -800); gg.bezierCurveTo(400, -750, 400, -700, 340, -660); gg.closePath(); }, 4); // mace mane
    // LEFT hand on hip (fist)
    fillP(gg => { gg.moveTo(-150, -196); gg.bezierCurveTo(-232, -150, -250, -70, -208, 0); gg.lineTo(-160, -10); gg.bezierCurveTo(-186, -70, -176, -120, -122, -140); gg.closePath(); });
    // warm fire rim light rising from below
    g.globalCompositeOperation = 'source-atop';
    const rg = g.createLinearGradient(0, 440, 0, -520); rg.addColorStop(0, 'rgba(255,140,36,0.9)'); rg.addColorStop(0.26, 'rgba(255,100,26,0.42)'); rg.addColorStop(0.55, 'rgba(255,170,60,0.10)'); rg.addColorStop(1, 'rgba(255,200,90,0)');
    g.fillStyle = rg; g.fillRect(-500, -1000, 1000, 1500); g.globalCompositeOperation = 'source-over';
  };
  const rostamSt = makeSticker(1000, 1300, rostamShadow, { outline: 15, blur: 30, offsetY: 16, outlineColor: '#fff3cf', shadow: 'rgba(0,0,0,0.55)', doubleOutline: 6 });
  stickers.rostam = rostamSt;
  // warm glow backdrop (additive, no outline)
  const glowC = makeCanvas(FW, FH), gg = glowC.getContext('2d'); gg.translate(-FX0, -FY0);
  const rg = gg.createRadialGradient(540, 1280, 40, 540, 1280, 860); rg.addColorStop(0, 'rgba(255,190,80,0.8)'); rg.addColorStop(0.35, 'rgba(255,120,40,0.42)'); rg.addColorStop(1, 'rgba(255,80,20,0)'); gg.fillStyle = rg; gg.fillRect(FX0, FY0, FW, FH);

  // feather sticker: long classic quill (turquoise → gold → ember) with soft glow
  const feDraw = (g) => { drawFeather(g, -200, 0, 400, 0, { c1: '#f8e08e', c2: '#2aa7a0', c3: '#ff6a2a', tip: '#fff3c4', glowA: 0, ink: '#1a120e' }); };
  const feSt = makeSticker(520, 240, feDraw, { outline: 13, blur: 22, offsetY: 12 });
  stickers.bigFeather = feSt;

  beat({
    id: 'b_finale', start: 63.92, end: 67.81,
    build() {
      addFull('bf_paper', -260, fullCanvasOf(g => paperBg(g, { base: '#f2e2c0', seed: 29, wash: [[0, '#3a0f14', 0.60], [0.5, '#7a2418', 0.42], [0.82, '#e8731e', 0.34], [1, '#ffb340', 0.40]], watermark: [540, 700, 480, 0.10, 'fire'] })));
      addFull('bf_taz', -180, fullCanvasOf(g => drawTazhibFrame(g, { tone: 'fire' })));
      addFull('bf_glowback', -160, glowC, { additive: true });
      this.pyre = addSticker('bf_pyre', pyreSt, -90, { renderOrder: 1 });
      this.embers = addSticker('bf_embers', emberSt, 50, { renderOrder: 4 });
      addSticker('bf_rostam', rostamSt, -30, { renderOrder: 3 });
      // «رستم» gold calligraphy layer (design y = 430, centered)
      const tc = makeCanvas(FW, 460); const tg = tc.getContext('2d'); tg.translate(-FX0, 0); drawGoldText(tg, 'رستم', 540, 230, 230, { glowA: 0.9 });
      this.titleL = stage.addLayer('bf_title', { canvas: tc, z: 110, px: 0, py: 0, alpha: 0, renderOrder: 20 });
      this.titleY = 330;
      this.feather = addSticker('bf_feather', feSt, 170, { renderOrder: 5 });
    },
    update(t, ctx) {
      const gt = ctx.gt, D = 67.81 - 63.92, u = t / D, j = smJitter(gt, 9, 1.1);
      stage.setCamera({ x: lerp(-8, 8, smooth(u)) + j.dx * 0.5, y: lerp(24, -24, smooth(u)) + j.dy * 0.5, dz: lerp(0, 80, smooth(u)), zoom: lerp(1.0, 1.09, smooth(u)), roll: lerp(0.008, -0.005, u) + j.rot * 0.3 });
      // pyre at bottom center; stop-motion flame flicker (12fps)
      const f = Math.floor(gt * SM_FPS);
      const f1 = 0.94 + 0.14 * hash2(f, 3, 5), f2 = 0.94 + 0.14 * hash2(f, 8, 5);
      placeSticker(this.pyre, 540 + j.dx, 1500 + j.dy, { scale: 1.0, sx: 1.0 + 0.03 * (hash2(f, 4, 5) - 0.5), sy: f1, rot: 0.015 * Math.sin(gt * 3) });
      placeSticker(this.embers, 540 + j.dx * 1.5, 1180 + ((gt * 46) % 150) - 75, { scale: 1.0, rot: 0.06 * Math.sin(gt * 0.7) });
      // Rostam's shadow rises out of the fire (t 0.15..1.9)
      const rise = easeOut(clamp((t - 0.12) / 1.7));
      const ros = stage.layer('bf_rostam');
      const held = (hash2(Math.floor(gt * 8), 21, 4) - 0.5) * 3.0;
      placeSticker(ros, 520 + j.dx * 1.2 + held, lerp(1700, 1030, rise) + j.dy * 1.1, { scale: lerp(0.72, 0.88, rise), rot: lerp(0.06, -0.015, rise) + j.rot * 1.1, alpha: clamp((t - 0.02) / 0.35) });
      // title «رستم»: engraved when spoken (beat time ≈2.22); stays
      const tt = t - 2.0;
      const tl = this.titleL;
      if (tt > 0) {
        const vis = smooth(clamp(tt / 0.42));
        const s = 1 + 0.18 * (1 - easeOut(clamp(tt / 0.55)));
        const S = (CAM_Z - 110) / CAM_Z;
        tl.mesh.position.x = 0; tl.mesh.position.y = 0.5 * (960 - this.titleY) * S;
        tl.mesh.scale.set(s, s, 1); tl.mat.opacity = vis; tl.mesh.visible = true;
      } else { tl.mesh.visible = false; tl.mat.opacity = 0; }
      // feather drops from top-right from beat t≈2.35 to settle over the eye position (B1 opens with the eye at ~ (560,1020) — the cut/pop then continues the motion)
      const fT0 = 2.3;
      if (t >= fT0) {
        const fu = (t - fT0) / (D - 19.81 + fT0 + 0.02); // 0..1 over the rest of the beat
        const fv = clamp(fu);
        const fx_ = lerp(1010, 560, easeOut(fv)) + Math.sin(fv * 10) * 26; const fy_ = lerp(-80, 1000, fv * fv * 0.55 + fv * 0.45);
        const fRot = lerp(-0.5, 4.2, fv) + 0.28 * Math.sin(fv * 15);
        placeSticker(this.feather, fx_ + j.dx, fy_ + j.dy, { scale: lerp(0.62, 1.0, easeOut(fv)), rot: fRot, alpha: clamp((t - fT0) / 0.25) });
      } else { this.feather.mesh.visible = false; }
      ctx.ov.flameGlow = [540, 1380, 900, '#ff9a3a', 0.30 + 0.08 * Math.sin(gt * 11) + 0.04 * Math.sin(gt * 19)];
      ctx.ov.motes = { n: 60, color: '#ffe27a', speed: 1.2 + (tt > 0 ? 0.5 : 0), seed: 13, alpha: 0.85, drift: 60, size: [1.5, 5] };
      ctx.ov.vignette = 0.54;
      ctx.ov.tint = ['#ffb45a', 0.12, 'soft-light'];
    }
  });
}
