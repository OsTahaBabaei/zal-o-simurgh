// Director main: orchestrates beats, transitions (feather wipe), overlay VFX (snow, bokeh, ink dissolve, vignette, grain), subtitles.
import { Stage, W, H, CAM_Z, resetOverlay, drawVignette, drawFade, drawSubtitles, drawInkDissolve, drawMotes, roundRect } from './engine.js';
import { makeCanvas, rng, clamp, lerp, smooth, easeInOut, easeOut, easeIn, easeOutBack, key, mix, rgba, shade, frac } from './util.js';
import { PAL, drawFeather, glow } from './paint.js';
import { drawGoldText, SM_FPS } from './sticker.js';
import { stage, setStage, BEATS } from './core.js';
// [collage-style build] old beats1.js replaced by beats_collage.js
import './beats_collage.js';
import './beats_mid.js';
import { TIMINGS } from './timings.js';

const glCanvas = document.getElementById('gl');
const st = new Stage(glCanvas); setStage(st); window.__stage = st;
const g2 = st.g2;
const DUR = TIMINGS.duration;

// ---- transitions: feather wipe between beats ----
// Each transition: {t0, t1, kind:'feather', from, to} — the feather sweeps from left-bottom to right-top, grows to cover the frame, then exits.
const TRANS = [
  { t0: 2.16 - 0.22, t1: 2.16 + 0.34, kind: 'feather', dir: 1 },     // B1 -> B2
  { t0: 5.75 - 0.26, t1: 5.75 + 0.36, kind: 'feather', dir: -1 },    // B2 -> B3
  { t0: 11.20 - 0.24, t1: 11.20 + 0.34, kind: 'feather', dir: 1 },   // B3 -> B4
  { t0: 24.90 - 0.30, t1: 24.90 + 0.42, kind: 'feather', dir: -1 },  // B4 -> B5 (silence beat)
  { t0: 31.32 - 0.22, t1: 31.32 + 0.34, kind: 'feather', dir: 1 },   // B5 -> B6
  { t0: 34.90 - 0.22, t1: 34.90 + 0.34, kind: 'feather', dir: -1 },  // B6 -> B7 nest
  { t0: 40.66 - 0.22, t1: 40.66 + 0.40, kind: 'feather', dir: 1 },   // B7 -> B8 time pass
  { t0: 45.90 - 0.22, t1: 45.90 + 0.36, kind: 'ink', dir: 1 },       // B8 -> B9 dream (ink in water)
  { t0: 49.52 - 0.22, t1: 49.52 + 0.34, kind: 'feather', dir: -1 },  // B9 -> B10 gallop
  { t0: 54.26 - 0.24, t1: 54.26 + 0.38, kind: 'feather', dir: 1 },   // B10 -> B11 feather gift / fire
  { t0: 58.58 - 0.24, t1: 58.58 + 0.40, kind: 'feather', dir: -1 },  // B11 -> B12 smoke simurgh
  { t0: 63.92 - 0.26, t1: 63.92 + 0.42, kind: 'feather', dir: 1 },   // B12 -> B13 finale
];

// Deterministic feather state for time t: returns {x, y, rot, scale, alpha, cover} or null
function featherState(t) {
  for (const tr of TRANS) {
    if (t >= tr.t0 && t <= tr.t1) {
      if (tr.kind === 'ink') return null;
      const u = (t - tr.t0) / (tr.t1 - tr.t0);
      // sweep in first 50% (moving across), cover mid 20% (giant), sweep out last 30%
      let x, y, rot, sc;
      const s = tr.dir;
      if (u < 0.5) {
        const v = easeIn(u / 0.5);
        x = lerp(s > 0 ? -260 : 1340, 540, v); y = lerp(1900, 900, v); rot = s > 0 ? -0.9 + v * 0.5 : Math.PI + 0.9 - v * 0.5; sc = lerp(0.5, 5.5, v);
      } else if (u < 0.68) { x = 540; y = 900; rot = s > 0 ? -0.4 : Math.PI + 0.4; sc = lerp(5.5, 14, (u - 0.5) / 0.18); }
      else { const v = easeOut((u - 0.68) / 0.32); x = lerp(540, s > 0 ? 1400 : -320, v); y = lerp(900, -300, v); rot = s > 0 ? -0.4 + v * 0.8 : Math.PI + 0.4 - v * 0.8; sc = lerp(14, 3.5, v); }
      const a = u < 0.5 ? clamp(u / 0.12) : u < 0.78 ? 1 : clamp((1 - u) / 0.22);
      const cover = u >= 0.5 && u < 0.68 ? smooth(clamp((u - 0.5) / 0.08)) * (1 - smooth(clamp((u - 0.62) / 0.06))) : 0;
      return { x, y, rot, sc, alpha: a, cover, dir: s, u, kind: tr.kind };
    }
  }
  return null;
}

