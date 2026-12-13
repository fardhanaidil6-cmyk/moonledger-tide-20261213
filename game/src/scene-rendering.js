// All drawing lives here: sky, moon, water, dock, the angler, fish, panels.
// Pure canvas 2D, no images — every pixel is drawn by this file.
'use strict';

const VIEW = { w: 1280, h: 720, sceneW: 962, horizon: 428, deckY: 562 };
const MOON = { x: 688, y: 152, r: 96 };

const STARS = (() => {
  const stars = []; let seed = 1234567;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 190; i++)
    stars.push({ x: rnd() * VIEW.sceneW, y: rnd() * 400, r: 0.6 + rnd() * 1.7, tw: rnd() * 6.28 });
  return stars;
})();

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);         ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyAndMoon(ctx, t, phaseIndex) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon);
  g.addColorStop(0, '#06182e'); g.addColorStop(0.55, '#0b2c47'); g.addColorStop(1, '#14506b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.sceneW, VIEW.horizon + 2);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 0.7 + s.tw));
    ctx.fillStyle = '#dff3ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Distant headland silhouettes.
  ctx.fillStyle = '#0a2438';
  ctx.beginPath(); ctx.moveTo(0, VIEW.horizon);
  ctx.quadraticCurveTo(180, 356, 420, 412); ctx.quadraticCurveTo(620, 440, 820, 402);
  ctx.quadraticCurveTo(920, 384, VIEW.sceneW, 404); ctx.lineTo(VIEW.sceneW, VIEW.horizon);
  ctx.closePath(); ctx.fill();
  // The huge moon, with a phase shadow swept across it.
  const phase = MOON_PHASES[phaseIndex];
  const halo = ctx.createRadialGradient(MOON.x, MOON.y, MOON.r * 0.4, MOON.x, MOON.y, MOON.r * 2.6);
  halo.addColorStop(0, 'rgba(240,240,205,0.35)'); halo.addColorStop(1, 'rgba(240,240,205,0)');
  ctx.fillStyle = halo; ctx.fillRect(MOON.x - 260, MOON.y - 260, 520, 520);
  ctx.fillStyle = '#f6efcf';
  ctx.beginPath(); ctx.arc(MOON.x, MOON.y, MOON.r, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(198,186,150,0.5)';
  for (const [cx, cy, cr] of [[-30, -22, 16], [26, 30, 12], [40, -38, 9], [-48, 34, 10], [4, 6, 7]]) {
    ctx.beginPath(); ctx.arc(MOON.x + cx, MOON.y + cy, cr, 0, 6.29); ctx.fill();
  }
  if (phase.lit < 0.99) {
    const waxing = phaseIndex <= 4;
    // Shadow disc slides away as the moon fills: centred at new moon,
    // half-off at the quarters, just a cap left at gibbous.
    const sweep = phase.lit * MOON.r * 1.92;
    ctx.save();
    ctx.beginPath(); ctx.arc(MOON.x, MOON.y, MOON.r, 0, 6.29); ctx.clip();
    ctx.fillStyle = 'rgba(8,26,46,0.92)';
    ctx.beginPath();
    ctx.ellipse(MOON.x + (waxing ? -sweep : sweep),
                MOON.y, MOON.r * 1.02, MOON.r * 1.05, 0, 0, 6.29);
    ctx.fill(); ctx.restore();
  }
  // Two gulls asleep on the wing, crossing the moonlight.
  ctx.strokeStyle = 'rgba(10,28,44,0.85)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const gx = ((t * 22 + i * 340) % (VIEW.sceneW + 160)) - 80;
    const gy = 120 + i * 52 + Math.sin(t * 1.3 + i * 2) * 8;
    const flap = Math.sin(t * 5 + i * 1.7) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 22, gy + flap);
    ctx.quadraticCurveTo(gx - 8, gy - 8, gx, gy);
    ctx.quadraticCurveTo(gx + 8, gy - 8, gx + 22, gy + flap);
    ctx.stroke();
  }
  // Slow cloud wisps crossing the moon.
  ctx.fillStyle = 'rgba(16,44,70,0.55)';
  for (let i = 0; i < 3; i++) {
    const cx = ((t * (6 + i * 3) + i * 380) % (VIEW.sceneW + 420)) - 210;
    const cy = 92 + i * 64;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 150, 17, 0, 0, 6.29);
    ctx.ellipse(cx + 80, cy + 9, 105, 13, 0, 0, 6.29);
    ctx.fill();
  }
}

