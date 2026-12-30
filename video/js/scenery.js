// Scenery painters: skies, mountains, clouds, palace, nest, fire, smoke, snow, particles.
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, easeOut, easeIn, key, mix, rgba, shade, fbm, vnoise, frac } from './util.js';
import { PAL, drawCloud, drawMountainRange, peak, glow, dotSprite, drawFeather, drawSimurgh } from './paint.js';
import { CAM_Z, W, H } from './engine.js';

export const BLEED_X = 160, BLEED_TOP = 200, BLEED_BOT = 200;
export const FW = W + BLEED_X * 2, FH = H + BLEED_TOP + BLEED_BOT; // 1400 x 2320 full-frame layer canvas
export const FX0 = -BLEED_X, FY0 = -BLEED_TOP;

// Full-frame layer canvas factory. Draw in design coords (0..1080, 0..1920).
export function fullCanvas(draw, opt = {}) {
  const { cw = FW, ch = FH, ox = FX0, oy = FY0 } = opt;
  const c = makeCanvas(cw, ch), g = c.getContext('2d');
  g.translate(-ox, -oy);
  draw(g);
  return c;
}
// Foreground layering: addLayer() enlarges the plane at depth z automatically, so a full canvas covers the same screen area.
export function fgCanvas(z, draw) { return fullCanvas(draw); }
// Patch canvas covering design rect (x0,y0,w,h)
export function rectCanvas(x0, y0, w, h, draw) {
  const c = makeCanvas(Math.ceil(w), Math.ceil(h)), g = c.getContext('2d');
  g.translate(-x0, -y0);
  draw(g);
  return c;
}

// ---------- SKY ----------
export function paintSky(g, opt = {}) {
  const { stops = [[0, '#0b1630'], [0.5, '#1c3b64'], [1, '#7fa3c4']], x0 = FX0, y0 = FY0, w = FW, h = FH, stars = 0, starSeed = 1, starAlpha = 1, starY = 0.7, nebula = null } = opt;
  const gr = g.createLinearGradient(0, y0, 0, y0 + h);
  for (const [p, c] of stops) gr.addColorStop(p, c);
  g.fillStyle = gr; g.fillRect(x0, y0, w, h);
  if (nebula) {
    for (const [nx, ny, nr, col, a] of nebula) glow(g, nx, ny, nr, col, a);
  }
  if (stars > 0) {
    const r = rng(starSeed);
    for (let i = 0; i < stars; i++) {
      const x = x0 + r() * w, y = y0 + r() * h * starY, s = 0.6 + r() * r() * 2.4, a = (0.25 + r() * 0.75) * starAlpha;
      g.fillStyle = rgba(r() < 0.25 ? '#ffe9b0' : '#eef4ff', a);
      g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
      if (r() < 0.12) { g.strokeStyle = rgba('#fff6df', a * 0.6); g.lineWidth = 1; g.beginPath(); g.moveTo(x - s * 3, y); g.lineTo(x + s * 3, y); g.moveTo(x, y - s * 3); g.lineTo(x, y + s * 3); g.stroke(); }
    }
  }
}
// washi/oriental sky banding texture (subtle horizontal washes)
export function paintWash(g, opt = {}) {
  const { color = '#ffffff', n = 40, seed = 3, a = 0.05, x0 = FX0, y0 = FY0, w = FW, h = FH } = opt;
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const y = y0 + r() * h, hh = 20 + r() * 140;
    const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(0.5, rgba(color, a * (0.4 + r()))); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.fillRect(x0, y, w, hh);
  }
}

// ---------- CLOUDS ----------
export function paintClouds(g, list, opt = {}) {
  for (const c of list) drawCloud(g, c.x, c.y, c.s, { color: c.c || opt.color || '#f3ead6', alpha: c.a ?? 1, flip: c.flip || 1, line: c.line || opt.line || '#3a4a5e', gold: c.gold });
}

