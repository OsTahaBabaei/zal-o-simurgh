// Core registry & layer helpers shared by beat modules.
import { Stage, W, H, CAM_Z, VIS_W, VIS_H, CAM_FOV } from './engine.js';
import { makeCanvas, lerp, clamp, smooth, key, rgba, rng } from './util.js';
import * as SC from './scenery.js';

export let stage = null;
export function setStage(s) { stage = s; }

export const BEATS = [];
// build(ctx) creates layers; update(ctx, t) sets camera, dynamic layers, overlay-specific flags.
// t is LOCAL time since beat start; ctx = {t, gt (global), beat, ov (overlay state), dur}
export function beat(def) { BEATS.push(def); }

export function addFull(id, z, canvas, opt = {}) {
  return stage.addLayer(id, { canvas, z, px: 0, py: 0, ...opt });
}
export function addRect(id, z, x0, y0, w, h, draw, opt = {}) {
  return stage.addLayer(id, { canvas: SC.rectCanvas(x0, y0, w, h, draw), z, px: x0 + w / 2 - 540, py: y0 + h / 2 - 960, ...opt });
}
// dynamic patch canvas (redrawn per frame)
export function mkDyn(id, z, x0, y0, w, h, opt = {}) {
  const c = makeCanvas(Math.ceil(w), Math.ceil(h)), g = c.getContext('2d');
  const L = stage.addLayer(id, { canvas: c, z, px: x0 + w / 2 - 540, py: y0 + h / 2 - 960, ...opt });
  return {
    L, g, c, x0, y0, w, h,
    clr() { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, c.width, c.height); g.translate(-x0, -y0); },
    commit() { L.tex.needsUpdate = true; }
  };
}
// dynamic full canvas (size FW x FH by default), coordinates in design px
export function mkFullDyn(id, z, opt = {}) {
  const cw = opt.cw || SC.FW, ch = opt.ch || SC.FH, ox = opt.ox ?? SC.FX0, oy = opt.oy ?? SC.FY0;
  const c = makeCanvas(cw, ch), g = c.getContext('2d');
  const L = stage.addLayer(id, { canvas: c, z, px: 0, py: 0, ...opt });
  return {
    L, g, c, ox, oy,
    clr() { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.clearRect(0, 0, c.width, c.height); g.translate(-ox, -oy); },
    commit() { L.tex.needsUpdate = true; }
  };
}
// design-px rect canvas placed at a world z, with its top-left at design (x, y)
export function mkDynAt(id, z, x, y, w, h, opt = {}) { return mkDyn(id, z, x, y, w, h, opt); }

// mix two hex colors via key on time
export function tint(color, amt) { return rgba('#000000', 0); }
