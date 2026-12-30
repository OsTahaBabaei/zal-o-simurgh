// Character design sheet painters: Sam, Zal (baby / youth), plus helper hands & horse silhouette.
// All functions draw in a local space where the anchor is (0,0) at the character's anchor point (feet for Kathi, head center for faces).
import { PAL, inkPath, goldStroke, goldFill, glow } from './paint.js';
import { clamp, lerp, smooth, mix, rgba, shade, rng } from './util.js';

const SKIN = '#e8c4a0', SKIN_SH = '#c99a76', SKIN_HI = '#f6ddc2';
const HAIR = '#16161c', HAIR_HI = '#3a3f4e';
const BEARD = '#1a1a21', BEARD_HI = '#343a48';

// ============ SAM — front bust (anchor: face center) ============
export function drawSamFront(g, opt = {}) {
  const { x = 0, y = 0, s = 1, mood = 'stern', crown = true, turn = 0, tears = 0, glowA = 0.0, alpha = 1 } = opt;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha;
  g.save(); g.rotate(turn);

  // --- shoulders / armor (Kayanid Persian) ---
  g.beginPath();
  g.moveTo(-230, 470); g.quadraticCurveTo(-250, 300, -175, 250); g.quadraticCurveTo(-90, 200, 0, 205); g.quadraticCurveTo(90, 200, 175, 250); g.quadraticCurveTo(250, 300, 230, 470); g.lineTo(230, 640); g.lineTo(-230, 640); g.closePath();
  const ag = g.createLinearGradient(0, 220, 0, 560); ag.addColorStop(0, '#2c4a73'); ag.addColorStop(0.5, '#1c3557'); ag.addColorStop(1, '#0f2036');
  g.fillStyle = ag; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // plate scales on shoulders
  g.save(); g.clip(); g.strokeStyle = rgba(PAL.goldLight, 0.55); g.lineWidth = 3;
  for (let ry = 290; ry < 560; ry += 26) for (let rx = -240; rx < 250; rx += 34) { g.beginPath(); g.arc(rx + ((ry / 26) | 0) % 2 * 17, ry, 17, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); }
  g.restore();
  // medallion clasp at neck
  g.beginPath(); g.ellipse(0, 262, 46, 34, 0, 0, 7); g.fillStyle = PAL.gold; g.fill(); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke();
  g.beginPath(); g.ellipse(0, 262, 22, 17, 0, 0, 7); g.fillStyle = PAL.turq; g.fill(); g.lineWidth = 2; g.stroke();
  g.beginPath(); g.ellipse(-6, 257, 6, 5, 0, 0, 7); g.fillStyle = '#d8fff8'; g.fill();
  // fur collar (simurgh-gray fur mantle across shoulders, Persian hero look)
  g.beginPath();
  g.moveTo(-190, 330); g.quadraticCurveTo(-210, 270, -150, 255); g.quadraticCurveTo(-60, 225, 0, 232); g.quadraticCurveTo(60, 225, 150, 255); g.quadraticCurveTo(210, 270, 190, 330);
  g.quadraticCurveTo(120, 300, 60, 318); g.quadraticCurveTo(0, 292, -60, 318); g.quadraticCurveTo(-120, 300, -190, 330); g.closePath();
  g.fillStyle = '#d9d2c4'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  g.strokeStyle = rgba('#6a6254', 0.55); g.lineWidth = 2.5;
  for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(i * 32, 250 + Math.abs(i) * 6); g.quadraticCurveTo(i * 30 - 6, 285, i * 28, 312); g.stroke(); }

  // --- neck ---
  g.beginPath(); g.moveTo(-62, 150); g.lineTo(-70, 250); g.lineTo(70, 250); g.lineTo(62, 150); g.closePath(); g.fillStyle = SKIN_SH; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();

  // --- back hair (black mass to shoulders) ---
  g.beginPath();
  g.moveTo(-130, -120); g.quadraticCurveTo(-190, -60, -170, 80); g.quadraticCurveTo(-160, 180, -110, 230); g.quadraticCurveTo(-60, 200, 0, 205);
  g.quadraticCurveTo(60, 200, 110, 230); g.quadraticCurveTo(160, 180, 170, 80); g.quadraticCurveTo(190, -60, 130, -120); g.closePath();
  g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();

  // --- face ---
  g.beginPath();
  g.moveTo(-118, -90); g.bezierCurveTo(-130, -10, -122, 60, -96, 122); g.bezierCurveTo(-70, 168, -30, 185, 0, 186); g.bezierCurveTo(30, 185, 70, 168, 96, 122); g.bezierCurveTo(122, 60, 130, -10, 118, -90); g.bezierCurveTo(100, -170, 40, -190, 0, -190); g.bezierCurveTo(-40, -190, -100, -170, -118, -90); g.closePath();
  const fg = g.createLinearGradient(-120, -150, 110, 180); fg.addColorStop(0, SKIN_HI); fg.addColorStop(0.5, SKIN); fg.addColorStop(1, SKIN_SH);
  g.fillStyle = fg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // cheeks blush
  g.save(); g.globalAlpha = 0.18; g.fillStyle = '#c2573f'; g.beginPath(); g.ellipse(-70, 40, 34, 22, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(70, 40, 34, 22, 0, 0, 7); g.fill(); g.restore();
  // forehead lines
  g.strokeStyle = rgba(PAL.ink, 0.35); g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(-58, -112); g.quadraticCurveTo(0, -122, 58, -112); g.stroke();
  g.beginPath(); g.moveTo(-46, -96); g.quadraticCurveTo(0, -104, 46, -96); g.stroke();

  // --- ears ---
  for (const sd of [-1, 1]) {
    g.beginPath(); g.ellipse(sd * 124, -4, 22, 40, sd * 0.12, 0, 7); g.fillStyle = SKIN; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.ellipse(sd * 124, -2, 9, 22, sd * 0.1, 0, 7); g.strokeStyle = rgba(PAL.ink, 0.5); g.lineWidth = 2.4; g.stroke();
  }
  // gold earring (left ear)
  g.beginPath(); g.arc(-128, 42, 15, 0, 7); g.lineWidth = 5; g.strokeStyle = PAL.gold; g.stroke();
  g.beginPath(); g.arc(-128, 42, 15, 0, 7); g.lineWidth = 1.6; g.strokeStyle = PAL.goldDeep; g.stroke();

  // --- side locks (front hair) ---
  for (const sd of [-1, 1]) {
    g.beginPath();
    g.moveTo(sd * 50, -168); g.bezierCurveTo(sd * 118, -160, sd * 150, -90, sd * 142, 10); g.bezierCurveTo(sd * 150, 90, sd * 128, 160, sd * 100, 190);
    g.bezierCurveTo(sd * 118, 120, sd * 112, 60, sd * 106, 0); g.bezierCurveTo(sd * 108, -70, sd * 90, -130, sd * 44, -150); g.closePath();
    g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.lineJoin = 'round'; g.stroke();
    g.beginPath(); g.moveTo(sd * 96, -80); g.quadraticCurveTo(sd * 122, 10, sd * 102, 120); g.strokeStyle = rgba(HAIR_HI, 0.85); g.lineWidth = 5; g.stroke();
  }
  // top hair cap
  g.beginPath(); g.moveTo(-120, -96); g.bezierCurveTo(-110, -170, -50, -205, 0, -205); g.bezierCurveTo(50, -205, 110, -170, 120, -96); g.bezierCurveTo(80, -140, 40, -150, 0, -150); g.bezierCurveTo(-40, -150, -80, -140, -120, -96); g.closePath();
  g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();

  // --- eyebrows ---
  const browAng = { stern: 0.0, furious: 0.32, calm: -0.05, sorrow: -0.28, shock: -0.22 }[mood] ?? 0;
  const browUp = { stern: 0, furious: 6, calm: -4, sorrow: 10, shock: 16 }[mood] ?? 0;
  for (const sd of [-1, 1]) {
    g.save(); g.translate(sd * 54, -84 - browUp); g.rotate(sd * (0.20 + browAng));
    g.beginPath(); g.moveTo(-44 * sd, 10); g.quadraticCurveTo(-10 * sd, -16, 40 * sd, -4); g.quadraticCurveTo(10 * sd, 6, -40 * sd, 24); g.closePath();
    g.fillStyle = HAIR; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAL.ink; g.stroke();
    g.restore();
  }

  // --- eyes ---
  const eyeOpen = { stern: 0.72, furious: 0.78, calm: 0.62, sorrow: 0.5, shock: 1.0 }[mood] ?? 0.72;
  for (const sd of [-1, 1]) {
    const ex = sd * 52, ey = -34;
    g.save(); g.translate(ex, ey);
    // sclera almond
    g.beginPath(); g.moveTo(-32, 2); g.quadraticCurveTo(0, -24 * eyeOpen, 32, 2); g.quadraticCurveTo(0, 20 * eyeOpen, -32, 2); g.closePath();
    g.fillStyle = '#f8f1e4'; g.fill();
    g.save(); g.clip();
    g.beginPath(); g.arc(sd * -4, 0, 13, 0, 7); g.fillStyle = '#3a2414'; g.fill();
    g.beginPath(); g.arc(sd * -4, 0, 7, 0, 7); g.fillStyle = '#0c0705'; g.fill();
    g.beginPath(); g.arc(sd * -4 - 4, -4, 3.4, 0, 7); g.fillStyle = '#fff'; g.fill();
    g.restore();
    // lids
    g.beginPath(); g.moveTo(-34, 3); g.quadraticCurveTo(0, -26 * (eyeOpen + 0.12), 34, 2); g.lineWidth = 5; g.strokeStyle = PAL.ink; g.lineCap = 'round'; g.stroke();
    g.beginPath(); g.moveTo(-28, 6); g.quadraticCurveTo(0, 21 * eyeOpen, 28, 6); g.lineWidth = 2.6; g.strokeStyle = rgba(PAL.ink, 0.6); g.stroke();
    // crow's feet
    g.lineWidth = 2.2; g.strokeStyle = rgba(PAL.ink, 0.45);
    g.beginPath(); g.moveTo(sd * 36, -2); g.lineTo(sd * 50, -8); g.moveTo(sd * 36, 4); g.lineTo(sd * 50, 8); g.stroke();
    // under-eye bag
    g.beginPath(); g.moveTo(-22, 24); g.quadraticCurveTo(0, 34, 24, 22); g.lineWidth = 2.2; g.strokeStyle = rgba(PAL.ink, 0.3); g.stroke();
    // tears
    if (tears > 0) {
      g.globalAlpha = tears;
      g.beginPath(); g.moveTo(sd * 6, 14); g.bezierCurveTo(sd * 6 + 12, 34, sd * 6 + 10, 56, sd * 6, 62); g.bezierCurveTo(sd * 6 - 10, 56, sd * 6 - 8, 34, sd * 6, 14); g.closePath();
      g.fillStyle = 'rgba(190,230,247,0.92)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#5f97b5'; g.stroke();
      g.beginPath(); g.arc(sd * 6 - 3, 42, 2.6, 0, 7); g.fillStyle = '#fff'; g.fill();
      g.globalAlpha = 1;
    }
    g.restore();
  }

  // --- nose ---
  g.strokeStyle = PAL.ink; g.lineWidth = 3.4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-8, -48); g.bezierCurveTo(-14, -20, -22, 10, -20, 26); g.stroke();
  g.beginPath(); g.moveTo(-20, 26); g.quadraticCurveTo(-8, 42, 12, 30); g.quadraticCurveTo(20, 16, 14, -4); g.stroke();
  g.beginPath(); g.moveTo(-12, 34); g.quadraticCurveTo(-4, 30, -2, 38); g.stroke();
  g.beginPath(); g.moveTo(12, 34); g.quadraticCurveTo(6, 30, 4, 38); g.stroke();
  g.fillStyle = rgba(SKIN_HI, 0.7); g.beginPath(); g.ellipse(-4, -12, 6, 18, 0.08, 0, 7); g.fill();

  // --- cheekbones / age lines ---
  g.lineWidth = 2.6; g.strokeStyle = rgba(PAL.ink, 0.38);
  g.beginPath(); g.moveTo(-98, 20); g.quadraticCurveTo(-84, 58, -62, 80); g.stroke();
  g.beginPath(); g.moveTo(98, 20); g.quadraticCurveTo(84, 58, 62, 80); g.stroke();

  // --- beard ---
  const mouthOpen = mood === 'furious' ? 1 : mood === 'shock' ? 0.7 : 0;
  g.beginPath();
  g.moveTo(-112, 34); g.bezierCurveTo(-128, 80, -120, 150, -84, 210); g.bezierCurveTo(-60, 270, -30, 330, 0, 342);
  g.bezierCurveTo(30, 330, 60, 270, 84, 210); g.bezierCurveTo(120, 150, 128, 80, 112, 34);
  g.bezierCurveTo(96, 62, 70, 84, 50, 86); g.bezierCurveTo(26, 88, 12, 78, 0, 78); g.bezierCurveTo(-12, 78, -26, 88, -50, 86); g.bezierCurveTo(-70, 84, -96, 62, -112, 34);
  g.closePath();
  const bg = g.createLinearGradient(-100, 40, 90, 330); bg.addColorStop(0, BEARD_HI); bg.addColorStop(0.45, BEARD); bg.addColorStop(1, '#0c0c12');
  g.fillStyle = bg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // beard strands
  g.save(); g.clip(); g.strokeStyle = rgba('#5b6274', 0.5); g.lineWidth = 2.6;
  for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(i * 14, 80); g.quadraticCurveTo(i * 16 - Math.sign(i || 1) * 8, 180, i * 9, 320 - Math.abs(i) * 14); g.stroke(); }
  g.restore();
  // mustache (wings curling up at tips)
  for (const sd of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, 70); g.bezierCurveTo(sd * 30, 60, sd * 70, 74, sd * 108, 52); g.bezierCurveTo(sd * 120, 58, sd * 122, 74, sd * 104, 80);
    g.bezierCurveTo(sd * 70, 100, sd * 30, 100, 0, 90); g.closePath();
    g.fillStyle = BEARD_HI; g.fill(); g.lineWidth = 3.6; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.moveTo(sd * 20, 78); g.quadraticCurveTo(sd * 60, 74, sd * 100, 66); g.strokeStyle = rgba('#7a8398', 0.6); g.lineWidth = 2.4; g.stroke();
  }
  // mouth
  if (mouthOpen > 0) {
    g.beginPath(); g.moveTo(-34, 96); g.quadraticCurveTo(0, 88, 34, 96); g.quadraticCurveTo(24, 96 + 26 * mouthOpen, 0, 96 + 30 * mouthOpen); g.quadraticCurveTo(-24, 96 + 26 * mouthOpen, -34, 96); g.closePath();
    g.fillStyle = '#3a0f0c'; g.fill(); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.moveTo(-20, 96 + 6 * mouthOpen); g.lineTo(20, 96 + 6 * mouthOpen); g.lineTo(22, 96 + 13 * mouthOpen); g.lineTo(-22, 96 + 13 * mouthOpen); g.closePath(); g.fillStyle = '#f4ead6'; g.fill();
  } else {
    g.beginPath(); g.moveTo(-22, 98); g.quadraticCurveTo(0, mood === 'sorrow' ? 92 : 104, 22, 98); g.lineWidth = 3.4; g.strokeStyle = '#5a2a1e'; g.stroke();
  }

  // --- crown ---
  if (crown) drawSamCrown(g, 0, -150, 1);

  // rim light
  if (glowA > 0) {
    g.globalCompositeOperation = 'lighter';
    const rg = g.createLinearGradient(-140, 0, 140, 0);
    rg.addColorStop(0, rgba('#8fe8ff', glowA * 0.35)); rg.addColorStop(0.2, rgba('#8fe8ff', 0)); rg.addColorStop(0.8, rgba('#8fe8ff', 0)); rg.addColorStop(1, rgba('#8fe8ff', glowA * 0.35));
    g.fillStyle = rg; g.beginPath(); g.ellipse(0, -20, 150, 220, 0, 0, 7); g.fill();
  }
  g.restore(); g.restore();
}