// ---------- MOUNTAINS (Alborz) ----------
export function paintAlborz(g, opt = {}) {
  const { tone = 'cold', horizon = 1250, layers = 3, x0 = FX0, x1 = FX0 + FW, seed = 3 } = opt;
  const pal = {
    cold: [['#a9c2d6', '#7d9bb8'], ['#6f8fae', '#46658a'], ['#3e5a7c', '#1f3450']],
    night: [['#4a5a8a', '#2b3762'], ['#333f6e', '#1a2148'], ['#1d2447', '#0c1028']],
    turq: [['#8fd8cf', '#4fa9a6'], ['#3f9a98', '#25706f'], ['#1d5a5e', '#0d3a42']],
    fire: [['#5a2a3a', '#3a1626'], ['#3a1420', '#200a14'], ['#1c0810', '#0c0408']],
  }[tone];
  const r = rng(seed);
  for (let L = 0; L < layers; L++) {
    const baseY = horizon + 180 + L * 150;
    const n = 5 + L;
    const peaks = [];
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5 + (r() - 0.5) * 0.5) * (x1 - x0) / n;
      const h = (L === 0 ? 560 : L === 1 ? 480 : 420) * (0.7 + r() * 0.55);
      peaks.push(peak(x, baseY - h, (x1 - x0) / n * (1.1 + r() * 0.5), baseY));
    }
    drawMountainRange(g, { baseY, peaks, fill: pal[L][0], fill2: pal[L][1], snowAmt: 0.5, snowColor: L === 0 ? '#f2f7fc' : '#dbe8f4', line: L === 2 ? PAL.ink : rgba('#26344a', 0.65), lw: L === 2 ? 3.6 : 2.2, alpha: 0.96, x0, x1, seed });
  }
}
// One dominant crag: the towering Alborz peak (hero mountain)
export function paintHeroMountain(g, opt = {}) {
  const { cx = 540, baseY = 1700, topY = 360, w = 820, fill = '#3f5f86', fill2 = '#1c3252', snow = '#f6fafd', snowAmt = 0.42, line = PAL.ink, lw = 4.2, alpha = 1, warmRim = null } = opt;
  g.save(); g.globalAlpha = alpha;
  const pk = { x: cx, y: topY, w, h: baseY - topY };
  const peaks = [peak(cx - w * 0.42, baseY - (baseY - topY) * 0.62, w * 0.55, baseY), pk, peak(cx + w * 0.46, baseY - (baseY - topY) * 0.55, w * 0.6, baseY)];
  drawMountainRange(g, { baseY, peaks, fill, fill2, snowAmt, snowColor: snow, line, lw, x0: cx - w, x1: cx + w, seed: 21 });
  // extra ridge hatching on the main peak
  g.save(); g.strokeStyle = rgba(PAL.ink, 0.25); g.lineWidth = 2.6;
  for (let i = 0; i < 9; i++) { const t = i / 8; const y = topY + (baseY - topY) * (0.3 + t * 0.55); g.beginPath(); g.moveTo(cx - w * 0.06 - t * w * 0.2, y); g.quadraticCurveTo(cx - w * 0.2, y + 40, cx - w * (0.25 + t * 0.12), y + 110); g.stroke(); }
  g.restore();
  if (warmRim) { g.globalCompositeOperation = 'source-atop'; glow(g, cx, topY + 80, w * 0.5, warmRim, 0.35); g.globalCompositeOperation = 'source-over'; }
  g.restore();
}

