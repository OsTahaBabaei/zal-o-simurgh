// Persian miniature-inspired painting library (canvas 2D). All coordinates are in "design" pixels (1080x1920 frame),
// with a margin around it handled by setDesign().
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, easeOut, key, mix, rgba, shade, fbm, vnoise, frac } from './util.js';

export const PAL = {
  ink: '#1a120e', inkSoft: '#3a2a20', gold: '#d8a640', goldLight: '#f8e08e', goldDeep: '#8f5f17',
  lapis: '#27548a', turq: '#2aa7a0', turqLight: '#86e3d2', turqDeep: '#156b70',
  cold: '#e9f0f4', coldBlue: '#9db5c9', slate: '#3c5670', steel: '#243a52',
  fire: '#f05a24', crimson: '#a3201c', ember: '#ffb347', amber: '#f29b2e',
  night: '#1c1f47', violet: '#4b3272', plum: '#2a1838',
  paper: '#efe2c4', paperDark: '#d8c59b', snow: '#f4f7fa',
};

// ---------- Design transform (margin-aware canvas) ----------
export function designCanvas(g, t, W, H, offX = 0, offY = 0, zoom = 1) {
  g.save();
  g.translate(W / 2 + offX, H / 2 + offY);
  g.scale(zoom, zoom);
  g.translate(-540, -960);
  g._design = true;
}

// ---------- Paper texture ----------
export function paperTexture(g, W, H, opt = {}) {
  const { base = PAL.paper, seed = 7, veins = true, warm = 0.5 } = opt;
  g.save();
  g.fillStyle = base; g.fillRect(0, 0, W, H);
  // mottled wash
  const r = rng(seed);
  for (let i = 0; i < 260; i++) {
    const x = r() * W, y = r() * H, rad = 60 + r() * 320;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = mix(base, '#b99b63', 0.25 + warm * 0.3);
    gr.addColorStop(0, rgba(dark, 0.05 + r() * 0.06)); gr.addColorStop(1, rgba(dark, 0));
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // fibers
  g.lineWidth = 1;
  for (let i = 0; i < 900; i++) {
    const x = r() * W, y = r() * H, len = 6 + r() * 26, a = r() * Math.PI;
    g.strokeStyle = rgba(r() < 0.5 ? '#8a6e45' : '#fff6e0', 0.04 + r() * 0.07);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // speckles
  for (let i = 0; i < 420; i++) {
    g.fillStyle = rgba('#6b4e2a', 0.05 + r() * 0.1);
    g.beginPath(); g.arc(r() * W, r() * H, 0.6 + r() * 1.6, 0, 7); g.fill();
  }
  g.restore();
}

// Paper grain overlay canvas (tileable) used by Three.js scene as multiply-ish overlay via blend? We instead bake vignette + grain in the composite pass.
export function grainCanvas(W = 1080, H = 1920, seed = 3, strength = 1) {
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const img = g.createImageData(W, H); const d = img.data; const r = rng(seed);
  for (let i = 0; i < W * H; i++) {
    const n = (r() - 0.5) * 46 * strength + (r() - 0.5) * 20 * strength;
    const v = clamp(128 + n, 0, 255);
    d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------- Ink / gold helpers ----------
export function inkPath(g, pathFn, opt = {}) {
  const { fill = null, stroke = PAL.ink, lw = 3, fillAlpha = 1, closed = true, shadow = 0 } = opt;
  g.save();
  g.beginPath(); pathFn(g);
  if (fill) { g.fillStyle = fill; g.globalAlpha = fillAlpha; g.fill(); g.globalAlpha = 1; }
  if (stroke) {
    g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = stroke; g.lineWidth = lw;
    if (shadow) { g.shadowColor = rgba('#000000', 0.35); g.shadowBlur = shadow; g.shadowOffsetY = shadow * 0.4; }
    g.stroke();
  }
  g.restore();
}
export function goldStroke(g, pathFn, lw = 4, x0 = 0, y0 = 0, x1 = 1080, y1 = 1920) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, '#a36f1f'); gr.addColorStop(0.25, '#f5d77e'); gr.addColorStop(0.5, '#c58f2a'); gr.addColorStop(0.75, '#fbe9a8'); gr.addColorStop(1, '#8f5f17');
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  g.beginPath(); pathFn(g); g.strokeStyle = gr; g.lineWidth = lw; g.stroke();
  g.restore();
}
export function goldFill(g, pathFn, x0 = 0, y0 = 0, x1 = 1080, y1 = 1920) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  gr.addColorStop(0, '#b07a1e'); gr.addColorStop(0.2, '#f7dc82'); gr.addColorStop(0.45, '#c9922c'); gr.addColorStop(0.65, '#fbeaa6'); gr.addColorStop(0.85, '#b9832a'); gr.addColorStop(1, '#8a5a14');
  g.save(); g.beginPath(); pathFn(g); g.fillStyle = gr; g.fill(); g.restore();
}
export function glow(g, x, y, r, color, a = 0.6) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba(color, a)); gr.addColorStop(0.4, rgba(color, a * 0.45)); gr.addColorStop(1, rgba(color, 0));
  g.save(); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
}
export function dotSprite(g, x, y, r, color, a = 1) {
  g.save(); g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
}
// teardrop / cloud lobe
function lobe(g, x, y, rx, ry, rot = 0) { g.moveTo(x + rx * Math.cos(rot), y + ry * Math.sin(rot)); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }

