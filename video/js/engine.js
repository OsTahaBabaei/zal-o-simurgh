// Three.js multi-plane 2.5D stage + compositor with paper grain, vignette, ink bleed & subtitle layer.
import * as THREE from '../lib/three.module.js';
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, key, rgba, shade } from './util.js';
import { grainCanvas } from './paint.js';

export const W = 1080, H = 1920;
export const CAM_FOV = 30;
export const CAM_Z = 480 / Math.tan((CAM_FOV * Math.PI / 180) / 2); // 1791.4 -> 1080x1920 canvas at z=0 maps 1:1 to screen
export const VIS_H = 960, VIS_W = 540;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, H, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#07080c');
    this.camera = new THREE.PerspectiveCamera(CAM_FOV, W / H, 10, 30000);
    this.camera.position.set(0, 0, CAM_Z);
    this.layers = [];
    this.g2 = document.getElementById('g2d').getContext('2d');
    this.grain = grainCanvas(W, H, 11, 1);
    this._grainPat = this.g2.createPattern(this.grain, 'repeat');
    this.g2.imageSmoothingEnabled = true; this.g2.imageSmoothingQuality = "high";
  }

  clearLayers() {
    for (const L of this.layers) {
      this.scene.remove(L.mesh);
      if (L.tex) L.tex.dispose(); if (L.mat) L.mat.dispose(); if (L.geo) L.geo.dispose();
    }
    this.layers = [];
  }

  // Add a canvas plane at world depth z (negative = far, positive = near camera).
  // The canvas is drawn in 'design pixels' (1080x1920 frame); its center lands at design position (px,py) on the z=0 plane.
  addLayer(id, opt) {
    const { canvas, z = 0, px = 0, py = 0, alpha = 1, additive = false, renderOrder = 0, rot = 0, scale = 1 } = opt;
    const s = (CAM_Z - z) / CAM_Z;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, opacity: alpha, color: new THREE.Color(1, 1, 1) });
    if (additive) mat.blending = THREE.AdditiveBlending;
    const geo = new THREE.PlaneGeometry(canvas.width * 0.5 * s * scale, canvas.height * 0.5 * s * scale);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px * 0.5 * s, -py * 0.5 * s, z);
    mesh.renderOrder = renderOrder;
    mesh.rotation.z = rot;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const L = { id, mesh, mat, tex, geo, canvas, z, px, py, rot, scale, baseAlpha: alpha, baseRenderOrder: renderOrder };
    this.layers.push(L);
    return L;
  }

  layer(id) { return this.layers.find(l => l.id === id); }

  // Position layer on design plane at (px,py) keeping its depth; rot/scale/alpha optional
  place(L, px, py, opt = {}) {
    const { alpha, rot, scale } = opt;
    const s = (CAM_Z - L.z) / CAM_Z;
    L.mesh.position.x = px * 0.5 * s; L.mesh.position.y = -py * 0.5 * s;
    if (rot !== undefined) L.mesh.rotation.z = rot;
    if (alpha !== undefined) L.mat.opacity = alpha;
    if (scale !== undefined) { L.mesh.scale.set(scale, scale, 1); }
  }

  // Camera in design px on the z=0 plane: x,y = pan; dz = dolly toward scene (px); zoom = lens zoom; roll in radians
  setCamera(cam = {}) {
    const { x = 0, y = 0, dz = 0, zoom = 1, roll = 0 } = cam; // x,y = pan offset from frame center in design px
    this.camera.position.set(x * 0.5, -y * 0.5, CAM_Z + dz);
    this.camera.rotation.set(0, 0, -roll);
    this.camera.fov = CAM_FOV / zoom;
    this.camera.updateProjectionMatrix();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

// ---------- 2D overlay helpers ----------
export function resetOverlay(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
}

export function drawVignette(ctx, strength = 0.55, color = '#05070c', inner = 0.42) {
  const g = ctx.createRadialGradient(W / 2, H * 0.46, H * inner * 0.5, W / 2, H * 0.46, H * 0.72);
  g.addColorStop(0, rgba(color, 0)); g.addColorStop(0.55, rgba(color, strength * 0.45)); g.addColorStop(1, rgba(color, strength));
  ctx.save(); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}

export function drawFade(ctx, alpha, color = '#000000') {
  if (alpha <= 0.001) return;
  ctx.save(); ctx.globalAlpha = clamp(alpha); ctx.fillStyle = color; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// Paper texture overlay: source-over with subtle alpha or multiply
export function drawPaperOverlay(ctx, pattern, mode = 'multiply', alpha = 0.22) {
  ctx.save(); ctx.globalCompositeOperation = mode; ctx.globalAlpha = alpha; ctx.fillStyle = pattern; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// Ink dissolve (scene 7): grows darkening blotches from given seeds
export function drawInkDissolve(ctx, t, seeds, color = '#1a1233', maxReach = 1.0) {
  // t in [0,1]; blotches expand with noisy edges
  if (t <= 0) return;
  ctx.save();
  for (const s of seeds) {
    const r = s.r * smooth(clamp(t * 1.25 - s.delay)) * maxReach;
    if (r <= 1) continue;
    const n = 26;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2;
      const wob = 1 + 0.16 * Math.sin(a * 3 + s.seed * 5 + t * 4) + 0.09 * Math.sin(a * 7 + s.seed * 11);
      const px = s.x + Math.cos(a) * r * wob, py = s.y + Math.sin(a) * r * wob * (s.ey || 1);
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    const gr = ctx.createRadialGradient(s.x, s.y, r * 0.55, s.x, s.y, r * 1.05);
    gr.addColorStop(0, rgba(s.color || color, s.a ?? 0.55)); gr.addColorStop(0.85, rgba(s.color || color, (s.a ?? 0.55) * 0.7)); gr.addColorStop(1, rgba(s.color || color, 0));
    ctx.fillStyle = gr; ctx.filter = `blur(${Math.round(8 + r * 0.02)}px)`;
    ctx.fill();
    ctx.filter = 'none';
  }
  ctx.restore();
}

// Gold dust particles drawn in 2D (deterministic by time)
export function drawMotes(ctx, t, opt = {}) {
  const { n = 60, color = '#ffd97a', area = [0, 0, W, H], seed = 1, speed = 1, size = [1.5, 4.5], alpha = 0.8, drift = 30, twinkle = 0.6 } = opt;
  const r = rng(seed);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const bx = area[0] + r() * area[2], by = area[1] + r() * area[3];
    const vx = (r() - 0.5) * drift, vy = -drift * (0.4 + r() * 0.9);
    const ph = r() * 10, sz = lerp(size[0], size[1], r());
    const x = area[0] + (((bx + vx * t * speed) - area[0]) % area[2] + area[2]) % area[2];
    const y = area[1] + (((by + vy * t * speed) - area[1]) % area[3] + area[3]) % area[3];
    const a = alpha * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.3 + ph))) * twinkle + alpha * (1 - twinkle);
    const gr = ctx.createRadialGradient(x, y, 0, x, y, sz * 3.2);
    gr.addColorStop(0, rgba(color, a)); gr.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, sz * 3.2, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// ---------- Subtitles (Vazirmatn Black, RTL, word-level gold highlight) ----------
export const SUB = { top: 220, bottom: 450, right: 150, left: 100, fontPx: 60, lineH: 84, maxW: W - 150 - 100 };

export function drawSubtitles(ctx, TIMINGS, t, opt = {}) {
  const { fontPx = SUB.fontPx, color = '#fff8e6', gold = '#ffcf4a', outline = '#140d08', activeMode = 'gold' } = opt;
  const pills = TIMINGS.pills;
  // active pill: s <= t < e (with tiny guard)
  let p = null;
  for (let i = 0; i < pills.length; i++) { if (t >= pills[i].s - 0.02 && t < pills[i].e + 0.12) { p = pills[i]; break; } }
  if (!p) return null;
  const tIn = t - p.s, tLeft = p.e - t;
  // pill fade in/out
  const aIn = clamp(tIn / 0.14), aOut = clamp((tLeft + 0.12) / 0.14);
  const alpha = Math.min(aIn, aOut);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.direction = 'rtl';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${fontPx}px Vazirmatn`;
  // layout: RTL flow — word[0] is rightmost. measure with shaping via ctx.measureText on joined substrings
  const sep = ' ';
  const ws = p.words;
  // compute tokens widths for prefix text ("w0 w1 ... wi") and find each word's center
  const prefixW = ws.map((w, i) => ctx.measureText(ws.slice(0, i + 1).map(x => x.w).join(sep)).width);
  const total = prefixW[ws.length - 1];
  // Fit into lines (max 2 lines) if total > maxW
  let lines;
  if (total <= SUB.maxW) lines = [{ from: 0, to: ws.length - 1 }];
  else {
    // split near half
    let best = 1, bestD = 1e9;
    for (let k = 1; k < ws.length; k++) { const d = Math.abs(prefixW[k - 1] - total / 2); if (d < bestD) { bestD = d; best = k; } }
    lines = [{ from: 0, to: best - 1 }, { from: best, to: ws.length - 1 }];
  }
  const lineH = fontPx * 1.36;
  const totalH = lines.length * lineH;
  // bottom safe: baseY is bottom-most line baseline area; keep 450px from bottom => bottom of text at H-450
  const bottomY = H - SUB.bottom;
  const centerBlockY = bottomY - totalH / 2;
  const cx = W / 2;
  ctx.globalAlpha = alpha;
  // soft dark ribbon behind text for contrast
  const blockW = Math.min(SUB.maxW + 80, Math.max(...lines.map(L => {
    const txt = ws.slice(L.from, L.to + 1).map(x => x.w).join(sep); return ctx.measureText(txt).width + 90;
  })));
  const ry = centerBlockY - totalH / 2 - 22, rh = totalH + 44;
  const rg = ctx.createLinearGradient(0, ry, 0, ry + rh);
  rg.addColorStop(0, 'rgba(8,6,10,0)'); rg.addColorStop(0.18, 'rgba(8,6,10,0.62)'); rg.addColorStop(0.82, 'rgba(8,6,10,0.62)'); rg.addColorStop(1, 'rgba(8,6,10,0)');
  ctx.fillStyle = rg;
  roundRect(ctx, cx - blockW / 2, ry, blockW, rh, 34); ctx.fill();
  // word positions: line-local prefix widths
  const renderLine = (L, lineY) => {
    const lws = ws.slice(L.from, L.to + 1);
    const ltext = lws.map(x => x.w).join(sep);
    const lw = ctx.measureText(ltext).width;
    // RTL: text right edge at cx + lw/2
    const rightX = cx + lw / 2;
    // prefix widths inside line
    const pw = lws.map((w, i) => ctx.measureText(lws.slice(0, i + 1).map(x => x.w).join(sep)).width);
    lws.forEach((w, i) => {
      const wStartFromRight = i === 0 ? 0 : pw[i - 1] + ctx.measureText(sep).width * 0.0; // approximate space gap
      const wEndFromRight = pw[i];
      // center in x: rightX - (wStartFromRight + wEndFromRight)/2
      const wcx = rightX - (wStartFromRight + wEndFromRight) / 2 + (i === 0 ? 0 : 0);
      const gi = p.words.indexOf(w);
      const active = t >= w.s - 0.03;
      const speaking = active && t < w.e + 0.05;
      const pop = speaking ? 1 + 0.09 * Math.exp(-Math.max(0, t - w.s) * 9) : 1;
      ctx.save();
      ctx.translate(wcx, lineY);
      ctx.scale(pop, pop);
      // stroke (ink) then fill
      ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = rgba(outline, 0.92);
      ctx.strokeText(w.w, 0, 0);
      ctx.lineWidth = 4; ctx.strokeStyle = rgba(outline, 0.6); ctx.strokeText(w.w, 0, 0);
      if (active) {
        const gr = ctx.createLinearGradient(0, -fontPx * 0.55, 0, fontPx * 0.55);
        gr.addColorStop(0, '#fff2b8'); gr.addColorStop(0.45, gold); gr.addColorStop(1, '#e39a24');
        ctx.fillStyle = gr;
        if (speaking) { ctx.shadowColor = rgba('#ffb238', 0.85); ctx.shadowBlur = 22; }
      } else {
        ctx.fillStyle = color;
      }
      ctx.fillText(w.w, 0, 0);
      ctx.restore();
      // underline glow bar under speaking word
      if (speaking) {
        const barW = Math.min(wEndFromRight - wStartFromRight - 8, ctx.measureText(w.w).width);
        const gr = ctx.createLinearGradient(wcx - barW / 2, 0, wcx + barW / 2, 0);
        gr.addColorStop(0, 'rgba(255,207,74,0)'); gr.addColorStop(0.5, 'rgba(255,207,74,0.9)'); gr.addColorStop(1, 'rgba(255,207,74,0)');
        ctx.fillStyle = gr; ctx.fillRect(wcx - barW / 2, lineY + fontPx * 0.62, barW, 5);
      }
    });
  };
  lines.forEach((L, i) => renderLine(L, centerBlockY - totalH / 2 + lineH * (i + 0.5)));
  ctx.restore();
  return p;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