// ---------- SNOW (animated) ----------
export function drawSnow(g, t, opt = {}) {
  const { n = 170, seed = 5, wind = -60, fall = 180, size = [1.6, 5.2], alpha = 0.9, color = '#ffffff', x0 = FX0, y0 = FY0, w = FW, h = FH, density = 1, gust = 0 } = opt;
  const r = rng(seed);
  g.save(); g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const bx = r() * w, by = r() * h, sp = 0.55 + r() * 0.9, sz = lerp(size[0], size[1], r() * r()), ph = r() * 6.28, sway = 12 + r() * 26;
    if (r() > density) continue;
    const yy = ((by + fall * sp * t + y0) % h + h) % h;
    const xx = ((bx + (wind * sp + gust) * t + Math.sin(t * 1.3 + ph) * sway + x0) % w + w) % w;
    g.globalAlpha = alpha * (0.55 + r() * 0.45);
    g.beginPath(); g.arc(xx, yy, sz, 0, 7); g.fill();
    if (sz > 3.4) { g.globalAlpha *= 0.35; g.beginPath(); g.arc(xx, yy, sz * 1.9, 0, 7); g.fill(); }
  }
  g.restore();
}

// ---------- PALACE INTERIOR (Kayanid throne hall, Persian miniature) ----------
export function paintPalace(g, opt = {}) {
  const { mood = 'cold', t = 0 } = opt;
  const warm = mood === 'warm';
  // wall background: rich teal-blue plaster with gold arabesque
  const wallTop = warm ? '#7a3b2a' : '#16263f', wallBot = warm ? '#3a1a16' : '#0d1626';
  let gr = g.createLinearGradient(0, FY0, 0, FY0 + FH); gr.addColorStop(0, wallTop); gr.addColorStop(1, wallBot);
  g.fillStyle = gr; g.fillRect(FX0, FY0, FW, FH);
  // large pointed arch (iwan) in center with night sky / garden view? — we put an arched window behind throne
  const arch = (g) => { g.beginPath(); g.moveTo(210, 1500); g.lineTo(210, 760); g.bezierCurveTo(210, 520, 380, 400, 540, 330); g.bezierCurveTo(700, 400, 870, 520, 870, 760); g.lineTo(870, 1500); g.closePath(); };
  // arch inner: deep lapis with star-field
  g.save(); arch(g); g.clip();
  let ag = g.createLinearGradient(0, 330, 0, 1500); ag.addColorStop(0, warm ? '#5a2c3a' : '#1a2c5c'); ag.addColorStop(0.6, warm ? '#3a2030' : '#0e1a3a'); ag.addColorStop(1, warm ? '#2a1520' : '#08102a');
  g.fillStyle = ag; g.fillRect(200, 300, 680, 1220);
  // starfield / muqarnas: geometric gold stars in arch
  const r = rng(17);
  for (let i = 0; i < 90; i++) {
    const x = 220 + r() * 640, y = 340 + r() * 1100, s = 2 + r() * 3.5;
    g.fillStyle = rgba(warm ? '#ffd9a0' : '#cfe4ff', 0.35 + r() * 0.55); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
  }
  // muqarnas rows at arch top
  for (let row = 0; row < 5; row++) {
    const yy = 360 + row * 52, n = 9 + row * 2, span = 360 + row * 70;
    for (let i = 0; i < n; i++) {
      const x = 540 - span + (i + 0.5) * (2 * span / n);
      g.beginPath(); g.arc(x, yy, 30, Math.PI, 0); g.strokeStyle = rgba(PAL.goldLight, 0.5 - row * 0.06); g.lineWidth = 3; g.stroke();
      g.beginPath(); g.arc(x, yy, 30, Math.PI, 0); g.fillStyle = rgba('#0c1730', 0.5); g.fill();
    }
  }
  // moon in arch
  glow(g, 700, 520, 160, warm ? '#ffd9a0' : '#dbeaff', 0.35);
  g.beginPath(); g.arc(700, 520, 46, 0, 7); g.fillStyle = warm ? '#ffe9c4' : '#eef4ff'; g.fill();
  g.restore();
  // arch outline with gold + teal spandrel pattern
  g.save(); arch(g); g.lineWidth = 22; g.strokeStyle = warm ? '#c9932d' : '#c9932d'; g.stroke(); g.lineWidth = 6; g.strokeStyle = PAL.ink; g.stroke(); g.restore();
  arch(g); g.lineWidth = 34; g.strokeStyle = rgba('#0a1222', 0.9); g.stroke();
  arch(g); g.lineWidth = 26; g.strokeStyle = '#c9932d'; g.stroke();
  arch(g); g.lineWidth = 4; g.strokeStyle = PAL.goldLight; g.stroke();
  // gold arabesque on arch border
  g.save(); g.setLineDash([10, 12]); arch(g); g.lineWidth = 10; g.strokeStyle = rgba('#8a5c14', 0.8); g.stroke(); g.restore();
  // columns left & right: turquoise spiral columns
  for (const [cx, cw] of [[60, 96], [1020, 96], [150, 60], [930, 60]]) {
    const cg = g.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
    cg.addColorStop(0, '#0e4e55'); cg.addColorStop(0.4, '#2aa7a0'); cg.addColorStop(0.6, '#7fe0d4'); cg.addColorStop(1, '#0e4e55');
    g.fillStyle = cg; g.fillRect(cx - cw / 2, 180, cw, 1900);
    g.strokeStyle = rgba(PAL.ink, 0.65); g.lineWidth = 3;
    for (let y = 200; y < 2000; y += 46) { g.beginPath(); g.moveTo(cx - cw / 2, y); g.quadraticCurveTo(cx, y + 22, cx + cw / 2, y + 6); g.stroke(); }
    // capital
    g.beginPath(); g.moveTo(cx - cw * 0.85, 190); g.lineTo(cx + cw * 0.85, 190); g.lineTo(cx + cw * 0.6, 120); g.lineTo(cx - cw * 0.6, 120); g.closePath(); g.fillStyle = PAL.gold; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  }
  // side walls: candelabra / lamps (golden oil lamps)
  for (const lx of [190, 890]) {
    glow(g, lx, 720, 190, warm ? '#ffca6a' : '#ffb347', 0.35);
    g.fillStyle = PAL.gold; g.beginPath(); g.moveTo(lx - 30, 740); g.quadraticCurveTo(lx, 780, lx + 30, 740); g.lineTo(lx + 14, 690); g.lineTo(lx - 14, 690); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.moveTo(lx, 690); g.quadraticCurveTo(lx - 16, 660, lx, 630); g.quadraticCurveTo(lx + 16, 660, lx, 690); g.fillStyle = '#ffd98a'; g.fill(); g.stroke();
    g.strokeStyle = PAL.gold; g.lineWidth = 7; g.beginPath(); g.moveTo(lx, 780); g.lineTo(lx, 900); g.stroke();
  }
  // floor: carpet (Persian medallion rug) perspective band
  const fy = 1480;
  gr = g.createLinearGradient(0, fy, 0, 1920 + BLEED_BOT); gr.addColorStop(0, warm ? '#5a1e1c' : '#3a1420'); gr.addColorStop(1, warm ? '#2c0d0c' : '#140812');
  g.fillStyle = gr; g.fillRect(FX0, fy, FW, 640);
  // rug border + medallion
  g.save();
  g.beginPath(); g.moveTo(120, fy + 40); g.lineTo(960, fy + 40); g.lineTo(1400, 2100); g.lineTo(-320, 2100); g.closePath();
  g.fillStyle = warm ? '#8f2a22' : '#5a1d2a'; g.fill(); g.lineWidth = 6; g.strokeStyle = PAL.gold; g.stroke();
  g.lineWidth = 2.5; g.strokeStyle = rgba(PAL.goldLight, 0.7); g.stroke();
  for (let i = 0; i < 26; i++) { const x = 140 + i * 32; g.beginPath(); g.arc(x, fy + 26, 9, 0, 7); g.fillStyle = i % 2 ? PAL.gold : (warm ? '#f5e2c0' : '#86e3d2'); g.fill(); }
  // rug medallion
  g.beginPath(); g.ellipse(540, fy + 190, 240, 96, 0, 0, 7); g.fillStyle = warm ? '#0f4d4a' : '#143a5c'; g.fill(); g.lineWidth = 5; g.strokeStyle = PAL.gold; g.stroke();
  g.beginPath(); g.ellipse(540, fy + 190, 130, 50, 0, 0, 7); g.fillStyle = warm ? '#c9932d' : '#8a2a2a'; g.fill(); g.stroke();
  g.restore();
  return { arch };
}