// ---------- Clouds (stylized Persian curls) ----------
export function drawCloud(g, x, y, s = 1, opt = {}) {
  const { color = '#f3ead6', line = PAL.inkSoft, alpha = 1, flip = 1, curls = true, gold = false } = opt;
  g.save(); g.translate(x, y); g.scale(s * flip, s); g.globalAlpha = alpha;
  g.beginPath();
  lobe(g, -120, 10, 80, 44); lobe(g, -40, -22, 92, 62); lobe(g, 62, -8, 86, 54); lobe(g, 140, 14, 68, 38); lobe(g, 10, 20, 150, 34);
  const gr = g.createLinearGradient(0, -80, 0, 56); gr.addColorStop(0, shade(color, 0.25)); gr.addColorStop(1, shade(color, -0.12));
  g.fillStyle = gr; g.fill();
  g.lineWidth = 3; g.strokeStyle = line; g.globalAlpha = alpha * 0.7; g.stroke();
  if (curls) {
    g.globalAlpha = alpha * 0.75; g.lineWidth = 2.4;
    g.strokeStyle = gold ? PAL.goldDeep : line;
    for (const [cx, cy, rr, dir] of [[-58, -18, 26, 1], [48, -14, 22, -1], [-4, 4, 16, 1]]) {
      g.beginPath();
      for (let a = 0; a < 4.2; a += 0.1) { const rad = rr * (1 - a / 6.5); const px = cx + Math.cos(a * dir + 0.6) * rad, py = cy + Math.sin(a * dir + 0.6) * rad * 0.8; a === 0 ? g.moveTo(px, py) : g.lineTo(px, py); }
      g.stroke();
    }
  }
  g.restore();
}