function drawWater(ctx, t, tide) {
  const g = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  g.addColorStop(0, '#17607e'); g.addColorStop(0.35, '#0d4260'); g.addColorStop(1, '#062338');
  ctx.fillStyle = g; ctx.fillRect(0, VIEW.horizon, VIEW.sceneW, VIEW.h - VIEW.horizon);
  // Moon reflection path: broken silver dashes under the moon.
  for (let row = 0; row < 26; row++) {
    const y = VIEW.horizon + 8 + row * 11;
    const spread = 26 + row * 4.6;
    const wob = Math.sin(t * 2.1 + row * 1.7) * (6 + row * 0.7);
    ctx.fillStyle = `rgba(246,239,207,${0.5 - row * 0.015})`;
    const seg = 3 + (row % 3);
    for (let s = 0; s < seg; s++) {
      const off = (s - (seg - 1) / 2) * spread * 0.62 + Math.sin(t * 3 + row + s * 2.4) * 9;
      ctx.fillRect(MOON.x + wob + off - spread * 0.24, y, spread * 0.48, 3);
    }
  }
  // Wavelets everywhere else.
  ctx.strokeStyle = 'rgba(150,220,225,0.28)'; ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const y = VIEW.horizon + 14 + i * 8.4;
    const x = ((i * 173 + t * (14 + i % 5 * 5)) % (VIEW.sceneW + 90)) - 45;
    const len = 26 + (i % 4) * 13;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3.5 - tide * 2, x + len, y);
    ctx.stroke();
  }
  // A few fish shadows cruising under the surface.
  ctx.fillStyle = 'rgba(4,26,40,0.4)';
  for (let i = 0; i < 4; i++) {
    const x = ((t * (16 + i * 6) + i * 260) % (VIEW.sceneW + 160)) - 80;
    const y = 520 + i * 42 + Math.sin(t + i * 2) * 6;
    ctx.beginPath(); ctx.ellipse(x, y, 34, 8, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 32, y); ctx.lineTo(x - 50, y - 9); ctx.lineTo(x - 50, y + 9);
    ctx.closePath(); ctx.fill();
  }
}