// ---- Overlay state ----
let OV = {};
function resetOV() { OV = { vignette: 0.5, vignetteColor: '#05070c', snow: null, bokeh: null, fades: [], tint: null, motes: null, ink: null, flash: null, flameGlow: null }; }

function renderOverlay(t) {
  resetOverlay(g2);
  // tint (color wash over the scene, e.g. warm amber, cold blue)
  if (OV.tint) { const [col, a, mode] = OV.tint; g2.save(); g2.globalCompositeOperation = mode || 'soft-light'; g2.globalAlpha = clamp(a); g2.fillStyle = col; g2.fillRect(0, 0, W, H); g2.restore(); }
  // bokeh
  if (OV.bokeh) {
    const { color = '#ffffff', n = 20, alpha = 0.4, t: bt, seed = 3 } = OV.bokeh; const r = rng(seed);
    g2.save(); g2.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const bx = r() * W, by = r() * H, rad = 30 + r() * 120, sp = 8 + r() * 26, ph = r() * 6; const x = (bx + Math.sin(bt * 0.5 + ph) * 40 + 540) % W, y = ((by - bt * sp) % H + H) % H; const gr = g2.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, rgba(color, alpha * (0.3 + 0.3 * Math.sin(bt * 2 + ph)))); gr.addColorStop(0.7, rgba(color, alpha * 0.15)); gr.addColorStop(1, rgba(color, 0)); g2.fillStyle = gr; g2.beginPath(); g2.arc(x, y, rad, 0, 7); g2.fill(); }
    g2.restore();
  }
  // snow (flakes with soft glow)
  if (OV.snow) {
    const s = OV.snow; const r = rng(s.seed || 5);
    g2.save(); g2.fillStyle = '#ffffff';
    const n = Math.round(s.n * (s.density ?? 1));
    for (let i = 0; i < n; i++) {
      const bx = r() * (W + 200), by = r() * (H + 200), sp = 0.5 + r(), sz = lerp(s.size[0], s.size[1], r() * r()), ph = r() * 6.28, sway = 14 + r() * 26;
      const yy = ((by + s.fall * sp * t) % (H + 200) + (H + 200)) % (H + 200) - 100;
      const xx = ((bx + s.wind * sp * t + Math.sin(t * 1.3 + ph) * sway) % (W + 200) + (W + 200)) % (W + 200) - 100;
      g2.globalAlpha = s.alpha * (0.45 + r() * 0.55);
      if (s.blur || sz > 5) { const gr = g2.createRadialGradient(xx, yy, 0, xx, yy, sz * 2.2); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gr; g2.beginPath(); g2.arc(xx, yy, sz * 2.2, 0, 7); g2.fill(); g2.fillStyle = '#ffffff'; }
      else { g2.beginPath(); g2.arc(xx, yy, sz, 0, 7); g2.fill(); }
    }
    g2.restore();
  }
  // motes
  if (OV.motes) drawMotes(g2, t, OV.motes);
  // ink dissolve — dark blotches expanding from seeds, then solid indigo wash into next scene
  if (OV.ink) {
    const { t0, t1, seeds, color } = OV.ink; const u = clamp((t - t0) / (t1 - t0));
    if (u > 0) {
      drawInkDissolve(g2, clamp(u * 1.5), seeds, color, 1.0);
      if (u > 0.55) drawFade(g2, smooth(clamp((u - 0.55) / 0.45)), color);
    }
  }
  // flame glow
  if (OV.flameGlow) { const [x, y, r, col, a] = OV.flameGlow; g2.save(); g2.globalCompositeOperation = 'lighter'; const fl = 0.85 + 0.15 * Math.sin(t * 12) + 0.07 * Math.sin(t * 23); glow(g2, x, y, r * fl, col, a * fl); g2.restore(); }
  // flash (white/gold momentary flash)
  if (OV.flash) { const [a, col] = OV.flash; drawFade(g2, a, col || '#fff7dc'); }
  // vignette
  drawVignette(g2, OV.vignette ?? 0.5, OV.vignetteColor || '#05070c');
  // fades (black at start/end or scene fades)
  for (const f of OV.fades) drawFade(g2, f[0], f[1] || '#000000');
  // grain
  g2.save(); g2.globalCompositeOperation = 'soft-light'; g2.globalAlpha = 0.22; g2.fillStyle = st._grainPat; g2.fillRect(0, 0, W, H); g2.restore();
  // paper multiply overlay (very subtle; sells the ancient-paper texture in dark scenes)
  // subtitles
  const pill = drawSubtitles(g2, TIMINGS, t);
  // feather transition
  const fs = featherState(t);
  if (fs) {
    // if covering: draw an opaque feather-gold paper fill so the cut is hidden
    g2.save();
    if (fs.cover > 0.01) {
      const cg = g2.createRadialGradient(540, 900, 100, 540, 900, 1500);
      cg.addColorStop(0, rgba('#fff3c9', fs.cover)); cg.addColorStop(0.5, rgba('#e9b847', fs.cover)); cg.addColorStop(1, rgba('#8a5a14', fs.cover));
      g2.globalAlpha = fs.cover; g2.fillStyle = cg; g2.fillRect(0, 0, W, H); g2.globalAlpha = 1;
      // tiny gold sparkles on the cover
      const r = rng(9); g2.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) { const x = r() * W, y = r() * H; glow(g2, x, y, 20 + r() * 60, '#fff3c9', 0.5 * fs.cover); }
      g2.globalCompositeOperation = 'source-over';
    }
    g2.save(); g2.globalAlpha = fs.alpha; g2.translate(fs.x, fs.y); g2.rotate(fs.rot); g2.scale(fs.sc, fs.sc);
    // shadow under feather
    g2.shadowColor = 'rgba(0,0,0,0.45)'; g2.shadowBlur = 30; g2.shadowOffsetY = 12;
    drawFeather(g2, -160, 0, 320, 0, { c1: PAL.gold, c2: PAL.turq, c3: '#ff8a3a', tip: '#fff3c4', glowA: 0.5, ink: PAL.ink });
    g2.restore(); g2.restore();
  }
  return pill;
}