// ---------- Mountains ----------
export function ridgePath(g, baseY, peaks, x0 = -200, x1 = 1280) {
  // peaks: [{x, y, w}] sorted by x; produce jagged ridge with sharp crags
  g.moveTo(x0, baseY);
  const pts = [];
  const sorted = peaks.slice().sort((a, b) => a.x - b.x);
  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i];
    pts.push([p.x - p.w * 0.5, baseY - p.h * 0.18 + (p.j || 0)]);
    pts.push([p.x - p.w * 0.22, p.y + p.h * 0.42]);
    pts.push([p.x - p.w * 0.06, p.y + p.h * 0.1]);
    pts.push([p.x, p.y]);
    pts.push([p.x + p.w * 0.08, p.y + p.h * 0.16]);
    pts.push([p.x + p.w * 0.26, p.y + p.h * 0.5]);
    pts.push([p.x + p.w * 0.5, baseY - p.h * 0.12]);
  }
  return pts;
}
export function drawMountainRange(g, opt) {
  const { baseY = 1500, peaks = [], fill = '#6f7d93', fill2 = '#3c4a60', snowY = null, snowColor = '#f4f7fa', line = PAL.ink, lw = 3, alpha = 1, snowAmt = 0.55, x0 = -220, x1 = 1300, shadeDir = 1, gold = false, seed = 1 } = opt;
  g.save(); g.globalAlpha = alpha;
  const pts = ridgePath(g, baseY, peaks, x0, x1);
  g.beginPath();
  g.moveTo(x0, baseY + 400);
  g.lineTo(pts[0][0], pts[0][1]);
  for (const p of pts) g.lineTo(p[0], p[1]);
  g.lineTo(x1, baseY + 400); g.closePath();
  const gr = g.createLinearGradient(0, Math.min(...pts.map(p => p[1])), 0, baseY + 200);
  gr.addColorStop(0, fill); gr.addColorStop(0.55, mix(fill, fill2, 0.55)); gr.addColorStop(1, fill2);
  g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  // facet shading on right side of each peak
  const sorted = peaks.slice().sort((a, b) => a.x - b.x);
  for (const p of sorted) {
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.w * 0.5, baseY - p.h * 0.1); g.lineTo(p.x + p.w * 0.04, baseY - p.h * 0.05); g.lineTo(p.x + p.w * 0.07, p.y + p.h * 0.2); g.closePath();
    g.fillStyle = rgba(shade(fill2, -0.35), 0.38 * shadeDir > 0 ? 0.38 : 0.2); g.fill();
    // ridge texture strokes (cun)
    g.strokeStyle = rgba(PAL.ink, 0.22); g.lineWidth = 2;
    const r = rng(seed + Math.round(p.x));
    for (let k = 0; k < 5; k++) {
      const yy = p.y + p.h * (0.25 + k * 0.14);
      g.beginPath(); g.moveTo(p.x - p.w * (0.08 + k * 0.03), yy);
      g.quadraticCurveTo(p.x - p.w * 0.22, yy + p.h * 0.08 + r() * 8, p.x - p.w * (0.3 + k * 0.04), yy + p.h * 0.2); g.stroke();
    }
    // snow cap
    const sy = snowY !== null ? snowY : p.y + p.h * snowAmt;
    if (sy < p.y + p.h * 0.9) {
      g.beginPath();
      g.moveTo(p.x - p.w * 0.2, p.y + p.h * 0.36);
      g.lineTo(p.x - p.w * 0.06, p.y + p.h * 0.1); g.lineTo(p.x, p.y); g.lineTo(p.x + p.w * 0.08, p.y + p.h * 0.16); g.lineTo(p.x + p.w * 0.24, p.y + p.h * 0.46);
      const zig = [[0.16, 0.3], [0.12, 0.42], [0.07, 0.26], [0.03, 0.38], [-0.01, 0.22], [-0.05, 0.4], [-0.09, 0.27], [-0.13, 0.44], [-0.17, 0.32]];
      const cutY = p.y + p.h * (snowAmt + 0.12);
      for (const [dx, dy] of zig) { g.lineTo(p.x + p.w * dx, Math.min(cutY, p.y + p.h * (snowAmt - 0.05)) + p.h * 0.1 * dy - p.h * 0.05); }
      g.closePath();
      const sg = g.createLinearGradient(0, p.y, 0, cutY + 20); sg.addColorStop(0, shade(snowColor, 0.1)); sg.addColorStop(1, mix(snowColor, fill, 0.35));
      g.fillStyle = sg; g.fill();
    }
  }
  g.restore();
  // ink contour
  g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke();
  if (gold) { goldStroke(g, gg => { gg.moveTo(pts[0][0], pts[0][1]); for (const p of pts) gg.lineTo(p[0], p[1]); }, 2, x0, 0, x1, 0); }
  g.restore();
}
export function peak(x, y, w, baseY) { return { x, y, w, h: baseY - y, j: 0 }; }