function drawDockAndLanterns(ctx, t) {
  const deckY = VIEW.deckY;
  // Posts going into the water.
  ctx.fillStyle = '#3a2a1c';
  for (const px of [36, 168, 300, 424]) ctx.fillRect(px, deckY, 20, VIEW.h - deckY);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const px of [36, 168, 300, 424]) ctx.fillRect(px + 14, deckY, 6, VIEW.h - deckY);
  // Planks.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#6b4a2c' : '#7a5533';
    ctx.fillRect(i * 52, deckY - 14, 50, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(i * 52, deckY - 2, 50, 2);
  }
  ctx.fillStyle = '#4c3420'; ctx.fillRect(0, deckY + 2, 468, 10);
  // Crates, bucket, coiled rope: a working dock, not a stage flat.
  ctx.fillStyle = '#8a6238'; ctx.fillRect(58, deckY - 66, 54, 52);
  ctx.strokeStyle = '#5e3f22'; ctx.lineWidth = 4; ctx.strokeRect(58, deckY - 66, 54, 52);
  ctx.beginPath(); ctx.moveTo(58, deckY - 66); ctx.lineTo(112, deckY - 14);
  ctx.moveTo(112, deckY - 66); ctx.lineTo(58, deckY - 14); ctx.stroke();
  ctx.fillStyle = '#9a6c3c'; ctx.fillRect(84, deckY - 104, 44, 40);
  ctx.strokeRect(84, deckY - 104, 44, 40);
  ctx.fillStyle = '#7d8b96';
  ctx.beginPath(); ctx.moveTo(150, deckY - 40); ctx.lineTo(188, deckY - 40);
  ctx.lineTo(182, deckY - 14); ctx.lineTo(156, deckY - 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(404, deckY - 18, 30, 8, 0, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(404, deckY - 24, 22, 6, 0, 0, 6.29); ctx.stroke();
  // Two lanterns on posts, warm against the silver night.
  for (const lx of [128, 446]) {
    ctx.fillStyle = '#2e2015'; ctx.fillRect(lx - 4, deckY - 168, 8, 156);
    const flicker = 0.9 + 0.1 * Math.sin(t * 11 + lx);
    const glow = ctx.createRadialGradient(lx, deckY - 184, 4, lx, deckY - 184, 95 * flicker);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 100, deckY - 284, 200, 200);
    ctx.fillStyle = '#241a10'; ctx.fillRect(lx - 13, deckY - 206, 26, 7);
    ctx.fillStyle = '#ffca7a'; ctx.fillRect(lx - 10, deckY - 199, 20, 30);
    ctx.fillStyle = '#fff0c0'; ctx.fillRect(lx - 4, deckY - 193, 8, 18);
    ctx.strokeStyle = '#241a10'; ctx.lineWidth = 3; ctx.strokeRect(lx - 12, deckY - 201, 24, 34);
  }
}

// The angler: boots, legs, coat, scarf, beanie, two arms on the rod.
// bend 0..1 curves the rod; lean tips the body into the fight.
function anglerGeometry(bend, lean) {
  const hipX = 292 + lean * 16, hipY = VIEW.deckY - 96;
  const shoulderX = hipX + 14 + lean * 20, shoulderY = hipY - 74;
  const handBack = { x: shoulderX + 52, y: shoulderY + 62 };
  const handFront = { x: shoulderX + 96, y: shoulderY + 44 };
  const butt = { x: handBack.x - 34, y: handBack.y + 16 };
  const tip = { x: handFront.x + 238 - bend * 92, y: handFront.y - 168 + bend * 118 };
  const ctrl = { x: handFront.x + 150, y: handFront.y - 128 + bend * 26 };
  return { hipX, hipY, shoulderX, shoulderY, handBack, handFront, butt, tip, ctrl };
}