// Throne platform & seat (drawn on top of palace bg)
export function paintThrone(g, opt = {}) {
  const { main = true } = opt;
  if (!main) return;
  // dais steps
  for (let i = 0; i < 3; i++) {
    const w = 520 - i * 70, y = 1480 - i * 46;
    g.fillStyle = i % 2 ? '#15314f' : '#0f2740'; g.fillRect(540 - w / 2, y, w, 50 + i * 46);
    g.lineWidth = 4; g.strokeStyle = PAL.ink; g.strokeRect(540 - w / 2, y, w, 50 + i * 46);
    g.fillStyle = PAL.gold; g.fillRect(540 - w / 2, y, w, 8);
  }
  // throne seat: high back panel with gold peacock arch
  const ty = 1480 - 3 * 46 - 250;
  g.beginPath(); g.moveTo(540 - 190, ty + 300); g.lineTo(540 - 170, ty + 30); g.bezierCurveTo(540 - 150, ty - 120, 540, ty - 190, 540, ty - 200); g.bezierCurveTo(540, ty - 190, 540 + 150, ty - 120, 540 + 170, ty + 30); g.lineTo(540 + 190, ty + 300); g.closePath();
  const tg = g.createLinearGradient(0, ty - 200, 0, ty + 300); tg.addColorStop(0, '#1f5a6a'); tg.addColorStop(1, '#0d2a3a');
  g.fillStyle = tg; g.fill(); g.lineWidth = 5; g.strokeStyle = PAL.ink; g.stroke();
  g.lineWidth = 14; g.strokeStyle = PAL.gold; g.stroke(); g.lineWidth = 4; g.strokeStyle = PAL.goldLight; g.stroke();
  // peacock medallion on back
  g.beginPath(); g.ellipse(540, ty + 120, 74, 92, 0, 0, 7); g.fillStyle = '#b9832a'; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  g.beginPath(); g.ellipse(540, ty + 120, 40, 54, 0, 0, 7); g.fillStyle = PAL.turq; g.fill(); g.stroke();
  g.beginPath(); g.ellipse(540, ty + 120, 18, 26, 0, 0, 7); g.fillStyle = PAL.crimson; g.fill();
  // armrests
  for (const sd of [-1, 1]) {
    g.fillStyle = PAL.gold; g.beginPath(); g.ellipse(540 + sd * 196, ty + 220, 26, 40, 0, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  }
}

// ---------- GIANT NEST (Simurgh's nest on Alborz ledge) ----------
export function paintNest(g, opt = {}) {
  const { cx = 540, cy = 1280, w = 760, tone = 'warm' } = opt;
  // nest bowl: interwoven twigs
  const r = rng(33);
  g.save();
  const bowl = gg => { gg.beginPath(); gg.moveTo(cx - w / 2, cy); gg.bezierCurveTo(cx - w * 0.42, cy + 250, cx + w * 0.42, cy + 250, cx + w / 2, cy); gg.bezierCurveTo(cx + w * 0.3, cy + 60, cx - w * 0.3, cy + 60, cx - w / 2, cy); gg.closePath(); };
  bowl(g); g.fillStyle = '#5a3a1e'; g.fill();
  g.save(); bowl(g); g.clip();
  const bg = g.createLinearGradient(0, cy, 0, cy + 260); bg.addColorStop(0, '#8a5a2a'); bg.addColorStop(0.5, '#6a4120'); bg.addColorStop(1, '#2e1a0c');
  g.fillStyle = bg; g.fillRect(cx - w, cy, w * 2, 300);
  for (let i = 0; i < 150; i++) {
    const x = cx - w / 2 + r() * w, y = cy + r() * 220, len = 60 + r() * 160, ang = (r() - 0.5) * 0.9 + (x < cx ? -0.25 : 0.25);
    g.strokeStyle = rgba(r() < 0.5 ? '#3a2410' : '#c58f4a', 0.35 + r() * 0.4); g.lineWidth = 3 + r() * 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5 + (r() - 0.5) * 20, x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.5 + 10); g.stroke();
  }
  g.restore();
  bowl(g); g.lineWidth = 6; g.strokeStyle = PAL.ink; g.stroke();
  // rim twigs sticking out on both sides
  for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) {
    const x = cx + sd * (w / 2 - 20 - i * 22), y = cy + 10 + i * 8, len = 110 + r() * 110, ang = sd > 0 ? (r() * 0.5 - 0.55) : Math.PI + (0.05 + r() * 0.5);
    g.strokeStyle = '#4a2e14'; g.lineWidth = 6 + r() * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5 - 14, x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.6); g.stroke();
    g.strokeStyle = rgba('#ffcf7a', 0.35); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 2); g.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5 - 16, x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.6 - 3); g.stroke();
  }
  // rim front weave
  g.beginPath(); g.moveTo(cx - w / 2, cy); g.bezierCurveTo(cx - w * 0.3, cy + 70, cx + w * 0.3, cy + 70, cx + w / 2, cy);
  g.lineWidth = 16; g.strokeStyle = '#7a5228'; g.stroke(); g.lineWidth = 5; g.strokeStyle = PAL.ink; g.stroke();
  for (let i = 0; i < 16; i++) { const x = cx - w / 2 + 30 + i * (w - 60) / 15, yy = cy + 34 * Math.sin(Math.PI * (i + 0.5) / 16) + 2; g.beginPath(); g.ellipse(x, yy, 24, 9, (r() - 0.5) * 0.6, 0, 7); g.fillStyle = i % 2 ? '#c9932d' : '#a06a2a'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAL.ink; g.stroke(); }
  g.restore();
}

