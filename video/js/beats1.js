// Beats: B1 hook, B2 palace (Sam turns), B3 Alborz birth/snow (matte collage clouds), B4 baby vs mountain, B5 shadow of simurgh
import { stage, beat, addFull, addRect, mkDyn, mkFullDyn } from './core.js';
import { W, H, resetOverlay } from './engine.js';
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, easeOut, easeIn, easeOutBack, key, mix, rgba, shade, frac, fbm, vnoise } from './util.js';
import { PAL, paperTexture, drawFeather, drawSimurgh, drawSimurghShadow, drawCloud, drawMountainRange, peak, glow, goldStroke, goldFill, inkPath } from './paint.js';
import { drawSamFront, drawSamBack, drawSamProfile, drawZalBaby, drawZalYouth, drawTalon } from './chars.js';
import * as SC from './scenery.js';
import { FW, FH, FX0, FY0, BLEED_X, BLEED_TOP, BLEED_BOT } from './scenery.js';
import { CAM_Z } from './engine.js';

// matte cutout of a sprite drawn on a paper-ish card. drawFn(g) draws at (cx,cy) in card coords.
export function makeMatte(Wc, Hc, cx, cy, drawFn, opt = {}) {
  const c = makeCanvas(Wc, Hc), g = c.getContext('2d');
  g.translate(cx, cy); drawFn(g, c); g.setTransform(1, 0, 0, 1, 0, 0);
  // soft paper edge: multiply a radial alpha rolloff near borders
  const img = g.getImageData(0, 0, Wc, Hc), d = img.data;
  const rx = opt.rx ?? Wc * 0.5, ry = opt.ry ?? Hc * 0.5, cx2 = opt.cx ?? Wc / 2, cy2 = opt.cy ?? Hc / 2, soft = opt.soft ?? 0.12;
  for (let y = 0; y < Hc; y += 1) for (let x = 0; x < Wc; x += 1) {
    const i = (y * Wc + x) * 4; if (d[i + 3] === 0) continue;
    const dx = Math.abs(x - cx2) / rx, dy = Math.abs(y - cy2) / ry;
    const e = Math.max(dx, dy);
    if (e > 1 - soft) { const k = clamp((1 - e) / soft); d[i + 3] = Math.round(d[i + 3] * k * k * (3 - 2 * k)); }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// =====================================================================
// B1 — HOOK: extreme close-up of the newborn's eye + one white hair lock
// 0.00 - 2.16
// =====================================================================
beat({
  id: 'b1', start: 0.0, end: 2.16,
  build() {
    // back: cold dawn bokeh (sky + snow light) — gradient + soft orbs
    addFull('b1_bg', -120, SC.fullCanvas(g => {
      const gr = g.createLinearGradient(0, 0, 0, 1920); gr.addColorStop(0, '#0d1c30'); gr.addColorStop(0.45, '#274a6c'); gr.addColorStop(0.75, '#7fa8c8'); gr.addColorStop(1, '#c7dcec');
      g.fillStyle = gr; g.fillRect(FX0, FY0, FW, FH);
      const r = rng(8);
      for (let i = 0; i < 42; i++) { const x = FX0 + r() * FW, y = FY0 + r() * 1700, rad = 40 + r() * 160; glow(g, x, y, rad, i % 3 ? '#bfe3ff' : '#ffffff', 0.05 + r() * 0.1); }
      // drifting large bokeh circles
      for (let i = 0; i < 16; i++) { const x = FX0 + r() * FW, y = 200 + r() * 1500, rad = 50 + r() * 110; glow(g, x, y, rad, '#e8f4ff', 0.1 + r() * 0.12); }
    }));
    // mid: soft cloud wisps (far)
    addFull('b1_clouds_mid', -40, SC.fullCanvas(g => {
      const r = rng(12);
      for (let i = 0; i < 16; i++) { const x = FX0 + r() * FW, y = 900 + r() * 1000; glow(g, x, y, 260 + r() * 200, '#dcecf8', 0.14 + r() * 0.1); }
    }));
    // hero: baby face CARD (closed-eye, peaceful) — the huge eye is the baby's right eye (screen-left because face turned 3/4)
    // We draw a dedicated CLOSE-UP eye + face patch (not the sheet's full body) for the hook, matching Zal's white hair & skin.
    const faceCanvas = makeCanvas(FW, FH);
    {
      const g = faceCanvas.getContext('2d'); g.translate(-FX0, -FY0);
      // soft face fill covering left/bottom (3/4 view, camera close to baby's eye)
      g.save();
      // skin backdrop
      const sg = g.createRadialGradient(430, 980, 100, 480, 1100, 1500);
      sg.addColorStop(0, '#fbe5d3'); sg.addColorStop(0.5, '#efc5a6'); sg.addColorStop(1, '#d9a582');
      g.fillStyle = sg; g.fillRect(FX0, FY0, FW, FH);
      // subtle skin texture
      const r = rng(21);
      for (let i = 0; i < 140; i++) { const x = r() * 1300 - 100, y = 400 + r() * 1500, rad = 30 + r() * 120; glow(g, x, y, rad, i % 2 ? '#ffd9c0' : '#e2a988', 0.05 + r() * 0.05); }
      // cheek blush (left bottom)
      glow(g, 160, 1580, 420, '#e07a5f', 0.22);
      // ---- the eye (giant, at design ~ (420, 980)) ----
      const ex = 430, ey = 975;
      // eye socket shading
      glow(g, ex + 40, ey - 30, 420, '#c99a7c', 0.3);
      // upper eyelid crease arcs
      g.strokeStyle = rgba('#7a4a34', 0.55); g.lineWidth = 10; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex - 330, ey + 10); g.quadraticCurveTo(ex - 60, ey - 300, ex + 330, ey - 90); g.stroke();
      g.strokeStyle = rgba('#7a4a34', 0.35); g.lineWidth = 7;
      g.beginPath(); g.moveTo(ex - 300, ey - 60); g.quadraticCurveTo(ex - 40, ey - 370, ex + 300, ey - 170); g.stroke();
      // eye white (sclera) almond
      g.save();
      g.beginPath();
      g.moveTo(ex - 330, ey + 20); g.quadraticCurveTo(ex - 80, ey - 240, ex + 320, ey - 70); g.quadraticCurveTo(ex + 60, ey + 230, ex - 330, ey + 20); g.closePath();
      g.fillStyle = '#fbf6ec'; g.fill(); g.clip();
      // iris: big dark blue-grey with radial fibers
      const ix = ex + 10, iy = ey + 5;
      const ig = g.createRadialGradient(ix - 20, iy - 20, 10, ix, iy, 170);
      ig.addColorStop(0, '#4d6f8f'); ig.addColorStop(0.55, '#2c4661'); ig.addColorStop(0.88, '#16283c'); ig.addColorStop(1, '#0c1622');
      g.fillStyle = ig; g.beginPath(); g.arc(ix, iy, 170, 0, 7); g.fill();
      const rr = rng(5);
      g.strokeStyle = rgba('#9cc0dc', 0.35); g.lineWidth = 3;
      for (let i = 0; i < 56; i++) { const a = i / 56 * 6.283 + rr() * 0.1, r0 = 62 + rr() * 20, r1 = 150 + rr() * 16; g.beginPath(); g.moveTo(ix + Math.cos(a) * r0, iy + Math.sin(a) * r0); g.lineTo(ix + Math.cos(a) * r1, iy + Math.sin(a) * r1); g.stroke(); }
      g.strokeStyle = rgba('#0b121c', 0.6); g.lineWidth = 6; g.beginPath(); g.arc(ix, iy, 158, 0, 7); g.stroke();
      // pupil
      g.fillStyle = '#06080c'; g.beginPath(); g.arc(ix, iy, 78, 0, 7); g.fill();
      // catchlights (window reflection of the sky)
      g.fillStyle = rgba('#ffffff', 0.95); g.beginPath(); g.ellipse(ix - 52, iy - 54, 36, 26, -0.5, 0, 7); g.fill();
      g.fillStyle = rgba('#dff3ff', 0.8); g.beginPath(); g.arc(ix + 44, iy + 46, 14, 0, 7); g.fill();
      // top lid shadow
      const sh = g.createLinearGradient(0, ey - 240, 0, ey - 40); sh.addColorStop(0, rgba('#1a2434', 0.45)); sh.addColorStop(1, rgba('#1a2434', 0));
      g.fillStyle = sh; g.fillRect(ex - 360, ey - 260, 720, 240);
      g.restore();
      // eyelids: heavy ink line upper, fine lower
      g.strokeStyle = PAL.ink; g.lineWidth = 26; g.lineCap = 'round';
      g.beginPath(); g.moveTo(ex - 336, ey + 18); g.quadraticCurveTo(ex - 80, ey - 246, ex + 326, ey - 72); g.stroke();
      g.lineWidth = 14; g.strokeStyle = rgba(PAL.ink, 0.9);
      g.beginPath(); g.moveTo(ex - 326, ey + 26); g.quadraticCurveTo(ex + 60, ey + 238, ex + 322, ey - 62); g.stroke();
      // tiny lashes
      g.strokeStyle = PAL.ink; g.lineWidth = 9;
      for (let i = 0; i < 7; i++) { const t = 0.1 + i * 0.11; const lx = ex + 280 + i * 14, ly = ey - 70 + i * 14; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 46, ly - 18 + i * 8); g.stroke(); }
      // tear glint at inner corner
      glow(g, ex - 300, ey + 30, 40, '#e8f6ff', 0.5);
      // ---- white hair locks: foreground of the face, one crosses the eye ----
      const lock = (x0, y0, cx1, cy1, x1, y1, wdt, col, stroke) => {
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1);
        g.lineWidth = wdt; g.lineCap = 'round'; g.strokeStyle = col; g.stroke();
        g.lineWidth = wdt + 12; g.strokeStyle = stroke; g.stroke(); // re-draw with stroke as outline behind? (order: draw outline first)
      };
      const drawLock = (x0, y0, cx1, cy1, x1, y1, wdt, col = '#ffffff', inkC = '#22303e', inkW = 10) => {
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = wdt + inkW; g.strokeStyle = inkC; g.stroke();
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = wdt; g.strokeStyle = col; g.stroke();
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx1, cy1, x1, y1); g.lineWidth = Math.max(2, wdt * 0.18); g.strokeStyle = rgba('#b9cde0', 0.7); g.stroke();
      };
      // hair mass top-right corner
      g.save();
      g.beginPath(); g.moveTo(520, -260); g.bezierCurveTo(700, -40, 960, 0, 1400, -80); g.lineTo(1400, 520); g.bezierCurveTo(1100, 420, 860, 480, 700, 380); g.bezierCurveTo(560, 280, 520, 100, 520, -260); g.closePath();
      const hg = g.createLinearGradient(600, -100, 1100, 480); hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.6, '#e9f2fa'); hg.addColorStop(1, '#bfd3e6');
      g.fillStyle = hg; g.fill(); g.lineWidth = 12; g.strokeStyle = '#22303e'; g.lineJoin = 'round'; g.stroke();
      // lock separating strands in mass
      g.strokeStyle = rgba('#8aa5bd', 0.6); g.lineWidth = 8;
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(640 + i * 56, -120 + i * 22); g.quadraticCurveTo(820 + i * 40, 80 + i * 26, 1180 + i * 20, 220 + i * 30); g.stroke(); }
      g.restore();
      // THE signature white strand crossing from hair down across the brow over the eye & cheek
      drawLock(690, 330, 560, 640, 250, 1120, 56, '#ffffff', '#22303e', 14);
      drawLock(760, 360, 700, 760, 520, 1300, 40, '#f4f9ff', '#22303e', 12);
      drawLock(620, 300, 430, 560, 30, 860, 34, '#f7fbff', '#22303e', 12);
      drawLock(800, 380, 900, 800, 860, 1500, 30, '#eef5fc', '#22303e', 12);
      // small stray curls on the brow
      drawLock(330, 500, 210, 470, 60, 540, 24, '#ffffff', '#22303e', 10);
      drawLock(90, 700, -20, 640, -140, 720, 26, '#ffffff', '#22303e', 10);
      g.restore();
    }
    addFull('b1_face', 40, faceCanvas);
    // foreground: giant soft snow bokeh close to lens (depth +)
    addFull('b1_fg', 190, SC.fgCanvas(190, g => {
      const r = rng(44);
      for (let i = 0; i < 16; i++) { const x = r() * 1200 - 60, y = r() * 2000, rad = 50 + r() * 130; const gr = g.createRadialGradient(x, y, rad * 0.55, x, y, rad); gr.addColorStop(0, 'rgba(235,246,255,0)'); gr.addColorStop(0.8, 'rgba(235,246,255,0.26)'); gr.addColorStop(1, 'rgba(235,246,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); }
    }));
  },
  update(t, ctx) {
    const u = t / 2.16;
    // camera: slow push toward the eye with slight roll; breathing wobble on the face
    stage.setCamera({ x: lerp(40, -30, smooth(u)), y: lerp(30, -20, smooth(u)), dz: lerp(0, 160, smooth(u)), zoom: lerp(1.02, 1.12, smooth(u)), roll: lerp(-0.03, 0.02, u) });
    const F = stage.layer('b1_face'); if (F) { F.mesh.position.x += Math.sin(t * 1.9) * 0.6; F.mesh.position.y += Math.sin(t * 1.4) * 0.8; }
    const FG = stage.layer('b1_fg'); if (FG) { FG.mesh.position.x = Math.sin(t * 0.7) * 6; FG.mesh.position.y += t * 4; }
    ctx.ov.bokeh = { color: '#dff1ff', n: 26, alpha: 0.5, t };
    ctx.ov.snow = { n: 42, density: 0.6, alpha: 0.5, size: [2, 7], wind: -40, fall: 120, seed: 31 };
    ctx.ov.vignette = 0.5;
  }
});