function drawAngler(ctx, t, bend, lean, reeling) {
  const a = anglerGeometry(bend, lean);
  const bob = Math.sin(t * 1.6) * 1.6;
  // Legs and boots.
  ctx.strokeStyle = '#47617e'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.hipX - 6, a.hipY); ctx.lineTo(a.hipX - 20, VIEW.deckY - 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a.hipX + 12, a.hipY); ctx.lineTo(a.hipX + 34, VIEW.deckY - 16); ctx.stroke();
  ctx.fillStyle = '#1c140d';
  ctx.fillRect(a.hipX - 38, VIEW.deckY - 20, 34, 12);
  ctx.fillRect(a.hipX + 22, VIEW.deckY - 20, 36, 12);
  // Coat: a tapered torso ending at the hips, with a belt and pocket.
  ctx.fillStyle = '#14635e';
  ctx.beginPath();
  ctx.moveTo(a.shoulderX - 30, a.shoulderY + bob);
  ctx.quadraticCurveTo(a.shoulderX + 4, a.shoulderY - 14 + bob, a.shoulderX + 34, a.shoulderY + 6 + bob);
  ctx.lineTo(a.hipX + 30, a.hipY + 16);
  ctx.lineTo(a.hipX - 28, a.hipY + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0d4a46'; ctx.fillRect(a.hipX - 28, a.hipY - 4, 58, 11);
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(a.hipX - 2, a.hipY - 3, 12, 9);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
  ctx.strokeRect(a.hipX + 8, a.hipY - 38, 18, 16);
  // Scarf tails fluttering.
  ctx.fillStyle = '#d9534a';
  ctx.beginPath();
  ctx.moveTo(a.shoulderX - 12, a.shoulderY - 8 + bob);
  ctx.quadraticCurveTo(a.shoulderX - 52, a.shoulderY + 2 + Math.sin(t * 3) * 6,
                       a.shoulderX - 66, a.shoulderY + 30 + Math.sin(t * 3 + 1) * 7);
  ctx.lineTo(a.shoulderX - 30, a.shoulderY + 26 + bob);
  ctx.closePath(); ctx.fill();
  // Head, beanie, face in profile looking down the line.
  const headX = a.shoulderX + 12, headY = a.shoulderY - 34 + bob;
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(headX, headY, 23, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(headX + 21, headY + 4, 6, 0, 6.29); ctx.fill(); // nose
  ctx.fillStyle = '#20303e';
  ctx.beginPath(); ctx.arc(headX + 10, headY - 3, 3.2, 0, 6.29); ctx.fill(); // eye
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(headX + 12, headY + 10, 7, 0.3, 2.2); ctx.stroke(); // grin
  ctx.fillStyle = '#b8433c';
  ctx.beginPath(); ctx.arc(headX - 2, headY - 8, 24, Math.PI * 0.95, Math.PI * 2.02); ctx.fill();
  ctx.fillRect(headX - 27, headY - 16, 52, 11);
  ctx.fillStyle = '#f2e3c8';
  ctx.beginPath(); ctx.arc(headX - 24, headY - 30, 8, 0, 6.29); ctx.fill(); // pompom
  // Arms: shoulder -> elbow -> hands gripping the rod.
  ctx.strokeStyle = '#14635e'; ctx.lineWidth = 15;
  const elbowB = { x: a.shoulderX + 26, y: a.shoulderY + 52 };
  const elbowF = { x: a.shoulderX + 62, y: a.shoulderY + 58 + (reeling ? Math.sin(t * 14) * 4 : 0) };
  ctx.beginPath(); ctx.moveTo(a.shoulderX + 8, a.shoulderY + 12 + bob);
  ctx.lineTo(elbowB.x, elbowB.y); ctx.lineTo(a.handBack.x, a.handBack.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a.shoulderX + 20, a.shoulderY + 10 + bob);
  ctx.lineTo(elbowF.x, elbowF.y); ctx.lineTo(a.handFront.x, a.handFront.y); ctx.stroke();
  ctx.fillStyle = '#e8b58c';
  for (const hand of [a.handBack, a.handFront]) {
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 9, 0, 6.29); ctx.fill();
  }
  // The rod itself, bent by the fish, plus reel.
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(a.butt.x, a.butt.y); ctx.lineTo(a.handFront.x, a.handFront.y); ctx.stroke();
  ctx.strokeStyle = '#7a5533'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(a.handFront.x, a.handFront.y);
  ctx.quadraticCurveTo(a.ctrl.x, a.ctrl.y, a.tip.x, a.tip.y); ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.arc(a.handBack.x + 8, a.handBack.y + 14, 11, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(a.handBack.x + 8, a.handBack.y + 14, 6, 0, 6.29); ctx.stroke();
  return a;
}

// One fish, drawn to read at thumbnail size: body, forked tail, fins, eye.
function drawFish(ctx, fish, x, y, lengthPx, angle, flip) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip ? -1 : 1, 1);
  const L = lengthPx, H = L * (fish.long ? 0.2 : fish.ray ? 0.42 : 0.36);
  if (fish.glow) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.85);
    glow.addColorStop(0, 'rgba(160,230,255,0.5)'); glow.addColorStop(1, 'rgba(160,230,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(-L, -L * 0.7, L * 2, L * 1.4);
  }
  // Tail.
  ctx.fillStyle = fish.color;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.68, -H * 0.85); ctx.lineTo(-L * 0.6, 0); ctx.lineTo(-L * 0.68, H * 0.85);
  ctx.closePath(); ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, fish.color); grad.addColorStop(0.72, fish.color); grad.addColorStop(1, fish.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.2, -H * 0.62, -L * 0.18, -H * 0.42);
  ctx.quadraticCurveTo(-L * 0.46, -H * 0.2, -L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.46, H * 0.24, -L * 0.14, H * 0.46);
  ctx.quadraticCurveTo(L * 0.22, H * 0.6, L * 0.52, 0);
  ctx.fill();
  // Dorsal + pectoral fins.
  ctx.fillStyle = fish.color;
  ctx.beginPath(); ctx.moveTo(-L * 0.05, -H * 0.48);
  ctx.quadraticCurveTo(L * 0.08, -H * 0.95, L * 0.24, -H * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.moveTo(L * 0.12, H * 0.22);
  ctx.quadraticCurveTo(L * 0.0, H * 0.72, -L * 0.14, H * 0.6);
  ctx.quadraticCurveTo(L * 0.02, H * 0.3, L * 0.12, H * 0.22);
  ctx.fill(); ctx.globalAlpha = 1;
  if (fish.squid) {
    ctx.strokeStyle = fish.color; ctx.lineWidth = Math.max(3, L * 0.035); ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-L * 0.44, -H * 0.3 + i * H * 0.15);
      ctx.quadraticCurveTo(-L * 0.72, -H * 0.4 + i * H * 0.2, -L * 0.86, -H * 0.2 + i * H * 0.16);
      ctx.stroke();
    }
  }
  if (fish.stripes) {
    ctx.strokeStyle = 'rgba(10,30,50,0.45)'; ctx.lineWidth = L * 0.045;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(L * (0.22 - i * 0.16), -H * 0.42);
      ctx.quadraticCurveTo(L * (0.14 - i * 0.16), 0, L * (0.22 - i * 0.16), H * 0.42);
      ctx.stroke();
    }
  }
  if (fish.spots) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [sx, sy] of [[0.25, -0.15], [0.05, 0.1], [-0.15, -0.2], [-0.3, 0.05], [0.35, 0.15]]) {
      ctx.beginPath(); ctx.arc(L * sx, H * sy, L * 0.035, 0, 6.29); ctx.fill();
    }
  }
  // Gill curve, mouth, eye.
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(L * 0.3, 0, H * 0.34, -1.2, 1.2); ctx.stroke();
  ctx.beginPath(); ctx.arc(L * 0.5, H * 0.06, L * 0.045, 2.6, 4.4); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.16, L * 0.055, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#12222e';
  ctx.beginPath(); ctx.arc(L * 0.4, -H * 0.16, L * 0.03, 0, 6.29); ctx.fill();
  if (fish.glow) {
    ctx.strokeStyle = '#aee9ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(L * 0.3, -H * 0.4);
    ctx.quadraticCurveTo(L * 0.55, -H * 0.95, L * 0.72, -H * 0.7); ctx.stroke();
    ctx.fillStyle = '#d8f6ff';
    ctx.beginPath(); ctx.arc(L * 0.72, -H * 0.7, L * 0.05, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawSplash(ctx, x, y, strength, t) {
  ctx.strokeStyle = 'rgba(220,245,255,0.85)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const r = 12 + i * 16 + Math.sin(t * 5 + i) * 3;
    ctx.globalAlpha = 0.75 - i * 0.2;
    ctx.beginPath(); ctx.ellipse(x, y, r * strength, r * 0.3 * strength, 0, 0, 6.29); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(230,250,255,0.95)';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI - Math.PI;
    const d = (18 + (i % 5) * 9) * strength;
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.75 - ((t * 60 + i * 13) % 26);
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.6, 0, 6.29); ctx.fill();
  }
}