// Chicks (downy simurgh nestlings)
export function drawChick(g, x, y, s = 1, opt = {}) {
  const { open = 0, look = 0, tilt = 0, alpha = 1 } = opt;
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(tilt); g.globalAlpha = alpha;
  // fluffy body
  g.beginPath(); g.ellipse(0, 10, 46, 40, 0, 0, 7);
  const bg = g.createRadialGradient(-10, -6, 4, 0, 10, 60); bg.addColorStop(0, '#f8e7b0'); bg.addColorStop(1, '#d9a94a');
  g.fillStyle = bg; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  // fluff tufts
  for (let i = 0; i < 9; i++) { const a = lerp(-2.8, -0.3, i / 8); g.beginPath(); g.moveTo(Math.cos(a) * 38, Math.sin(a) * 34 + 6); g.lineTo(Math.cos(a) * 54, Math.sin(a) * 52 + 2); g.lineTo(Math.cos(a + 0.25) * 40, Math.sin(a + 0.25) * 36 + 8); g.closePath(); g.fillStyle = '#f2d688'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAL.ink; g.stroke(); }
  // head
  g.save(); g.translate(look * 10, -36); g.rotate(tilt * 0.4);
  g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fillStyle = '#f6dc94'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  // eye
  g.beginPath(); g.arc(-10 + look * 4, -6, 7.5, 0, 7); g.fillStyle = '#1a120e'; g.fill(); g.beginPath(); g.arc(-12 + look * 4, -8, 2.4, 0, 7); g.fillStyle = '#fff'; g.fill();
  // beak
  if (open > 0.05) {
    g.beginPath(); g.moveTo(-26, 2); g.lineTo(-52, -8 - open * 8); g.lineTo(-30, 2); g.closePath(); g.fillStyle = '#e6a33a'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.moveTo(-26, 4); g.lineTo(-50, 14 + open * 14); g.lineTo(-30, 10); g.closePath(); g.fillStyle = '#f2c05a'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-42, 0); g.lineTo(-34, 0); g.lineTo(-38, 8); g.closePath(); g.fillStyle = '#c2402a'; g.fill();
  } else {
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(-52, 6); g.lineTo(-28, 10); g.closePath(); g.fillStyle = '#e6a33a'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAL.ink; g.stroke();
  }
  // crest fluff
  g.beginPath(); g.moveTo(-2, -28); g.quadraticCurveTo(4, -46, 14, -32); g.quadraticCurveTo(10, -26, -2, -28); g.fillStyle = '#f8e7b0'; g.fill(); g.strokeStyle = PAL.ink; g.lineWidth = 2.5; g.stroke();
  g.restore();
  g.restore();
}