export function drawSamCrown(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  // band
  g.beginPath(); g.moveTo(-126, 36); g.quadraticCurveTo(0, 10, 126, 36); g.lineTo(132, 76); g.quadraticCurveTo(0, 50, -132, 76); g.closePath();
  const bg = g.createLinearGradient(-130, 30, 130, 80); bg.addColorStop(0, '#8f5f17'); bg.addColorStop(0.25, '#f7dc82'); bg.addColorStop(0.5, '#c9922c'); bg.addColorStop(0.75, '#fbeaa6'); bg.addColorStop(1, '#8f5f17');
  g.fillStyle = bg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // jewels on band
  for (const [jx, jy, jc] of [[0, 52, PAL.crimson], [-60, 44, PAL.turq], [60, 44, PAL.turq], [-104, 58, PAL.crimson], [104, 58, PAL.crimson]]) {
    g.beginPath(); g.ellipse(jx, jy, 13, 10, 0, 0, 7); g.fillStyle = jc; g.fill(); g.lineWidth = 2.2; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.ellipse(jx - 4, jy - 3, 4, 3, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
  }
  // dome (Kayanid cap)
  g.beginPath(); g.moveTo(-100, 30); g.bezierCurveTo(-96, -40, -50, -84, 0, -92); g.bezierCurveTo(50, -84, 96, -40, 100, 30); g.quadraticCurveTo(0, 6, -100, 30); g.closePath();
  const dg = g.createLinearGradient(0, -90, 0, 30); dg.addColorStop(0, '#2f4f80'); dg.addColorStop(1, '#152843');
  g.fillStyle = dg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // dome gold ribs
  g.strokeStyle = rgba(PAL.goldLight, 0.8); g.lineWidth = 2.6;
  for (const rx of [-60, -30, 0, 30, 60]) { g.beginPath(); g.moveTo(rx, -78 + Math.abs(rx) * 0.5); g.quadraticCurveTo(rx * 1.15, -30, rx * 1.05, 14); g.stroke(); }
  // winged gold finial: crescent + 3 plumes
  g.save(); g.translate(0, -92);
  // plumes
  for (const [ang, L, col] of [[-0.55, 86, PAL.goldLight], [-0.2, 104, PAL.turqLight], [0.14, 104, PAL.goldLight], [0.5, 86, PAL.turqLight]]) {
    g.save(); g.rotate(ang);
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-16, -L * 0.4, -10, -L * 0.8, 0, -L); g.bezierCurveTo(12, -L * 0.8, 16, -L * 0.4, 0, 0); g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.moveTo(0, -6); g.lineTo(0, -L + 8); g.strokeStyle = rgba(PAL.ink, 0.45); g.lineWidth = 2; g.stroke();
    g.restore();
  }
  // crescent
  g.beginPath(); g.arc(0, 4, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.arc(0, -2, 16, 0.85 * Math.PI, 0.15 * Math.PI, true); g.closePath();
  g.fillStyle = PAL.gold; g.fill(); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke();
  g.beginPath(); g.arc(0, -8, 9, 0, 7); g.fillStyle = PAL.goldLight; g.fill(); g.strokeStyle = PAL.ink; g.lineWidth = 2.5; g.stroke();
  g.restore();
  g.restore();
}

// ============ SAM — back view (anchor: head center) ============
export function drawSamBack(g, opt = {}) {
  const { x = 0, y = 0, s = 1, crown = true, headTurn = 0, alpha = 1 } = opt;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha;
  // shoulders / mantle (back)
  g.beginPath();
  g.moveTo(-250, 480); g.quadraticCurveTo(-270, 290, -180, 240); g.quadraticCurveTo(-90, 190, 0, 196); g.quadraticCurveTo(90, 190, 180, 240); g.quadraticCurveTo(270, 290, 250, 480);
  g.lineTo(250, 700); g.lineTo(-250, 700); g.closePath();
  const ag = g.createLinearGradient(0, 220, 0, 600); ag.addColorStop(0, '#2c4a73'); ag.addColorStop(0.5, '#1c3557'); ag.addColorStop(1, '#0f2036');
  g.fillStyle = ag; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  g.save(); g.clip(); g.strokeStyle = rgba(PAL.goldLight, 0.5); g.lineWidth = 3;
  for (let ry = 300; ry < 640; ry += 28) for (let rx = -260; rx < 270; rx += 36) { g.beginPath(); g.arc(rx + ((ry / 28) | 0) % 2 * 18, ry, 18, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); }
  g.restore();
  // fur collar back
  g.beginPath();
  g.moveTo(-200, 330); g.quadraticCurveTo(-220, 268, -150, 250); g.quadraticCurveTo(-60, 218, 0, 224); g.quadraticCurveTo(60, 218, 150, 250); g.quadraticCurveTo(220, 268, 200, 330);
  g.quadraticCurveTo(120, 296, 60, 316); g.quadraticCurveTo(0, 290, -60, 316); g.quadraticCurveTo(-120, 296, -200, 330); g.closePath();
  g.fillStyle = '#d9d2c4'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  g.strokeStyle = rgba('#6a6254', 0.55); g.lineWidth = 2.5;
  for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(i * 33, 246 + Math.abs(i) * 6); g.quadraticCurveTo(i * 31 - 6, 284, i * 29, 310); g.stroke(); }
  // head back: hair mass
  g.save(); g.translate(headTurn * 40, 0);
  g.beginPath(); g.moveTo(-132, -40); g.bezierCurveTo(-150, -150, -80, -215, 0, -215); g.bezierCurveTo(80, -215, 150, -150, 132, -40); g.bezierCurveTo(150, 80, 130, 170, 100, 230); g.quadraticCurveTo(0, 200, -100, 230); g.bezierCurveTo(-130, 170, -150, 80, -132, -40); g.closePath();
  g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  g.strokeStyle = rgba(HAIR_HI, 0.8); g.lineWidth = 5;
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 24, -180 + Math.abs(i) * 22); g.quadraticCurveTo(i * 40, -60, i * 30, 160); g.stroke(); }
  // ear peek when turning
  if (Math.abs(headTurn) > 0.15) {
    const sd = Math.sign(headTurn);
    g.beginPath(); g.ellipse(sd * 130, 0, 22, 40, 0, 0, 7); g.fillStyle = SKIN; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  }
  if (crown) { g.save(); g.translate(0, -6); g.scale(1.05, 1.05); drawSamCrown(g, 0, -176, 1); g.restore(); }
  // hair tail below crown
  g.beginPath(); g.moveTo(-110, 60); g.bezierCurveTo(-120, 150, -90, 220, -70, 250); g.bezierCurveTo(-40, 210, -20, 150, -30, 90); g.closePath(); g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  g.beginPath(); g.moveTo(110, 60); g.bezierCurveTo(120, 150, 90, 220, 70, 250); g.bezierCurveTo(40, 210, 20, 150, 30, 90); g.closePath(); g.fillStyle = HAIR; g.fill(); g.stroke();
  g.restore();
  g.restore();
}

