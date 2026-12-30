// Sticker-collage toolkit: white-outlined die-cut stickers with soft shadows, aged-paper backgrounds, tazhib (gold illumination),
// stop-motion helpers and gold calligraphy. Design px coords: frame is 1080x1920.
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, easeOut, easeIn, easeOutBack, key, mix, rgba, shade, hash2, frac } from './util.js';
import { PAL, paperTexture, glow } from './paint.js';
import { CAM_Z, W, H } from './engine.js';
import { FW, FH, FX0, FY0 } from './scenery.js';
import { stage } from './core.js';

export const SM_FPS = 12;
export const smT = t => Math.floor(t * SM_FPS + 1e-6) / SM_FPS;
// deterministic per-stop-motion-frame jitter {dx,dy,rot}
export function smJitter(gt, seed = 1, amp = 1) {
  const f = Math.floor(gt * SM_FPS + 1e-6);
  return {
    dx: (hash2(f, seed, 11) - 0.5) * 2.2 * amp,
    dy: (hash2(f, seed, 23) - 0.5) * 1.8 * amp,
    rot: (hash2(f, seed, 37) - 0.5) * 0.010 * amp,
  };
}

// ---------- sticker factory ----------
// W,H = content box in design px; drawFn draws with local (0,0) at content anchor (ax,ay) (default center).
// Returns { canvas, W, H, P, ax, ay, cx, cy } where (cx,cy) = anchor inside canvas.
export function makeSticker(W, H, drawFn, opt = {}) {
  const { outline = 12, blur = 20, offsetY = 14, shadow = 'rgba(20,12,6,0.42)', outlineColor = '#fffdf6', ax = W / 2, ay = H / 2, soft = 0, softBlur = 0, doubleOutline = 0 } = opt;
  const P = Math.ceil(outline + blur + offsetY + 8);
  const w = W + 2 * P, h = H + 2 * P;
  const A = makeCanvas(w, h), ga = A.getContext('2d');
  if (softBlur > 0) ga.filter = `blur(${softBlur}px)`;
  ga.translate(P + ax, P + ay); drawFn(ga);
  ga.setTransform(1, 0, 0, 1, 0, 0); ga.filter = 'none';
  // hard matte for the white outline: only alpha >= 128 counts, so faint glows inside the content box don't make the die-cut fill the whole canvas
  if (outline > 0) {
    const img = ga.getImageData(0, 0, w, h), d = img.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 128 ? 255 : 0;
    ga.putImageData(img, 0, 0);
  }
  if (soft > 0) { // soft edge via radial alpha rolloff
    const img = ga.getImageData(0, 0, w, h), d = img.data, c0x = P + ax, c0y = P + ay;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!d[i + 3]) continue; const e = Math.max(Math.abs(x - c0x) / (W * 0.62), Math.abs(y - c0y) / (H * 0.62)); if (e > 1 - soft) { const k = clamp((1 - e) / soft); d[i + 3] = Math.round(d[i + 3] * k * k * (3 - 2 * k)); } }
    ga.putImageData(img, 0, 0);
  }
  let B = A;
  if (outline > 0) {
    const T = makeCanvas(w, h), gt = T.getContext('2d'); gt.drawImage(A, 0, 0); gt.globalCompositeOperation = 'source-in'; gt.fillStyle = outlineColor; gt.fillRect(0, 0, w, h);
    B = makeCanvas(w, h); const gb = B.getContext('2d'); gb.drawImage(T, 0, 0);
    const N = Math.max(28, Math.round(outline * 2.4));
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; gb.drawImage(T, Math.cos(a) * outline, Math.sin(a) * outline); }
    for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * Math.PI * 2; gb.drawImage(T, Math.cos(a) * outline * 0.55, Math.sin(a) * outline * 0.55); }
    if (doubleOutline > 0) { // second thinner ring slightly darker (paper-layer edge)
      const T2 = makeCanvas(w, h), g2 = T2.getContext('2d'); g2.drawImage(B, 0, 0); g2.globalCompositeOperation = 'source-in'; g2.fillStyle = '#e6d8b8'; g2.fillRect(0, 0, w, h);
      const B2 = makeCanvas(w, h), gb2 = B2.getContext('2d'); gb2.drawImage(T2, 0, 0);
      for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; gb2.drawImage(T2, Math.cos(a) * doubleOutline, Math.sin(a) * doubleOutline); }
      gb2.drawImage(B, 0, 0); B = B2;
    }
  }
  const S = makeCanvas(w, h), gs = S.getContext('2d');
  if (blur > 0 && offsetY >= 0) { gs.save(); gs.shadowColor = shadow; gs.shadowBlur = blur; gs.shadowOffsetY = offsetY; gs.drawImage(B, 0, 0); gs.restore(); }
  gs.drawImage(A, 0, 0);
  return { canvas: S, w, h, P, W, H, ax, ay, cx: P + ax, cy: P + ay };
}