// =====================================================================
// B2 — PALACE: camera pulls back, Sam turns around.  2.16 - 5.75
// =====================================================================
beat({
  id: 'b2', start: 2.16, end: 5.75,
  build() {
    // wall/sky gradient (bg)
    addFull('b2_bg', -220, SC.fullCanvas(g => {
      const gr = g.createLinearGradient(0, 0, 0, 1920); gr.addColorStop(0, '#0b1830'); gr.addColorStop(1, '#050b18');
      g.fillStyle = gr; g.fillRect(FX0, FY0, FW, FH);
    }));
    // palace backdrop canvas
    addFull('b2_palace', -100, SC.fullCanvas(g => { SC.paintPalace(g, { mood: 'cold' }); }));
    // Sam front & back as big planes (anchored at face center) — main Sam at world z=-10 in design coords
    const samFrontC = makeCanvas(900, 1100), g = samFrontC.getContext('2d'); g.translate(450, 430); drawSamFront(g, { x: 0, y: 0, s: 1.0, mood: 'furious', crown: true, glowA: 0.5 });
    addFull('b2_sam_front', -10, samFrontC, { px: 0, py: -40, alpha: 1 });
    // NOTE: layer px/py are offsets from frame center in design px. Canvas center of samFrontC is (450,550); we want design point (545, 760) => offset (5, -200).
    const Lf = stage.layer('b2_sam_front'); stage.place(Lf, 0, -40, { alpha: 1 });
    const samBackC = makeCanvas(900, 1100), gb = samBackC.getContext('2d'); gb.translate(450, 430); drawSamBack(gb, { x: 0, y: 0, s: 1.0, crown: true });
    addFull('b2_sam_back', -10, samBackC, { px: 0, py: -40, alpha: 0 });
    // foreground: throne-side columns + candelabra + rug edge, close to camera for parallax
    addFull('b2_fg', 220, SC.fgCanvas(220, g => {
      // dark vignette pillars
      const gr = g.createLinearGradient(-160, 0, 260, 0); gr.addColorStop(0, 'rgba(4,8,16,0.92)'); gr.addColorStop(1, 'rgba(4,8,16,0)');
      g.fillStyle = gr; g.fillRect(-160, -200, 420, 2400);
      const gr2 = g.createLinearGradient(1240, 0, 820, 0); gr2.addColorStop(0, 'rgba(4,8,16,0.92)'); gr2.addColorStop(1, 'rgba(4,8,16,0)');
      g.fillStyle = gr2; g.fillRect(820, -200, 420, 2400);
      // bottom rug corner
      g.beginPath(); g.moveTo(-160, 1760); g.lineTo(1240, 1760); g.lineTo(1240, 2200); g.lineTo(-160, 2200); g.closePath();
      const rg = g.createLinearGradient(0, 1760, 0, 2100); rg.addColorStop(0, '#3a1016'); rg.addColorStop(1, '#120508'); g.fillStyle = rg; g.fill();
      g.strokeStyle = '#d8a640'; g.lineWidth = 10; g.beginPath(); g.moveTo(-160, 1762); g.lineTo(1240, 1762); g.stroke();
      for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(40 + i * 46, 1790, 8, 0, 7); g.fillStyle = i % 2 ? '#d8a640' : '#86e3d2'; g.fill(); }
    }));
    // two candelabra glow layers (dynamic)
    this.dyn = mkFullDyn('b2_fire_dyn', 60);
  },
  update(t, ctx) {
    const u = t / (5.75 - 2.16);
    // camera pulls back: from tight on Sam's face (zoom 1.75, y up) to wide hall (zoom 1.0), drifting slightly
    const z = key([[0, 1.85], [0.42, 1.55], [0.8, 1.02], [1, 1.0]], u, easeInOut);
    const cy = key([[0, -240], [0.45, -140], [1, -10]], u, easeInOut);
    const cxp = key([[0, -30], [0.6, 10], [1, 0]], u, easeInOut);
    stage.setCamera({ x: cxp, y: cy, dz: lerp(-80, 0, smooth(u)), zoom: z });
    // Sam turns: back visible 0..0.42, whip to front at 0.42-0.56
    const turn = smooth(clamp((u - 0.40) / 0.16));
    const back = stage.layer('b2_sam_back'), front = stage.layer('b2_sam_front');
    // turning: horizontal squash to sell rotation
    const sx = Math.abs(Math.cos(turn * Math.PI));
    back.mat.opacity = turn < 0.5 ? 1 : 0; front.mat.opacity = turn >= 0.5 ? 1 : 0;
    const signFlip = turn < 0.5 ? 1 : -1;
    back.mesh.scale.x = Math.max(0.06, sx) * (turn < 0.5 ? 1 : 0.06);
    front.mesh.scale.x = Math.max(0.06, sx) * signFlip;
    // slight vertical bob of the turn
    const bob = Math.sin(turn * Math.PI) * -14;
    back.mesh.position.y = -0.5 * (960 - 550) * ((CAM_Z + 10) / CAM_Z) + bob; front.mesh.position.y = back.mesh.position.y;
    // candles flicker
    const d = this.dyn; d.clr();
    const fl = 0.35 + 0.12 * Math.sin(ctx.gt * 9) + 0.06 * Math.sin(ctx.gt * 17);
    glow(d.g, 190, 700, 240, '#ffb347', fl * 0.55); glow(d.g, 890, 700, 240, '#ffb347', fl * 0.55);
    d.commit();
    ctx.ov.vignette = 0.6;
    ctx.ov.snow = { n: 26, density: 0.5, alpha: 0.35, size: [1.5, 4], wind: -30, fall: 90, seed: 77 };
  }
});