// ============ SAM — profile facing LEFT (anchor: face center) ============
export function drawSamProfile(g, opt = {}) {
  const { x = 0, y = 0, s = 1, mood = 'stern', crown = true, tears = 0, alpha = 1 } = opt;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha;
  // shoulders
  g.beginPath(); g.moveTo(-120, 250); g.quadraticCurveTo(40, 190, 190, 230); g.quadraticCurveTo(260, 280, 280, 500); g.lineTo(-190, 500); g.quadraticCurveTo(-170, 320, -120, 250); g.closePath();
  g.fillStyle = '#1c3557'; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // fur collar
  g.beginPath(); g.moveTo(-110, 262); g.quadraticCurveTo(30, 210, 180, 250); g.quadraticCurveTo(120, 300, 40, 296); g.quadraticCurveTo(-40, 320, -110, 262); g.closePath();
  g.fillStyle = '#d9d2c4'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  // neck
  g.beginPath(); g.moveTo(-20, 130); g.lineTo(-36, 262); g.lineTo(70, 250); g.lineTo(60, 120); g.closePath(); g.fillStyle = SKIN_SH; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  // back hair
  g.beginPath(); g.moveTo(20, -190); g.bezierCurveTo(150, -190, 190, -60, 172, 80); g.bezierCurveTo(164, 170, 130, 220, 90, 250); g.bezierCurveTo(60, 200, 30, 140, 10, 60); g.closePath();
  g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // face profile (looking left): x negative = front
  g.beginPath();
  g.moveTo(-30, -186); // top forehead
  g.bezierCurveTo(-86, -170, -112, -100, -108, -50); // forehead
  g.bezierCurveTo(-108, -34, -118, -20, -148, 12); // nose bridge to tip
  g.bezierCurveTo(-156, 24, -150, 36, -132, 34); // under nose
  g.bezierCurveTo(-118, 34, -116, 46, -124, 58); // upper lip
  g.bezierCurveTo(-112, 66, -112, 80, -124, 92); // lower lip
  g.bezierCurveTo(-100, 120, -70, 140, -40, 136); // chin under beard fade
  g.lineTo(30, 150); g.bezierCurveTo(96, 140, 112, 60, 108, -30); g.bezierCurveTo(106, -120, 60, -186, -30, -186); g.closePath();
  const fg = g.createLinearGradient(-140, 0, 100, 0); fg.addColorStop(0, SKIN_HI); fg.addColorStop(0.6, SKIN); fg.addColorStop(1, SKIN_SH);
  g.fillStyle = fg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // ear
  g.beginPath(); g.ellipse(36, -4, 22, 40, -0.1, 0, 7); g.fillStyle = SKIN; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  g.beginPath(); g.arc(42, 44, 15, 0, 7); g.lineWidth = 5; g.strokeStyle = PAL.gold; g.stroke();
  // hair cap + sideburn
  g.beginPath(); g.moveTo(-70, -150); g.bezierCurveTo(-40, -200, 60, -220, 130, -180); g.bezierCurveTo(190, -120, 180, 0, 160, 90); g.bezierCurveTo(150, 170, 110, 230, 80, 250); g.bezierCurveTo(66, 190, 40, 150, 40, 70); g.bezierCurveTo(42, 10, 30, -40, 0, -80); g.bezierCurveTo(-24, -110, -56, -120, -70, -150); g.closePath();
  g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // sideburn front lock
  g.beginPath(); g.moveTo(-60, -120); g.bezierCurveTo(-40, -40, -30, 30, -44, 86); g.bezierCurveTo(-10, 50, 16, 0, 14, -60); g.bezierCurveTo(6, -100, -30, -130, -60, -120); g.closePath(); g.fillStyle = HAIR; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // eye (profile): at (-62,-34)
  g.save(); g.translate(-64, -34);
  g.beginPath(); g.moveTo(-26, 0); g.quadraticCurveTo(-4, -20, 24, -4); g.quadraticCurveTo(0, 14, -26, 0); g.closePath(); g.fillStyle = '#f8f1e4'; g.fill();
  g.save(); g.clip(); g.beginPath(); g.arc(-10, -2, 12, 0, 7); g.fillStyle = '#3a2414'; g.fill(); g.beginPath(); g.arc(-10, -2, 6, 0, 7); g.fillStyle = '#0c0705'; g.fill(); g.beginPath(); g.arc(-14, -6, 3, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
  g.beginPath(); g.moveTo(-30, 2); g.quadraticCurveTo(-4, -24, 28, -6); g.lineWidth = 5; g.strokeStyle = PAL.ink; g.lineCap = 'round'; g.stroke();
  g.beginPath(); g.moveTo(-24, 2); g.quadraticCurveTo(0, 14, 22, -2); g.lineWidth = 2.4; g.strokeStyle = rgba(PAL.ink, 0.55); g.stroke();
  if (tears > 0) { g.globalAlpha = tears; g.beginPath(); g.moveTo(-14, 10); g.bezierCurveTo(0, 34, -2, 56, -12, 62); g.bezierCurveTo(-22, 56, -22, 34, -14, 10); g.closePath(); g.fillStyle = 'rgba(190,230,247,0.92)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#5f97b5'; g.stroke(); g.globalAlpha = 1; }
  g.restore();
  // eyebrow
  g.save(); g.translate(-66, -78); g.rotate(mood === 'furious' ? 0.25 : mood === 'sorrow' ? -0.22 : 0.06);
  g.beginPath(); g.moveTo(-42, 6); g.quadraticCurveTo(-10, -12, 36, -2); g.quadraticCurveTo(0, 10, -40, 22); g.closePath(); g.fillStyle = HAIR; g.fill(); g.lineWidth = 2.5; g.strokeStyle = PAL.ink; g.stroke();
  g.restore();
  // nostril + nasolabial
  g.beginPath(); g.moveTo(-136, 26); g.quadraticCurveTo(-128, 30, -124, 22); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke();
  g.beginPath(); g.moveTo(-102, 30); g.quadraticCurveTo(-96, 60, -100, 80); g.lineWidth = 2.4; g.strokeStyle = rgba(PAL.ink, 0.4); g.stroke();
  // beard sweeping forward-down
  g.beginPath();
  g.moveTo(-110, 52); g.bezierCurveTo(-142, 80, -150, 150, -128, 220); g.bezierCurveTo(-108, 290, -60, 330, -16, 330);
  g.bezierCurveTo(26, 300, 60, 240, 70, 160); g.bezierCurveTo(60, 130, 40, 140, 24, 150);
  g.bezierCurveTo(0, 150, -30, 150, -60, 128); g.bezierCurveTo(-86, 110, -102, 82, -110, 52); g.closePath();
  g.fillStyle = BEARD; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  g.save(); g.clip(); g.strokeStyle = rgba('#5b6274', 0.5); g.lineWidth = 2.6;
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(-70 + i * 16, 120); g.quadraticCurveTo(-90 + i * 14, 220, -64 + i * 12, 320); g.stroke(); }
  g.restore();
  // mustache
  g.beginPath(); g.moveTo(-128, 56); g.bezierCurveTo(-100, 46, -60, 70, -20, 60); g.bezierCurveTo(0, 58, 14, 68, 10, 84); g.bezierCurveTo(-20, 104, -80, 100, -118, 82); g.closePath();
  g.fillStyle = BEARD_HI; g.fill(); g.lineWidth = 3.6; g.strokeStyle = PAL.ink; g.stroke();
  // crown
  if (crown) { g.save(); g.translate(16, -158); g.rotate(0.04); drawSamCrown(g, 0, 0, 1); g.restore(); }
  g.restore();
}