// ---------- Feather (signature motif) ----------
export function drawFeather(g, x, y, len = 200, rot = 0, opt = {}) {
  const { c1 = PAL.gold, c2 = PAL.turq, c3 = '#ff6a2a', glowA = 0.0, alpha = 1, tip = '#fff3c4', ink = PAL.ink, outline = true } = opt;
  g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = alpha;
  // shape: shaft along +x; vane from -0.08L to 0.95L
  const L = len, W = len * 0.16;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(L * 0.12, -W * 0.9, L * 0.55, -W * 1.05, L * 0.96, -W * 0.12);
  g.bezierCurveTo(L * 0.8, W * 0.55, L * 0.4, W * 0.95, L * 0.1, W * 0.35);
  g.closePath();
  const gr = g.createLinearGradient(0, 0, L, 0);
  gr.addColorStop(0, c2); gr.addColorStop(0.32, c1); gr.addColorStop(0.68, c3); gr.addColorStop(1, tip);
  g.fillStyle = gr; g.fill();
  if (outline) { g.lineWidth = Math.max(2, len * 0.012); g.strokeStyle = ink; g.stroke(); }
  // barbs
  g.save(); g.clip();
  g.strokeStyle = rgba(ink, 0.4); g.lineWidth = Math.max(1.2, len * 0.005);
  for (let i = 1; i < 26; i++) {
    const px = L * (0.08 + i * 0.034);
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px + L * 0.06, -W * 1.25); g.stroke();
    g.beginPath(); g.moveTo(px, 0); g.lineTo(px + L * 0.055, W * 1.15); g.stroke();
  }
  g.restore();
  // shaft
  g.beginPath(); g.moveTo(-L * 0.02, 0); g.quadraticCurveTo(L * 0.5, -L * 0.03, L * 0.95, -W * 0.1);
  g.strokeStyle = '#fff1c8'; g.lineWidth = Math.max(2, len * 0.014); g.lineCap = 'round'; g.stroke();
  g.strokeStyle = rgba(ink, 0.55); g.lineWidth = Math.max(1, len * 0.005); g.stroke();
  // gold eye
  g.beginPath(); g.ellipse(L * 0.55, -W * 0.12, L * 0.06, W * 0.2, 0.12, 0, 7);
  g.fillStyle = rgba('#fff7d6', 0.85); g.fill();
  g.strokeStyle = rgba(PAL.goldDeep, 0.9); g.lineWidth = Math.max(1.4, len * 0.008); g.stroke();
  if (glowA > 0) {
    g.globalCompositeOperation = 'lighter';
    const rg = g.createRadialGradient(L * 0.5, 0, 0, L * 0.5, 0, L * 0.95);
    rg.addColorStop(0, rgba('#ffd27a', glowA * 0.5)); rg.addColorStop(1, rgba('#ffd27a', 0));
    g.fillStyle = rg; g.beginPath(); g.arc(L * 0.5, 0, L * 0.95, 0, 7); g.fill();
  }
  g.restore();
}