// =====================================================================
// B3 — ALBORZ: tiny baby against the giant mountain, snow falls (3.68-4.60 is a breather beat) 5.75 - 11.20
// =====================================================================
function alborzScene(prefix, opt = {}) {
  // sky
  addFull(prefix + '_sky', -260, SC.fullCanvas(g => {
    SC.paintSky(g, { stops: [[0, '#0a1730'], [0.32, '#1f4068'], [0.62, '#6f97bd'], [1, '#cfe0ee']], stars: 90, starSeed: 5, starY: 0.42, starAlpha: 0.7 });
    SC.paintWash(g, { color: '#dbe9f6', n: 26, seed: 8, a: 0.06 });
  }));
  // far mountains + mid mountains + hero mountain (3 separate depth layers)
  addFull(prefix + '_mtn_far', -190, SC.fullCanvas(g => {
    SC.paintAlborz(g, { tone: 'cold', horizon: 1180, layers: 2, seed: 4 });
  }));
  // matte clouds between far and hero mountains
  const cloudList = [
    { x: 170, y: 640, s: 1.5, a: 0.96, c: '#eef4fa', flip: 1, line: '#4a6484' },
    { x: 880, y: 520, s: 1.25, a: 0.92, c: '#e3edf7', flip: -1, line: '#4a6484' },
    { x: 520, y: 900, s: 1.7, a: 0.8, c: '#dbe7f3', flip: 1, line: '#5a7694' },
    { x: 1040, y: 1150, s: 1.1, a: 0.72, c: '#d3e2f0', flip: -1, line: '#5a7694' },
    { x: -40, y: 980, s: 1.1, a: 0.7, c: '#d9e6f2', flip: 1, line: '#5a7694' },
  ];
  addFull(prefix + '_clouds', -140, SC.fullCanvas(g => SC.paintClouds(g, cloudList)));
  addFull(prefix + '_mtn_hero', -80, SC.fullCanvas(g => {
    SC.paintHeroMountain(g, { cx: 560, baseY: 1760, topY: 300, w: 940, fill: '#4f7098', fill2: '#1a2e4c', snowAmt: 0.4, snow: '#f6fafd' });
  }));
  // ground ledge (snowfield)
  addFull(prefix + '_ground', -20, SC.fullCanvas(g => {
    const gr = g.createLinearGradient(0, 1420, 0, 2100); gr.addColorStop(0, '#dfeaf5'); gr.addColorStop(0.25, '#c3d7e8'); gr.addColorStop(1, '#8ea9c4');
    g.beginPath(); g.moveTo(FX0, 1520); g.quadraticCurveTo(260, 1440, 560, 1480); g.quadraticCurveTo(900, 1520, FX0 + FW, 1470); g.lineTo(FX0 + FW, FY0 + FH); g.lineTo(FX0, FY0 + FH); g.closePath();
    g.fillStyle = gr; g.fill(); g.lineWidth = 5; g.strokeStyle = PAL.ink; g.stroke();
    const r = rng(23);
    for (let i = 0; i < 30; i++) { const x = FX0 + r() * FW, y = 1500 + r() * 400; g.beginPath(); g.ellipse(x, y, 60 + r() * 90, 14 + r() * 18, 0, 0, Math.PI); g.strokeStyle = rgba('#5e7fa0', 0.4); g.lineWidth = 3; g.stroke(); }
  }));
}
beat({
  id: 'b3', start: 5.75, end: 11.20,
  build() {
    alborzScene('b3');
    // Foreground snow drift + rock (depth +)
    addFull('b3_fg', 180, SC.fgCanvas(180, g => {
      // snow bank bottom-left
      g.beginPath(); g.moveTo(-160, 2100); g.quadraticCurveTo(-40, 1620, 300, 1700); g.quadraticCurveTo(520, 1760, 640, 2100); g.closePath();
      const gr = g.createLinearGradient(0, 1650, 0, 2000); gr.addColorStop(0, '#f2f7fc'); gr.addColorStop(1, '#a9c0d6'); g.fillStyle = gr; g.fill(); g.lineWidth = 6; g.strokeStyle = PAL.ink; g.stroke();
      // snow-laden branch top-left
      g.strokeStyle = '#20242e'; g.lineWidth = 22; g.lineCap = 'round'; g.beginPath(); g.moveTo(-160, 260); g.quadraticCurveTo(120, 330, 360, 250); g.stroke();
      g.lineWidth = 10; g.beginPath(); g.moveTo(140, 310); g.quadraticCurveTo(200, 380, 230, 450); g.stroke();
      g.fillStyle = '#f4f8fc'; g.strokeStyle = '#22303e'; g.lineWidth = 4;
      for (const [sx, sy, sw] of [[10, 250, 150], [190, 270, 120], [330, 250, 80], [200, 420, 60]]) { g.beginPath(); g.ellipse(sx, sy - 16, sw, 22, 0, 0, 7); g.fill(); g.stroke(); }
    }));
    // baby on ledge: small canvas at design (540,1500) — scale 0.30 (very tiny!)
    const babyC = makeMatte(300, 380, 150, 120, (g) => { drawZalBaby(g, { x: 0, y: 0, s: 0.42, eyes: 'closed', swaddle: true, alpha: 1 }); }, { rx: 140, ry: 170, soft: 0.1 });
    addFull('b3_baby', 30, babyC); stage.place(stage.layer('b3_baby'), 0, 600, { scale: 1 });
    this.babyC = babyC;
    this.dyn = mkFullDyn('b3_snow_dyn', -50);
  },
  // Note: ledge surface at design y≈1500; baby head center at (540, 1450) => offset (0, 490)
  update(t, ctx) {
    const D = 11.20 - 5.75;
    const u = t / D;
    // camera: slow truck right + tiny push; a bit more push when "سپید بود" is said (~60% of beat)
    const cx = key([[0, -120], [0.45, 20], [0.72, 120], [1, 160]], u, easeInOut);
    const cy = key([[0, -40], [1, 30]], u, easeInOut);
    const zm = key([[0, 1.0], [0.55, 1.06], [0.75, 1.22], [1, 1.14]], u, easeInOut);
    stage.setCamera({ x: cx, y: cy, dz: lerp(0, 120, smooth(u)), zoom: zm, roll: lerp(0.008, -0.006, u) });
    // baby placed on the ledge — put at design (540 - cx offset relative)... simplest: place in world so it rides the camera pan (z=30 is near 0)
    const baby = stage.layer('b3_baby');
    baby.mesh.position.x = 0 * 0.5 * ((CAM_Z - 30) / CAM_Z) + 0.5; // near center
    // drifting clouds layer + snow live layer
    const cL = stage.layer('b3_clouds'); if (cL) cL.mesh.position.x += Math.sin(t * 1.2) * 4;
    const d = this.dyn; d.clr();
    SC.drawSnow(d.g, ctx.gt, { n: 230, seed: 5, wind: -150, fall: 220, size: [1.8, 5.6], alpha: 0.95 });
    d.commit();
    // near snow layer (big soft flakes, depth +)
    ctx.ov.snow = { n: 34, density: 0.7, alpha: 0.55, size: [5, 11], wind: -260, fall: 460, seed: 91, blur: true };
    ctx.ov.vignette = 0.5;
  }
});