// ============ ZAL — baby (anchor: head center) ============
export function drawZalBaby(g, opt = {}) {
  const { x = 0, y = 0, s = 1, eyes = 'closed', hairBlow = 0, swaddle = true, alpha = 1, hairLen = 1 } = opt;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha;
  // swaddle bundle: teardrop below head
  if (swaddle) {
    g.beginPath();
    g.moveTo(-118, 30); g.bezierCurveTo(-190, 80, -170, 250, -80, 330); g.bezierCurveTo(-30, 366, 40, 366, 86, 330); g.bezierCurveTo(180, 250, 190, 80, 118, 30); g.closePath();
    const sg = g.createLinearGradient(-150, 60, 150, 340); sg.addColorStop(0, '#fbf3df'); sg.addColorStop(0.5, '#ead9b4'); sg.addColorStop(1, '#c9b285');
    g.fillStyle = sg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
    // folds
    g.save(); g.clip(); g.strokeStyle = rgba(PAL.ink, 0.35); g.lineWidth = 3;
    for (const [a, b, c, d] of [[-110, 120, -60, 320], [110, 120, 60, 320], [-40, 150, -10, 360], [50, 150, 20, 360], [-140, 220, -40, 250], [140, 220, 40, 250]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 + 14, (b + d) / 2, c, d); g.stroke(); }
    g.restore();
    // gold trim band with dots (Persian tiraz)
    g.beginPath(); g.moveTo(-150, 150); g.quadraticCurveTo(0, 186, 150, 150); g.lineWidth = 16; g.strokeStyle = '#c9932d'; g.stroke();
    g.lineWidth = 4; g.strokeStyle = PAL.ink; g.beginPath(); g.moveTo(-150, 142); g.quadraticCurveTo(0, 178, 150, 142); g.stroke(); g.beginPath(); g.moveTo(-150, 158); g.quadraticCurveTo(0, 194, 150, 158); g.stroke();
    g.fillStyle = '#a3201c'; for (let i = -5; i <= 5; i++) { g.beginPath(); g.arc(i * 26, 160 - Math.abs(i) * 0.5 + (0) , 5, 0, 7); g.fill(); }
  }
  // head
  g.beginPath(); g.ellipse(0, 0, 78, 74, 0, 0, 7);
  const hg = g.createRadialGradient(-20, -24, 10, 0, 0, 90); hg.addColorStop(0, '#fbe3cf'); hg.addColorStop(1, '#e2b391');
  g.fillStyle = hg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  // ears
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 76, 6, 14, 20, sd * 0.15, 0, 7); g.fillStyle = '#efc7a8'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke(); }
  // cheeks
  g.save(); g.globalAlpha = 0.32; g.fillStyle = '#e07a5f'; g.beginPath(); g.ellipse(-42, 24, 22, 15, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(42, 24, 22, 15, 0, 0, 7); g.fill(); g.restore();
  // WHITE HAIR — spiky snow locks around crown & sides
  const drawLocks = (front) => {
    const r = rng(11);
    const n = front ? 17 : 11;
    for (let i = 0; i < n; i++) {
      const a = front ? lerp(-Math.PI * 1.12, Math.PI * 0.12, i / (n - 1)) : lerp(-Math.PI * 0.98, -Math.PI * 0.02, i / (n - 1));
      const baseR = 70;
      const bx = Math.cos(a) * baseR * 0.92, by = Math.sin(a) * baseR * 0.9 - 4;
      const L = (front ? 46 + r() * 40 : 36 + r() * 26) * hairLen;
      const bend = (r() - 0.5) * 0.9 + hairBlow * 0.5 * (front ? -1 : -0.3);
      const dir = a + bend * 0.35 + hairBlow * 0.25 * Math.sign(Math.cos(a) || 1);
      const tipX = bx + Math.cos(dir) * L, tipY = by + Math.sin(dir) * L * 0.85 - 6;
      const nx = -Math.sin(dir), ny = Math.cos(dir);
      const bw = front ? 15 + r() * 6 : 12;
      g.beginPath(); g.moveTo(bx + nx * bw, by + ny * bw);
      g.quadraticCurveTo(bx + Math.cos(dir) * L * 0.55 + nx * bw * 1.2, by + Math.sin(dir) * L * 0.55 + ny * bw * 1.2, tipX, tipY);
      g.quadraticCurveTo(bx + Math.cos(dir) * L * 0.5 - nx * bw * 0.8, by + Math.sin(dir) * L * 0.5 - ny * bw * 0.8, bx - nx * bw, by - ny * bw);
      g.closePath();
      const lg = g.createLinearGradient(bx, by, tipX, tipY); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.7, '#eef4fa'); lg.addColorStop(1, '#c9d9ea');
      g.fillStyle = lg; g.fill(); g.lineWidth = 3.4; g.strokeStyle = '#243040'; g.lineJoin = 'round'; g.stroke();
    }
  };
  if (hairBlow !== 0) drawLocks(false);
  drawLocks(true);
  // hairline cap tuft (white)
  g.beginPath(); g.ellipse(-6, -56, 40, 20, -0.1, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(0, -44, -6, -56); g.closePath(); g.fillStyle = '#f7fbff'; g.fill(); g.lineWidth = 3.4; g.strokeStyle = '#243040'; g.stroke();
  // brows (faint white)
  g.strokeStyle = '#93a3b6'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-46, -16); g.quadraticCurveTo(-34, -24, -18, -18); g.stroke();
  g.beginPath(); g.moveTo(18, -18); g.quadraticCurveTo(34, -24, 46, -16); g.stroke();
  // eyes
  if (eyes === 'closed') {
    g.strokeStyle = PAL.ink; g.lineWidth = 4.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-46, 0); g.quadraticCurveTo(-30, 14, -14, 0); g.stroke();
    g.beginPath(); g.moveTo(14, 0); g.quadraticCurveTo(30, 14, 46, 0); g.stroke();
    g.lineWidth = 2.4; g.beginPath(); g.moveTo(-48, -2); g.lineTo(-54, -8); g.moveTo(48, -2); g.lineTo(54, -8); g.stroke();
  } else {
    const open = eyes === 'wide' ? 1.15 : 1;
    for (const sd of [-1, 1]) {
      g.beginPath(); g.ellipse(sd * 30, 2, 17, 15 * open, 0, 0, 7); g.fillStyle = '#fbf5ea'; g.fill();
      g.save(); g.clip();
      g.beginPath(); g.arc(sd * 28, 4, 12 * Math.min(open, 1.05), 0, 7); g.fillStyle = '#27405c'; g.fill();
      g.beginPath(); g.arc(sd * 28, 4, 7, 0, 7); g.fillStyle = '#0a0f16'; g.fill();
      g.beginPath(); g.arc(sd * 28 - 5, 0, 3.6, 0, 7); g.fillStyle = '#fff'; g.fill();
      g.restore();
      g.beginPath(); g.ellipse(sd * 30, 2, 17, 15 * open, 0, 0, 7); g.lineWidth = 3.4; g.strokeStyle = PAL.ink; g.stroke();
      g.beginPath(); g.moveTo(sd * 30 - 18, 2 - 12 * open); g.quadraticCurveTo(sd * 30, 2 - 20 * open, sd * 30 + 18, 2 - 12 * open); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
    }
  }
  // nose
  g.strokeStyle = PAL.ink; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-8, 10); g.quadraticCurveTo(-12, 26, -4, 30); g.quadraticCurveTo(4, 34, 12, 28); g.stroke();
  g.beginPath(); g.moveTo(2, 14); g.quadraticCurveTo(8, 20, 10, 26); g.lineWidth = 2.6; g.stroke();
  // mouth
  if (eyes === 'wide') { g.beginPath(); g.ellipse(0, 44, 9, 7, 0, 0, 7); g.fillStyle = '#7a2a22'; g.fill(); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke(); }
  else { g.beginPath(); g.moveTo(-10, 44); g.quadraticCurveTo(0, 50, 10, 44); g.lineWidth = 3.6; g.strokeStyle = '#7a3a2a'; g.stroke(); }
  g.restore();
}