// add a sticker plane to the stage. Returns layer L (L.st = sticker).
export function addSticker(id, st, z, opt = {}) {
  const L = stage.addLayer(id, { canvas: st.canvas, z, px: 0, py: 0, ...opt });
  L.st = st; L.vis = false;
  return L;
}

// place a sticker: (x,y) = design position of its ANCHOR; scale/rot about anchor approximated about plane center.
export function placeSticker(L, x, y, opt = {}) {
  const { scale = 1, sx = null, sy = null, rot = 0, alpha = 1, jx = 0, jy = 0 } = opt;
  const st = L.st, s = (CAM_Z - L.z) / CAM_Z;
  const dx = x + (st.W / 2 - st.ax) * scale + jx, dy = y + (st.H / 2 - st.ay) * scale + jy;
  L.mesh.position.x = (dx - 540) * 0.5 * s;
  L.mesh.position.y = -(dy - 960) * 0.5 * s;
  L.mesh.rotation.z = rot;
  L.mesh.scale.set(sx ?? scale, sy ?? scale, 1);
  L.mat.opacity = clamp(alpha);
  L.vis = alpha > 0.004;
  L.mesh.visible = L.vis;
}

// ---------- motion helpers ----------
// pop-in: returns null before t0; otherwise {sx, sy, rot, alpha}
export function popState(t, t0, opt = {}) {
  const { dur = 0.36, seed = 1, rotAmp = 0.16, bounce = 0.07 } = opt;
  const dt = t - t0; if (dt < 0) return null;
  const u = dt / dur;
  if (u < 1) {
    const e = easeOutBack(clamp(u));
    return { sx: 0.2 + 0.8 * e, sy: 0.2 + 0.8 * e, rot: (1 - e) * rotAmp * (hash2(seed, 7, 3) - 0.5) * 2, alpha: clamp(u * 5) };
  }
  const b = (dt - dur) / 0.34; let s = 0;
  if (b < 1) s = Math.sin(b * Math.PI) * bounce; else s = Math.sin((b - 1) * Math.PI * 2) * 0.02 * Math.exp(-(b - 1) * 4);
  return { sx: 1 + s, sy: 1 - s, rot: 0, alpha: 1 };
}
// peel-off: returns null before t0; otherwise {lift(0..1), alpha, rot, scale}
export function peelState(t, t0, opt = {}) {
  const { dur = 0.32, dir = 1 } = opt;
  const dt = t - t0; if (dt <= 0) return null;
  const u = clamp(dt / dur), e = smooth(u);
  return { lift: e, alpha: 1 - e, rot: dir * e * 0.26, scale: 1 + e * 0.18, dy: -e * 26 };
}