// ---- frame rendering ----
let curBeat = null;
function ensureBeat(b) {
  if (curBeat === b) return;
  if (curBeat) curBeat.cleanup?.();
  st.clearLayers();
  curBeat = b;
  st.setCamera({});
  b.build();
}

// black bars during start/end fades
function globalFades(t) {
  const f = [];
  if (t < 0.35) f.push([1 - smooth(t / 0.35), '#000000']);
  if (t > DUR - 0.55) f.push([smooth((t - (DUR - 0.55)) / 0.5), '#000000']);
  return f;
}

function renderTime(t) {
  t = clamp(t, 0, DUR - 1e-4);
  let b = BEATS.find(x => t >= x.start && t < x.end) || BEATS[BEATS.length - 1];
  ensureBeat(b);
  resetOV();
  const lt = t - b.start, dur = b.end - b.start;
  const ctx = { t: lt, gt: t, dur, ov: OV, beat: b, u: lt / dur };
  b.update(lt, ctx);
  st.render();
  // global fades merged
  OV.fades = [...(OV.fades || []), ...globalFades(t)];
  // ink transition overlay (B8->B9): indigo ink spreads in water, then washes to the purple dream
  for (const tr of TRANS) {
    if (tr.kind === 'ink' && t >= tr.t0 && t <= tr.t1) {
      const seeds = [{ x: 540, y: 900, r: 1500, delay: 0.0, seed: 2, a: 0.95, color: '#1c1538' }, { x: 280, y: 560, r: 780, delay: 0.1, seed: 5, a: 0.85, color: '#3a2a6a' }, { x: 820, y: 1320, r: 820, delay: 0.12, seed: 7, a: 0.85, color: '#2a1a4a' }];
      OV.ink = { t0: tr.t0, t1: tr.t1, seeds, color: '#1c1538' };
    }
  }
  return renderOverlay(t);
}

// ---- public API ----
window.DirectorTimeline = {
  duration: DUR,
  fps: 30,
  beats: BEATS.map(b => ({ id: b.id, start: b.start, end: b.end })),
  setTime(t) { return renderTime(t); },
  async ready() { await document.fonts.load('900 60px Vazirmatn'); await document.fonts.ready; return true; },
};

async function boot() {
  await document.fonts.load('900 60px Vazirmatn');
  await document.fonts.ready;
  document.getElementById('loading').style.display = 'none';
  window.__ready = true;
  // optional preview param
  const q = new URLSearchParams(location.search);
  if (q.has('t')) { renderTime(parseFloat(q.get('t'))); window.__done = true; }
  if (q.has('play')) {
    const start = performance.now(); const t0 = parseFloat(q.get('play')) || 0;
    const loop = () => { const t = t0 + (performance.now() - start) / 1000; renderTime(t); if (t < DUR) requestAnimationFrame(loop); };
    loop();
  }
}
boot();