// ============ ZAL — youth (anchor: face center) ============
export function drawZalYouth(g, opt = {}) {
  const { x = 0, y = 0, s = 1, mood = 'calm', alpha = 1, hairBlow = 0, tunic = true } = opt;
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha;
  // torso: gold/cream tunic with teal sash & small royal collar
  if (tunic) {
    g.beginPath(); g.moveTo(-40, 130); g.quadraticCurveTo(-130, 150, -160, 230); g.quadraticCurveTo(-180, 330, -160, 460); g.lineTo(160, 460); g.quadraticCurveTo(180, 330, 160, 230); g.quadraticCurveTo(130, 150, 40, 130); g.closePath();
    const tg = g.createLinearGradient(-150, 140, 150, 440); tg.addColorStop(0, '#f6e6b8'); tg.addColorStop(0.5, '#e6c97c'); tg.addColorStop(1, '#b98f45');
    g.fillStyle = tg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
    // sash
    g.beginPath(); g.moveTo(-150, 300); g.quadraticCurveTo(0, 336, 150, 300); g.lineTo(150, 350); g.quadraticCurveTo(0, 386, -150, 350); g.closePath(); g.fillStyle = PAL.turq; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
    g.fillStyle = PAL.goldLight; for (let i = -4; i <= 4; i++) { g.beginPath(); g.ellipse(i * 32, 332 - Math.abs(i) * 1.5, 5, 6, 0, 0, 7); g.fill(); }
    // small collar clasp
    g.beginPath(); g.ellipse(0, 165, 26, 18, 0, 0, 7); g.fillStyle = PAL.gold; g.fill(); g.lineWidth = 3; g.strokeStyle = PAL.ink; g.stroke();
    g.beginPath(); g.ellipse(0, 165, 11, 8, 0, 0, 7); g.fillStyle = PAL.crimson; g.fill();
  }
  // neck
  g.beginPath(); g.moveTo(-26, 96); g.lineTo(-32, 150); g.lineTo(32, 150); g.lineTo(26, 96); g.closePath(); g.fillStyle = SKIN_SH; g.fill(); g.lineWidth = 3.5; g.strokeStyle = PAL.ink; g.stroke();
  // back white hair (to shoulders)
  g.beginPath(); g.moveTo(-80, -70); g.bezierCurveTo(-128, -30, -126, 60, -104, 130); g.quadraticCurveTo(-80, 110, -64, 120); g.lineTo(64, 120); g.quadraticCurveTo(80, 110, 104, 130); g.bezierCurveTo(126, 60, 128, -30, 80, -70); g.closePath();
  g.fillStyle = '#e9f1f9'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#1f2a38'; g.stroke();
  // face
  g.beginPath();
  g.moveTo(-74, -56); g.bezierCurveTo(-82, -6, -78, 40, -58, 76); g.bezierCurveTo(-40, 104, -18, 114, 0, 115); g.bezierCurveTo(18, 114, 40, 104, 58, 76); g.bezierCurveTo(78, 40, 82, -6, 74, -56); g.bezierCurveTo(62, -106, 26, -118, 0, -118); g.bezierCurveTo(-26, -118, -62, -106, -74, -56); g.closePath();
  const fg = g.createLinearGradient(-70, -100, 70, 110); fg.addColorStop(0, '#fbe3cf'); fg.addColorStop(0.5, '#f0cdaa'); fg.addColorStop(1, '#d8a883');
  g.fillStyle = fg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.stroke();
  g.save(); g.globalAlpha = 0.25; g.fillStyle = '#e07a5f'; g.beginPath(); g.ellipse(-44, 24, 20, 13, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(44, 24, 20, 13, 0, 0, 7); g.fill(); g.restore();
  // ears
  for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(sd * 78, 2, 13, 24, sd * 0.12, 0, 7); g.fillStyle = SKIN; g.fill(); g.lineWidth = 3.4; g.strokeStyle = PAL.ink; g.stroke(); }
  // brows (dark, expressive)
  const bAng = mood === 'sad' ? -0.28 : mood === 'determined' ? 0.18 : 0;
  for (const sd of [-1, 1]) {
    g.save(); g.translate(sd * 34, -42); g.rotate(sd * (0.12 + bAng));
    g.beginPath(); g.moveTo(-22 * sd, 5); g.quadraticCurveTo(-4 * sd, -9, 24 * sd, -3); g.quadraticCurveTo(4 * sd, 4, -20 * sd, 13); g.closePath(); g.fillStyle = '#2a2f38'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = PAL.ink; g.stroke();
    g.restore();
  }
  // eyes (large, dark, Persian miniature)
  const eo = mood === 'sad' ? 0.72 : 1;
  for (const sd of [-1, 1]) {
    g.save(); g.translate(sd * 34, -12);
    g.beginPath(); g.moveTo(-22, 0); g.quadraticCurveTo(0, -17 * eo, 22, 0); g.quadraticCurveTo(0, 15 * eo, -22, 0); g.closePath(); g.fillStyle = '#fbf5ea'; g.fill();
    g.save(); g.clip(); g.beginPath(); g.arc(0, -1, 10.5, 0, 7); g.fillStyle = '#22364f'; g.fill(); g.beginPath(); g.arc(0, -1, 6, 0, 7); g.fillStyle = '#0a0f16'; g.fill(); g.beginPath(); g.arc(-4, -4, 3.2, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
    g.beginPath(); g.moveTo(-24, 1); g.quadraticCurveTo(0, -20 * eo, 24, 0); g.lineWidth = 4.5; g.strokeStyle = PAL.ink; g.lineCap = 'round'; g.stroke();
    // kohl lash line
    g.beginPath(); g.moveTo(-24, 1); g.lineTo(-32, -4); g.lineWidth = 3.2; g.stroke();
    g.restore();
  }
  // nose
  g.strokeStyle = PAL.ink; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-6, -18); g.quadraticCurveTo(-12, 10, -8, 22); g.quadraticCurveTo(0, 30, 10, 22); g.stroke();
  g.beginPath(); g.moveTo(-4, 26); g.quadraticCurveTo(0, 23, 3, 26); g.lineWidth = 2.4; g.stroke();
  // mouth
  if (mood === 'sad') { g.beginPath(); g.moveTo(-14, 54); g.quadraticCurveTo(0, 46, 14, 54); } else { g.beginPath(); g.moveTo(-14, 50); g.quadraticCurveTo(0, 58, 14, 50); }
  g.lineWidth = 3.6; g.strokeStyle = '#7a3a2a'; g.stroke();
  g.beginPath(); g.moveTo(-8, 62); g.quadraticCurveTo(0, 66, 8, 62); g.lineWidth = 2.4; g.strokeStyle = rgba(PAL.ink, 0.4); g.stroke();
  // WHITE HAIR: fluffy locks on top and sides (wind-blown)
  const r = rng(5);
  for (let i = 0; i < 22; i++) {
    const a = lerp(-Math.PI * 1.1, Math.PI * 0.1, i / 21);
    const bx = Math.cos(a) * 66, by = Math.sin(a) * 60 - 10;
    const L = 40 + r() * 40;
    const dir = a + (r() - 0.5) * 0.5 + hairBlow * 0.35;
    const tx = bx + Math.cos(dir) * L, ty = by + Math.sin(dir) * L * 0.8 - 4;
    const nx = -Math.sin(dir), ny = Math.cos(dir), bw = 14 + r() * 6;
    g.beginPath(); g.moveTo(bx + nx * bw, by + ny * bw); g.quadraticCurveTo(bx + Math.cos(dir) * L * 0.5 + nx * bw, by + Math.sin(dir) * L * 0.5 + ny * bw, tx, ty); g.quadraticCurveTo(bx + Math.cos(dir) * L * 0.5 - nx * bw * 0.7, by + Math.sin(dir) * L * 0.5 - ny * bw * 0.7, bx - nx * bw, by - ny * bw); g.closePath();
    const lg = g.createLinearGradient(bx, by, tx, ty); lg.addColorStop(0, '#ffffff'); lg.addColorStop(0.75, '#eef4fa'); lg.addColorStop(1, '#c6d7e8');
    g.fillStyle = lg; g.fill(); g.lineWidth = 3.4; g.strokeStyle = '#1f2a38'; g.lineJoin = 'round'; g.stroke();
  }
  // fringe curls on forehead
  for (const [fx, fy, fl] of [[-44, -74, 30], [-18, -84, 26], [10, -86, 28], [36, -78, 28], [58, -62, 30], [-64, -54, 30]]) {
    g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + 8, fy + fl * 0.6, fx + (fx > 0 ? 16 : -16) + hairBlow * 6, fy + fl); g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#1f2a38'; g.stroke();
  }
  g.restore();
}