// ---------- aged paper background ----------
export function paperBg(g, opt = {}) {
  const { base = '#efe2c4', seed = 7, wash = null, watermark = null, stars = 0, starSeed = 3, starColor = '#fff3cf' } = opt;
  paperTexture(g, FW, FH, { base, seed, veins: true });
  if (wash) {
    const gr = g.createLinearGradient(0, FY0, 0, FY0 + FH);
    for (const [p, c, a] of wash) gr.addColorStop(p, rgba(c, a));
    g.save(); g.fillStyle = gr; g.fillRect(FX0, FY0, FW, FH); g.restore();
  }
  if (watermark) { // faint large sunburst watermark behind everything
    const [wx, wy, wr, wa, wc] = watermark;
    drawShamseh(g, wx, wy, wr, { alpha: wa, tone: wc || 'gold', petals: 24 });
  }
  if (stars > 0) {
    const r = rng(starSeed);
    for (let i = 0; i < stars; i++) {
      const x = FX0 + r() * FW, y = FY0 + r() * (FH * 0.62), s = 1 + r() * 2.6;
      g.fillStyle = rgba(starColor, 0.35 + r() * 0.55); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
      if (r() < 0.18) { g.strokeStyle = rgba(starColor, 0.55); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - s * 3.4, y); g.lineTo(x + s * 3.4, y); g.moveTo(x, y - s * 3.4); g.lineTo(x, y + s * 3.4); g.stroke(); }
    }
  }
  // paper fibers/vignette at edges (aged, slightly darker rim on the paper sheet)
  const eg = g.createRadialGradient(540, 900, 620, 540, 900, 1350);
  eg.addColorStop(0, 'rgba(60,38,14,0)'); eg.addColorStop(1, 'rgba(60,38,14,0.30)');
  g.fillStyle = eg; g.fillRect(FX0, FY0, FW, FH);
}

// ---------- tazhib (gold illumination) ----------
const TONE = {
  gold: ['#f9e29a', '#d9a640', '#a8741f', '#6b4713', '#8f5f17', '#fbf0c4'],
  cold: ['#f3e7b8', '#c9b46a', '#8f8a55', '#4a5438', '#6e6a3a', '#fff6d6'],
  turq: ['#f9e29a', '#d9a640', '#2aa7a0', '#156b70', '#8f5f17', '#fbf0c4'],
  fire: ['#ffe27a', '#f0a233', '#c8531c', '#5a1808', '#8f3a12', '#fff0b8'],
};
export function drawShamseh(g, x, y, r, opt = {}) {
  const { petals = 16, tone = 'gold', alpha = 1, lw = 2.6, leafAlpha = 1, rot = 0 } = opt;
  const [c0, c1, c2, c3, c4, c5] = TONE[tone] || TONE.gold;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= alpha;
  // outer petals
  for (let i = 0; i < petals; i++) {
    const a = i / petals * Math.PI * 2, da = Math.PI / petals * 0.86;
    g.beginPath();
    g.moveTo(Math.cos(a - da) * r * 0.48, Math.sin(a - da) * r * 0.48);
    g.quadraticCurveTo(Math.cos(a - da * 0.8) * r * 0.86, Math.sin(a - da * 0.8) * r * 0.86, Math.cos(a) * r, Math.sin(a) * r);
    g.quadraticCurveTo(Math.cos(a + da * 0.8) * r * 0.86, Math.sin(a + da * 0.8) * r * 0.86, Math.cos(a + da) * r * 0.48, Math.sin(a + da) * r * 0.48);
    g.closePath();
    g.fillStyle = i % 2 ? c1 : c0; g.fill(); g.lineWidth = lw; g.strokeStyle = c3; g.globalAlpha *= 0.92; g.stroke(); g.globalAlpha /= 0.92;
    if (i % 2 === 0) { g.beginPath(); g.arc(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.035, 0, 7); g.fillStyle = c4; g.fill(); }
  }
  // inner petal ring (half-turn offset)
  const n2 = Math.round(petals * 0.75);
  for (let i = 0; i < n2; i++) {
    const a = (i + 0.5) / n2 * Math.PI * 2, da = Math.PI / n2 * 0.72;
    g.beginPath(); g.moveTo(Math.cos(a - da) * r * 0.30, Math.sin(a - da) * r * 0.30); g.quadraticCurveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, Math.cos(a + da) * r * 0.30, Math.sin(a + da) * r * 0.30); g.closePath();
    g.fillStyle = c2; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = c3; g.stroke();
  }
  // rings
  g.beginPath(); g.arc(0, 0, r * 0.46, 0, 7); g.lineWidth = lw * 1.2; g.strokeStyle = c3; g.stroke();
  g.beginPath(); g.arc(0, 0, r * 0.40, 0, 7); g.lineWidth = lw * 0.7; g.strokeStyle = c5; g.stroke();
  for (let i = 0; i < petals; i++) { const a = i / petals * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * r * 0.43, Math.sin(a) * r * 0.43, r * 0.026, 0, 7); g.fillStyle = c5; g.fill(); }
  // center rosette
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    g.beginPath(); g.ellipse(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16, r * 0.13, r * 0.065, a, 0, 7); g.fillStyle = i % 2 ? c0 : c1; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = c3; g.stroke();
  }
  g.beginPath(); g.arc(0, 0, r * 0.075, 0, 7); g.fillStyle = c4; g.fill(); g.lineWidth = lw; g.strokeStyle = c3; g.stroke();
  g.beginPath(); g.arc(0, 0, r * 0.03, 0, 7); g.fillStyle = c5; g.fill();
  g.restore();
}