// ---------- FIRE (animated, drawn in 2D overlay-free layer canvas) ----------
export function drawFlames(g, t, opt = {}) {
  const { cx = 540, baseY = 1500, w = 520, h = 620, seed = 4, intensity = 1, hot = '#fff0a8', mid = '#ffb02e', deep = '#e2411c', x0 = FX0, y0 = FY0, cw = FW, ch = FH, layer = 'back' } = opt;
  const r = rng(seed);
  const N = 26;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N - 0.5;
    const bx = cx + u * w * (0.85 + r() * 0.3);
    const baseH = h * (0.45 + 0.55 * Math.cos(u * Math.PI * 0.9)) * (0.6 + r() * 0.5) * intensity;
    const ph = r() * 6.28, sp = 1.2 + r() * 1.2;
    const sway = Math.sin(t * sp * 2.2 + ph) * 26 + Math.sin(t * 0.9 + i) * 10;
    const flick = 0.82 + 0.18 * Math.sin(t * 6.5 * sp + ph) + 0.08 * Math.sin(t * 13 + i * 2.1);
    const hh = baseH * flick, bw = 26 + r() * 34;
    const tipX = bx + sway * 1.6, tipY = baseY - hh;
    const gr = g.createLinearGradient(0, baseY, 0, tipY);
    gr.addColorStop(0, rgba(hot, 0.95)); gr.addColorStop(0.25, rgba(mid, 0.85)); gr.addColorStop(0.6, rgba(deep, 0.65)); gr.addColorStop(1, rgba(deep, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(bx - bw, baseY);
    g.bezierCurveTo(bx - bw * 1.3, baseY - hh * 0.45, bx + sway * 0.6 - bw * 0.5, baseY - hh * 0.7, tipX, tipY);
    g.bezierCurveTo(bx + sway * 0.5 + bw * 0.3, baseY - hh * 0.62, bx + bw * 1.25, baseY - hh * 0.4, bx + bw, baseY);
    g.closePath(); g.fill();
  }
  // embers
  const re = rng(seed + 9);
  for (let i = 0; i < 70; i++) {
    const bx = cx + (re() - 0.5) * w * 1.3, ph = re() * 6, sp = 0.5 + re() * 1.3, sz = 1.5 + re() * 3.2;
    const yy = baseY - ((t * 150 * sp + re() * h * 1.4) % (h * 1.5));
    const xx = bx + Math.sin(t * 2 + ph) * 34 + (baseY - yy) * 0.08 * Math.sin(ph);
    const a = clamp((yy - (baseY - h * 1.5)) / (h * 0.5)) * (0.5 + 0.5 * Math.sin(t * 7 + ph));
    g.fillStyle = rgba(i % 3 ? '#ffb347' : '#fff0a8', clamp(a) * 0.9 * intensity);
    g.beginPath(); g.arc(xx, yy, sz, 0, 7); g.fill();
  }
  g.restore();
}

// ---------- SMOKE (animated, soft rising billows; used for simurgh forming from smoke) ----------
export function drawSmoke(g, t, opt = {}) {
  const { cx = 540, baseY = 1400, rise = 420, spread = 200, seed = 8, n = 16, color = '#6c5a52', alpha = 0.5, scale = 1, form = 0, formColor = '#2aa7a0' } = opt;
  // form: 0..1 — smoke converges into a simurgh-like silhouette shape; we draw billows spiraling toward wing-shaped positions
  const r = rng(seed);
  g.save();
  for (let i = 0; i < n; i++) {
    const ph = r() * 6.28, sp = 0.35 + r() * 0.5, sz = (110 + r() * 170) * scale;
    const cyc = frac(t * sp * 0.25 + r());
    const yy = baseY - cyc * rise - 80 * Math.sin(ph) + Math.cos(t * 0.8 + ph) * 25;
    const xx = cx + Math.sin(ph * 1.7 + cyc * 5 + t * 0.5) * spread * (0.4 + cyc) + (r() - 0.5) * spread;
    const a = alpha * Math.sin(Math.PI * clamp(cyc)) * (0.6 + 0.4 * Math.sin(t * 0.9 + ph));
    if (a <= 0.01) continue;
    const col = form > 0 ? mix(color, formColor, form * (0.4 + 0.6 * Math.abs(Math.sin(ph)))) : color;
    const gr = g.createRadialGradient(xx, yy, 0, xx, yy, sz);
    gr.addColorStop(0, rgba(col, Math.min(1, a))); gr.addColorStop(0.6, rgba(col, Math.min(1, a) * 0.45)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(xx, yy, sz, 0, 7); g.fill();
  }
  g.restore();
}

// ---------- STAR / LIGHT shimmer helper ----------
export function drawSparkles(g, t, pts, opt = {}) {
  const { color = '#ffe9a8', r = 16, alpha = 0.9 } = opt;
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < pts.length; i++) {
    const [x, y, ph = i, sz = 1] = pts[i];
    const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + ph * 1.7);
    const rr = r * sz * (0.6 + 0.6 * tw);
    const gr = g.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, rgba('#ffffff', alpha * tw)); gr.addColorStop(0.3, rgba(color, alpha * 0.7 * tw)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    // 4-point star flare
    g.strokeStyle = rgba('#ffffff', 0.55 * tw * alpha); g.lineWidth = 2 * sz;
    g.beginPath(); g.moveTo(x - rr * 1.5, y); g.lineTo(x + rr * 1.5, y); g.moveTo(x, y - rr * 1.5); g.lineTo(x, y + rr * 1.5); g.stroke();
  }
  g.restore();
}