// ============ Giant talon gripping (scene 5) ============
export function drawTalon(g, x, y, s = 1, rot = 0, flip = 1, col = '#d9952f') {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * flip, s);
  g.beginPath(); g.moveTo(-10, -40); g.bezierCurveTo(40, -50, 90, -20, 96, 30); g.bezierCurveTo(80, 6, 50, -4, 10, 6); g.bezierCurveTo(40, 20, 70, 50, 60, 96); g.bezierCurveTo(40, 60, 20, 40, -10, 40); g.closePath();
  const tg = g.createLinearGradient(0, -40, 80, 80); tg.addColorStop(0, shade(col, 0.3)); tg.addColorStop(1, shade(col, -0.35));
  g.fillStyle = tg; g.fill(); g.lineWidth = 4; g.strokeStyle = PAL.ink; g.lineJoin = 'round'; g.stroke();
  g.beginPath(); g.moveTo(10, -8); g.quadraticCurveTo(60, -10, 86, 18); g.lineWidth = 2.6; g.strokeStyle = rgba(PAL.ink, 0.5); g.stroke();
  g.restore();
}

// ============ Horse silhouette (gallop, facing right) ============
export function drawHorse(g, opt = {}) {
  const { x = 0, y = 0, s = 1, gallop = 0, col = '#161a24', rim = '#f3d27c', rimA = 0.7, alpha = 1, rider = true } = opt;
  // local: body center (0,0), length ~ 420
  g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = alpha;
  const ph = gallop * Math.PI * 2;
  const leg = (hx, hy, a1, a2, l1, l2) => {
    const kx = hx + Math.sin(a1) * l1, ky = hy + Math.cos(a1) * l1;
    const fx = kx + Math.sin(a2) * l2, fy = ky + Math.cos(a2) * l2;
    g.beginPath(); g.moveTo(hx, hy); g.lineTo(kx, ky); g.lineTo(fx, fy); g.lineWidth = 26; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.stroke();
    g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + 16, fy + 8); g.lineWidth = 16; g.stroke();
  };
  g.strokeStyle = col; g.fillStyle = col;
  const bob = Math.sin(ph) * 14;
  g.save(); g.translate(0, bob);
  // tail
  g.beginPath(); g.moveTo(-190, -20); g.bezierCurveTo(-260, -40 - Math.sin(ph) * 20, -320, 10, -360, -30 + Math.sin(ph) * 24); g.bezierCurveTo(-300, 40, -250, 30, -190, 20); g.closePath(); g.fill();
  // legs (rotating phases)
  leg(-110, 50, 0.9 * Math.sin(ph), 0.9 * Math.sin(ph + 0.9) + 0.3, 70, 74);
  leg(-80, 50, 0.9 * Math.sin(ph + 2.4), 0.9 * Math.sin(ph + 3.2) + 0.2, 70, 74);
  leg(110, 50, 0.9 * Math.sin(ph + 3.0), 0.9 * Math.sin(ph + 3.9) + 0.25, 70, 74);
  leg(140, 50, 0.9 * Math.sin(ph + 1.2), 0.9 * Math.sin(ph + 2.0) + 0.2, 70, 74);
  // body
  g.beginPath(); g.ellipse(0, 0, 190, 84, 0, 0, 7); g.fill();
  // neck & head
  g.beginPath(); g.moveTo(110, -50); g.bezierCurveTo(160, -120, 200, -170, 250, -190); g.bezierCurveTo(300, -206, 330, -190, 336, -160); g.bezierCurveTo(300, -150, 280, -120, 250, -80); g.bezierCurveTo(220, -30, 190, 10, 150, 40); g.closePath(); g.fill();
  // ears
  g.beginPath(); g.moveTo(262, -188); g.lineTo(268, -226); g.lineTo(284, -194); g.closePath(); g.fill();
  // mane
  g.beginPath(); g.moveTo(250, -196); g.bezierCurveTo(200, -210, 160, -180 + Math.sin(ph) * 10, 120, -140); g.bezierCurveTo(160, -150, 200, -170, 240, -180); g.closePath(); g.fill();
  if (rider) {
    // Sam silhouette riding: torso lean forward, crown, beard, cape flowing
    g.save(); g.translate(20, -80);
    g.beginPath(); g.moveTo(-40, 10); g.quadraticCurveTo(-10, -60, 30, -80); g.quadraticCurveTo(60, -90, 70, -50); g.quadraticCurveTo(60, 0, 40, 20); g.closePath(); g.fill();
    // head
    g.beginPath(); g.arc(52, -104, 30, 0, 7); g.fill();
    // crown spikes
    g.beginPath(); g.moveTo(32, -124); g.lineTo(40, -160); g.lineTo(52, -130); g.lineTo(64, -164); g.lineTo(72, -126); g.closePath(); g.fill();
    // beard flowing back
    g.beginPath(); g.moveTo(34, -96); g.quadraticCurveTo(10, -80, -6, -60); g.quadraticCurveTo(10, -60, 34, -80); g.closePath(); g.fill();
    // cape streaming
    g.beginPath(); g.moveTo(-30, -50); g.bezierCurveTo(-110, -70 - Math.sin(ph) * 16, -170, -40, -230, -60 + Math.sin(ph) * 18); g.bezierCurveTo(-170, -10, -100, 0, -30, 10); g.closePath(); g.fill();
    // arm to rein
    g.beginPath(); g.moveTo(40, -70); g.lineTo(110, -30); g.lineWidth = 16; g.lineCap = 'round'; g.strokeStyle = col; g.stroke();
    g.restore();
  }
  g.restore();
  // gold rim highlight along top contours
  if (rimA > 0) {
    g.globalCompositeOperation = 'source-atop';
    const rg = g.createLinearGradient(0, -230, 0, 60); rg.addColorStop(0, rgba(rim, rimA)); rg.addColorStop(0.45, rgba(rim, 0));
    g.fillStyle = rg; g.fillRect(-420, -260, 860, 420);
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
}