// eslimi (arabesque) vine along a horizontal band
function vineH(g, x0, x1, y, amp, opt = {}) {
  const { col = '#8f5f17', col2 = '#f0c860', step = 46, lw = 2.2 } = opt;
  g.save(); g.lineCap = 'round';
  g.strokeStyle = col; g.lineWidth = lw;
  g.beginPath(); g.moveTo(x0, y);
  for (let x = x0; x < x1; x += step) { const xm = x + step / 2; g.quadraticCurveTo(x + step * 0.25, y - amp, xm, y); g.quadraticCurveTo(x + step * 0.75, y + amp, x + step, y); }
  g.stroke();
  for (let x = x0; x < x1; x += step) {
    const xm = x + step * 0.25, up = ((x - x0) / step) % 2 === 0;
    g.beginPath(); g.moveTo(xm, y - amp * 0.2 * (up ? 1 : -1));
    g.bezierCurveTo(xm + 6, y - amp * 1.6 * (up ? 1 : -1), xm + step * 0.55, y - amp * 1.9 * (up ? 1 : -1), xm + step * 0.5, y - amp * 0.9 * (up ? 1 : -1));
    g.strokeStyle = col; g.lineWidth = lw * 0.9; g.stroke();
    // leaf dot
    g.beginPath(); g.arc(xm + step * 0.5, y - amp * 0.9 * (up ? 1 : -1), lw * 1.6, 0, 7); g.fillStyle = col2; g.fill();
    g.beginPath(); g.arc(xm + step * 0.28, y - amp * 0.9 * (up ? 1 : -1), lw * 1.05, 0, 7); g.fillStyle = col; g.fill();
  }
  g.restore();
}
function vineV(g, y0, y1, x, amp, opt = {}) {
  g.save(); g.translate(x, 0); g.rotate(Math.PI / 2); g.translate(0, -x * 2 * 0 + 0);
  vineH(g, y0, y1, 0, amp, opt);
  g.restore();
}
// full-frame tazhib border/ornaments layer (transparent background)
export function drawTazhibFrame(g, opt = {}) {
  const { tone = 'gold', compact = false } = opt;
  const [c0, c1, c2, c3, c4, c5] = TONE[tone] || TONE.gold;
  g.save();
  // soft cream cartouche backing under gold rules so ornaments read on any wash
  const back = (x, y, w, h, r) => { g.save(); g.beginPath(); roundRectPath(g, x, y, w, h, r); g.fillStyle = 'rgba(246,236,208,0.86)'; g.fill(); g.lineWidth = 5; g.strokeStyle = c3; g.stroke(); g.restore(); };
  // frame border: 4 strips
  back(22, 22, 1036, 1876, 46);
  // inner cut-out look: repaint interior as transparent? No, backing is a frame only: draw inner hole with destination-out
  g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); roundRectPath(g, 78, 78, 924, 1764, 30); g.fill(); g.restore();
  // gold rules
  const goldStrokeRect = (x, y, w, h, r, lw, col) => { g.save(); g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); roundRectPath(g, x, y, w, h, r); g.stroke(); g.restore(); };
  goldStrokeRect(30, 30, 1020, 1860, 42, 9, c4);
  goldStrokeRect(36, 36, 1008, 1848, 38, 2.4, c5);
  goldStrokeRect(74, 74, 932, 1772, 30, 4, c4);
  // eslimi vines inside the frame strips (top & bottom bands)
  g.save(); g.beginPath(); g.rect(130, 40, 820, 40); g.clip(); vineH(g, 120, 960, 62, 13, { col: c4, col2: c1, step: 52, lw: 2.4 }); g.restore();
  g.save(); g.beginPath(); g.rect(130, 1840, 820, 40); g.clip(); vineH(g, 120, 960, 1858, 13, { col: c4, col2: c1, step: 52, lw: 2.4 }); g.restore();
  // side vines
  g.save(); g.beginPath(); g.rect(40, 200, 40, 1520); g.clip(); g.translate(60, 0); g.rotate(Math.PI / 2); g.translate(0, -120); vineH(g, 120, 960, 1858 - 1800 - 3, 999, {}); g.restore();
  // (simpler side vines: vertical repeating motif)
  for (const sx of [56, 1024]) {
    g.save(); g.strokeStyle = c4; g.lineWidth = 2.2;
    for (let y = 230; y < 1700; y += 74) {
      g.beginPath(); g.moveTo(sx, y); g.bezierCurveTo(sx + (sx < 540 ? 14 : -14), y + 18, sx + (sx < 540 ? 14 : -14), y + 38, sx, y + 56); g.stroke();
      g.beginPath(); g.arc(sx + (sx < 540 ? 12 : -12), y + 28, 4.2, 0, 7); g.fillStyle = c1; g.fill();
    }
    g.restore();
  }
  // corner shamseh medallions
  const corners = [[128, 128], [952, 128], [128, 1792], [952, 1792]];
  corners.forEach(([cx, cy], i) => {
    g.save();
    g.beginPath(); g.arc(cx, cy, 84, 0, 7); g.fillStyle = 'rgba(246,236,208,0.95)'; g.fill();
    drawShamseh(g, cx, cy, 80, { tone, petals: 14, lw: 2.4 });
    g.restore();
  });
  // top-center cartouche (toranj)
  g.save();
  const tx = 540, ty = 128;
  g.beginPath(); g.moveTo(tx - 190, ty); g.bezierCurveTo(tx - 150, ty - 62, tx - 70, ty - 58, tx, ty - 58); g.bezierCurveTo(tx + 70, ty - 58, tx + 150, ty - 62, tx + 190, ty); g.bezierCurveTo(tx + 150, ty + 62, tx + 70, ty + 58, tx, ty + 58); g.bezierCurveTo(tx - 70, ty + 58, tx - 150, ty + 62, tx - 190, ty); g.closePath();
  const cg = g.createLinearGradient(0, ty - 58, 0, ty + 58); cg.addColorStop(0, c0); cg.addColorStop(0.5, c1); cg.addColorStop(1, c2);
  g.fillStyle = cg; g.fill(); g.lineWidth = 4; g.strokeStyle = c3; g.stroke();
  // inner motif: small central rosette + mirrored vines
  drawShamseh(g, tx, ty, 40, { tone, petals: 10, lw: 2 });
  for (const sd of [-1, 1]) {
    g.beginPath(); g.moveTo(tx + sd * 46, ty); g.bezierCurveTo(tx + sd * 70, ty - 26, tx + sd * 96, ty + 24, tx + sd * 128, ty); g.bezierCurveTo(tx + sd * 116, ty - 16, tx + sd * 100, ty - 14, tx + sd * 92, ty - 2); g.lineWidth = 2.6; g.strokeStyle = c4; g.stroke();
    g.beginPath(); g.arc(tx + sd * 140, ty, 5, 0, 7); g.fillStyle = c4; g.fill();
  }
  g.restore();
  // bottom-center small rosette cartouche
  g.save();
  g.beginPath(); roundRectPath(g, 540 - 96, 1846 - 34, 192, 68, 30); g.fillStyle = 'rgba(246,236,208,0.95)'; g.fill(); g.lineWidth = 3.4; g.strokeStyle = c3; g.stroke();
  drawShamseh(g, 540, 1846, 26, { tone, petals: 8, lw: 1.8 });
  g.restore();
  g.restore();
}
function roundRectPath(g, x, y, w, h, r) { g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }

// tazhib full-frame layer canvas (FX0..FW extents)
export function tazhibLayer(opt = {}) { return fullCanvasOf(g => drawTazhibFrame(g, opt)); }
export function fullCanvasOf(draw) {
  const c = makeCanvas(FW, FH), g = c.getContext('2d'); g.translate(-FX0, -FY0); draw(g); return c;
}

// ---------- gold calligraphy (engraved) ----------
export function drawGoldText(g, text, cx, cy, fontPx, opt = {}) {
  const { ink = '#2a1206', glowCol = '#ffb347', glowA = 0.5 } = opt;
  g.save(); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${fontPx}px Vazirmatn`;
  g.lineJoin = 'round';
  // soft warm glow behind
  if (glowA > 0) { g.shadowColor = rgba(glowCol, glowA); g.shadowBlur = fontPx * 0.35; g.fillStyle = rgba('#ffd27a', 0.35); g.fillText(text, cx, cy + fontPx * 0.04); g.shadowBlur = 0; g.shadowColor = 'transparent'; }
  // drop shadow
  g.save(); g.shadowColor = 'rgba(8,3,1,0.65)'; g.shadowBlur = fontPx * 0.07; g.shadowOffsetY = fontPx * 0.045; g.fillStyle = '#2a1006'; g.strokeStyle = '#2a1006'; g.lineWidth = fontPx * 0.085; g.strokeText(text, cx, cy); g.fillText(text, cx, cy); g.restore();
  // ink edge
  g.lineWidth = fontPx * 0.06; g.strokeStyle = ink; g.strokeText(text, cx, cy);
  // gold bevel gradient fill
  const top = cy - fontPx * 0.56, bot = cy + fontPx * 0.56;
  const gr = g.createLinearGradient(0, top, 0, bot);
  gr.addColorStop(0, '#fff4bc'); gr.addColorStop(0.22, '#f6cf5a'); gr.addColorStop(0.45, '#d99425'); gr.addColorStop(0.58, '#a8621a'); gr.addColorStop(0.74, '#f2bf45'); gr.addColorStop(0.9, '#ffe9a2'); gr.addColorStop(1, '#c9831f');
  g.fillStyle = gr; g.fillText(text, cx, cy);
  // bright top rim highlight (thin)
  const hl = g.createLinearGradient(0, top, 0, top + fontPx * 0.32);
  hl.addColorStop(0, 'rgba(255,253,235,0.85)'); hl.addColorStop(1, 'rgba(255,253,235,0)');
  g.fillStyle = hl; g.globalCompositeOperation = 'source-atop'; // restrict to existing pixels in this canvas
  g.restore();
  // NOTE: source-atop would affect the whole layer; highlight is instead drawn with a clipped re-fill in the sticker drawFn wrapper.
  return { top, bot };
}

// ---------- useful small helpers ----------
export function key2(keys, t, ease = smooth) { // keys: [[time, {x,y,s,...}], ...] interpolates numerically
  if (t <= keys[0][0]) return keys[0][1];
  const n = keys.length; if (t >= keys[n - 1][0]) return keys[n - 1][1];
  for (let i = 0; i < n - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t >= t0 && t <= t1) { const u = ease((t - t0) / Math.max(1e-6, t1 - t0)); const o = {}; for (const k in v0) o[k] = lerp(v0[k], v1[k] ?? v0[k], u); return o; }
  }
  return keys[n - 1][1];
}