// ---------- WIND STREAKS (persian cloud-scroll lines) ----------
export function drawWind(g, t, opt = {}) {
  const { n = 9, color = '#ffffff', alpha = 0.35, y0 = 500, y1 = 1500, seed = 3, speed = 420, x0 = FX0, w = FW, len = [180, 420], lw = 4 } = opt;
  const r = rng(seed);
  g.save(); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const by = lerp(y0, y1, r()), ln = lerp(len[0], len[1], r()), sp = speed * (0.6 + r() * 0.8), ph = r() * 6.28;
    const x = x0 + ((r() * w + t * sp) % (w + ln * 2)) - ln;
    const y = by + Math.sin(t * 1.2 + ph) * 22;
    const gr = g.createLinearGradient(x - ln, 0, x + ln, 0); gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(0.5, rgba(color, alpha)); gr.addColorStop(1, rgba(color, 0));
    g.strokeStyle = gr; g.lineWidth = lw * (0.6 + r() * 0.8);
    g.beginPath(); g.moveTo(x - ln, y); g.bezierCurveTo(x - ln * 0.4, y - 36, x + ln * 0.2, y + 30, x + ln, y - 6);
    g.stroke();
    // curl at the end
    g.beginPath(); g.arc(x + ln, y - 14, 14, 0.2, Math.PI * 1.7); g.stroke();
  }
  g.restore();
}