// ---------- Simurgh ----------
// Pose: 'flight' (wings spread), 'perch' (wings folded/half), 'hover' (wings up), 'land' (wings down)
export function drawSimurgh(g, opt = {}) {
  const { x = 540, y = 800, s = 1, flip = 1, wing = 0.5, pose = 'flight', alpha = 1, body = '#2aa7a0', body2 = '#156b70', goldC = PAL.gold, gold2 = '#f8e08e', ink = PAL.ink, lw = 4, headTurn = 0, glowA = 0.5, tailSpread = 0.5, eye = '#ffd24a', beak = '#e6a33a', crest = true } = opt;
  // local space: body centered at (0,0), flying to the RIGHT (+x). s=1 => body ~ 360px long.
  g.save(); g.translate(x, y); g.scale(s * flip, s); g.globalAlpha = alpha;
  const flapAngle = lerp(-0.55, 0.55, wing); // radians for the "up" direction of wings
  // ---- WINGS: swept-back fans of feather-blades ----
  const drawWing = (tint, far) => {
    g.save();
    g.translate(-22, -26);
    g.rotate(flapAngle * 0.55 + (far ? 0.16 : 0));
    if (far) g.scale(-0.82, 0.86);
    const armAng = -2.02, armLen = 230;
    const wx = Math.cos(armAng) * armLen, wy = Math.sin(armAng) * armLen;
    const blades = 8;
    for (let i = blades - 1; i >= 0; i--) {
      const t = i / (blades - 1);
      const ang = lerp(-2.72, -1.18, t);
      const bx = wx * (0.25 + 0.75 * t), by = wy * (0.25 + 0.75 * t) * 0.9;
      const len = lerp(250, 430, Math.sin(t * Math.PI * 0.62));
      const W = lerp(34, 30, t);
      g.save(); g.translate(bx, by); g.rotate(ang);
      g.beginPath();
      g.moveTo(0, -W * 0.55);
      g.bezierCurveTo(len * 0.35, -W * 1.15, len * 0.82, -W * 0.95, len, -W * 0.12);
      g.bezierCurveTo(len * 0.9, W * 0.55, len * 0.45, W * 0.95, 0, W * 0.55);
      g.closePath();
      const bg = g.createLinearGradient(0, 0, len, 0);
      bg.addColorStop(0, body2); bg.addColorStop(0.22, body); bg.addColorStop(0.55, goldC); bg.addColorStop(0.82, gold2); bg.addColorStop(1, '#fff4c9');
      g.fillStyle = bg; g.fill();
      if (tint) { g.fillStyle = tint; g.fill(); }
      g.lineWidth = lw * 0.85; g.strokeStyle = ink; g.lineJoin = 'round'; g.stroke();
      g.beginPath(); g.moveTo(8, 0); g.quadraticCurveTo(len * 0.5, -W * 0.14, len * 0.97, -W * 0.1);
      g.lineWidth = 3; g.strokeStyle = rgba('#fff1c8', 0.8); g.stroke();
      g.lineWidth = 1.6; g.strokeStyle = rgba(ink, 0.3);
      for (let k = 1; k < 9; k++) { const px = len * (0.12 + k * 0.09); g.beginPath(); g.moveTo(px, -W * 0.5); g.lineTo(px + len * 0.04, W * 0.5); g.stroke(); }
      if (t > 0.45) {
        const ex = len * 0.7, ey = -W * 0.05, er = W * 0.46;
        g.beginPath(); g.ellipse(ex, ey, er * 1.35, er, 0, 0, 7); g.fillStyle = rgba(gold2, 0.95); g.fill(); g.lineWidth = 2; g.strokeStyle = ink; g.stroke();
        g.beginPath(); g.ellipse(ex, ey, er * 0.62, er * 0.5, 0, 0, 7); g.fillStyle = rgba(PAL.crimson, 0.85); g.fill();
      }
      g.restore();
    }
    for (let row = 0; row < 2; row++) {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const ang = lerp(-2.72, -1.25, t) + 0.12;
        const bx = wx * (0.1 + 0.82 * t) * (1 - row * 0.18), by = wy * (0.1 + 0.82 * t) * (1 - row * 0.18) * 0.9;
        const len = lerp(80, 120, t) * (1 - row * 0.3);
        const W = 24;
        g.save(); g.translate(bx, by); g.rotate(ang);
        g.beginPath(); g.moveTo(0, -W * 0.5); g.bezierCurveTo(len * 0.4, -W, len * 0.9, -W * 0.7, len, 0); g.bezierCurveTo(len * 0.9, W * 0.7, len * 0.4, W, 0, W * 0.5); g.closePath();
        const cg = g.createLinearGradient(0, 0, len, 0); cg.addColorStop(0, row ? goldC : body); cg.addColorStop(1, row ? gold2 : shade(body, 0.25));
        g.fillStyle = cg; g.fill(); if (tint) { g.fillStyle = tint; g.fill(); }
        g.lineWidth = lw * 0.7; g.strokeStyle = ink; g.stroke();
        g.restore();
      }
    }
    g.restore();
  };
  drawWing(rgba('#0d3a44', 0.45), true);

  // ---- TAIL (peacock-like, spread behind) ----
  g.save();
  const nT = 7;
  for (let i = 0; i < nT; i++) {
    const u = i / (nT - 1) - 0.5;
    const a = Math.PI - 0.15 + u * lerp(0.5, 1.25, tailSpread) * -1 + 0.0; // pointing back-left
    const ang = Math.PI + u * lerp(0.55, 1.35, tailSpread);
    const len = 330 - Math.abs(u) * 110 + (i % 2) * 26;
    g.save(); g.translate(-70, 10); g.rotate(ang + Math.PI * 0);
    // feather: shaft along +x
    const W = 30 + (1 - Math.abs(u)) * 16;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(len * 0.3, -W, len * 0.8, -W * 0.9, len, 0); g.bezierCurveTo(len * 0.8, W * 0.9, len * 0.3, W, 0, 0); g.closePath();
    const tg = g.createLinearGradient(0, 0, len, 0);
    tg.addColorStop(0, body2); tg.addColorStop(0.35, i % 2 ? body : goldC); tg.addColorStop(0.7, i % 2 ? goldC : shade(body, 0.15)); tg.addColorStop(1, gold2);
    g.fillStyle = tg; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = ink; g.stroke();
    // eye
    g.beginPath(); g.ellipse(len * 0.84, 0, 20, 13, 0, 0, 7); g.fillStyle = gold2; g.fill(); g.lineWidth = 2.5; g.strokeStyle = ink; g.stroke();
    g.beginPath(); g.ellipse(len * 0.84, 0, 10, 7, 0, 0, 7); g.fillStyle = PAL.crimson; g.fill();
    g.beginPath(); g.ellipse(len * 0.86, -1, 4, 3, 0, 0, 7); g.fillStyle = '#20110a'; g.fill();
    g.restore();
  }
  g.restore();

  // ---- BODY ----
  g.beginPath();
  g.moveTo(-130, 6); // rear
  g.bezierCurveTo(-110, -70, 20, -86, 96, -58);
  g.bezierCurveTo(140, -44, 160, -70, 150, -112); // neck rising
  g.bezierCurveTo(146, -150, 120, -168, 90, -160); // head back
  g.bezierCurveTo(70, -156, 52, -140, 46, -118);   // throat/chest
  g.bezierCurveTo(36, -60, 10, 26, -40, 52);
  g.bezierCurveTo(-90, 62, -130, 40, -130, 6);
  g.closePath();
  const bg = g.createLinearGradient(-140, -140, 120, 60);
  bg.addColorStop(0, shade(body, 0.22)); bg.addColorStop(0.45, body); bg.addColorStop(1, body2);
  g.fillStyle = bg; g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
  // body scales (Persian feather pattern)
  g.save(); g.clip();
  g.strokeStyle = rgba(ink, 0.35); g.lineWidth = 2.4;
  for (let ry = -60; ry < 60; ry += 22) for (let rx = -130; rx < 150; rx += 26) {
    const ox = ((ry / 22) | 0) % 2 ? 13 : 0;
    g.beginPath(); g.arc(rx + ox, ry, 12, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  }
  g.fillStyle = rgba(gold2, 0.28); g.beginPath(); g.ellipse(70, -20, 60, 46, -0.5, 0, 7); g.fill();
  g.restore();
  // breast gold collar
  g.beginPath(); g.moveTo(40, -104); g.bezierCurveTo(60, -70, 110, -50, 150, -64); g.bezierCurveTo(140, -40, 70, -40, 30, -80); g.closePath();
  g.fillStyle = rgba(goldC, 0.9); g.fill(); g.lineWidth = 2.5; g.strokeStyle = ink; g.stroke();

  // ---- HEAD ----
  g.save(); g.translate(88, -150); g.rotate(headTurn);
  g.beginPath(); g.ellipse(0, 0, 40, 34, -0.1, 0, 7); g.fillStyle = shade(body, 0.18); g.fill(); g.lineWidth = lw; g.strokeStyle = ink; g.stroke();
  // gold mask around eye
  g.beginPath(); g.ellipse(14, -6, 24, 17, -0.15, 0, 7); g.fillStyle = rgba(gold2, 0.8); g.fill();
  // eye
  g.beginPath(); g.ellipse(20, -6, 11, 9, 0, 0, 7); g.fillStyle = eye; g.fill(); g.lineWidth = 2.5; g.strokeStyle = ink; g.stroke();
  g.beginPath(); g.ellipse(22, -6, 4.5, 6.5, 0, 0, 7); g.fillStyle = '#160d08'; g.fill();
  g.beginPath(); g.arc(20, -9, 2, 0, 7); g.fillStyle = '#fff'; g.fill();
  // angry brow (Persian lion-bird)
  g.beginPath(); g.moveTo(4, -26); g.quadraticCurveTo(22, -30, 38, -16); g.lineWidth = 5; g.strokeStyle = ink; g.lineCap = 'round'; g.stroke();
  // beak: hooked
  g.beginPath(); g.moveTo(34, -8); g.quadraticCurveTo(74, -16, 92, 4); g.quadraticCurveTo(80, 14, 70, 10); g.quadraticCurveTo(76, 26, 60, 34); g.quadraticCurveTo(44, 26, 34, 12); g.closePath();
  g.fillStyle = beak; g.fill(); g.lineWidth = lw * 0.8; g.strokeStyle = ink; g.stroke();
  g.beginPath(); g.moveTo(36, 8); g.quadraticCurveTo(56, 14, 66, 12); g.strokeStyle = ink; g.lineWidth = 2.2; g.stroke();
  // crest: gold flame feathers
  if (crest) {
    for (let i = 0; i < 5; i++) {
      const a = -1.9 - i * 0.28; const L = 92 - i * 9;
      g.save(); g.translate(-6 - i * 4, -22 + i * 5); g.rotate(a + 1.6);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -9, L, -2); g.quadraticCurveTo(L * 0.5, 9, 0, 0); g.closePath();
      g.fillStyle = i % 2 ? gold2 : goldC; g.fill(); g.lineWidth = 2.5; g.strokeStyle = ink; g.stroke();
      g.restore();
    }
  }
  // cheek curls
  g.beginPath(); g.moveTo(-14, 6); g.quadraticCurveTo(-40, 18, -26, 34); g.quadraticCurveTo(-8, 40, -6, 22); g.lineWidth = 3; g.strokeStyle = goldC; g.stroke();
  g.restore();

  // ---- NEAR wing (in front) ----
  drawWing(null, false);

  // ---- LEGS (when perched/hovering) ----
  if (pose === 'perch' || pose === 'land') {
    g.strokeStyle = beak; g.lineWidth = 8; g.lineCap = 'round';
    for (const lx of [10, 46]) {
      g.beginPath(); g.moveTo(lx, 44); g.lineTo(lx + 4, 96); g.stroke();
      g.beginPath(); g.moveTo(lx + 4, 96); g.lineTo(lx - 16, 108); g.moveTo(lx + 4, 96); g.lineTo(lx + 26, 108); g.moveTo(lx + 4, 96); g.lineTo(lx + 6, 112); g.stroke();
      g.lineWidth = 4; g.strokeStyle = ink; g.beginPath(); g.moveTo(lx, 44); g.lineTo(lx + 4, 96); g.stroke();
      g.beginPath(); g.moveTo(lx + 4, 96); g.lineTo(lx - 16, 108); g.moveTo(lx + 4, 96); g.lineTo(lx + 26, 108); g.stroke(); g.strokeStyle = beak; g.lineWidth = 8;
    }
  }
  if (glowA > 0) {
    g.globalCompositeOperation = 'source-atop';
  }
  g.restore();
}

// Shadow version of simurgh: black silhouette with glowing edges (for scene 4 & 9)
export function drawSimurghShadow(g, opt = {}) {
  const { alpha = 1, color = '#0a0f14', rim = PAL.turqLight, rimA = 0.8 } = opt;
  g.save();
  drawSimurgh(g, { ...opt, alpha: 1, body: color, body2: color, goldC: shade(color, 0.15), gold2: shade(color, 0.22), ink: color, eye: rim, beak: shade(color, 0.1), lw: 2 });
  g.restore();
}
