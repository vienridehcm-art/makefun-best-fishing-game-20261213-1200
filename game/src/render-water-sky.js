// render-water-sky.js — sky, hills, water, weather, pier/boat, angler, rod,
// line, bobber, splashes. Palette blends the spot with the time of day.
import { drawFish } from './render-fish-species.js';
export const W = 1280, H = 720, SURFACE = 376;
export const hash = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function txt(ctx, s, x, y, size = 16, color = '#fff', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function mix(a, b, t) {
  const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}
export const rodBase = { x: 262, y: 306 };
export function rodTip(G) {
  const bend = G.phase === 'fight' ? G.fight.tension / 100 * 0.55
    : G.phase === 'charging' ? -G.power / 100 * 0.35 : 0;
  const a = -0.82 + bend + (G.phase === 'bite' ? -0.12 : 0);
  const len = 205;
  return { x: rodBase.x + Math.cos(a) * len, y: rodBase.y + Math.sin(a) * len, a, bend };
}
export const castVelocity = (power, angleDeg) => {
  const v = 330 + power * 6.4, a = angleDeg * Math.PI / 180;
  return { vx: Math.cos(a) * v, vy: -Math.sin(a) * v };
};

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - s * 0.05, y - s * 0.25, s * 0.1, s * 0.25);
  for (let i = 0; i < 3; i++) {
    const w = s * (0.62 - i * 0.16), yy = y - s * 0.2 - i * s * 0.3;
    ctx.beginPath(); ctx.moveTo(x - w / 2, yy); ctx.lineTo(x + w / 2, yy); ctx.lineTo(x, yy - s * 0.42); ctx.fill();
  }
}
function lantern(ctx, x, y, s, t, glow) {
  ctx.save();
  if (glow) { const g = ctx.createRadialGradient(x, y, 2, x, y, s * 3.2);
    g.addColorStop(0, 'rgba(255,180,80,0.55)'); g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 3.2, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#ffdf9a';
  ctx.beginPath(); ctx.ellipse(x, y + Math.sin(t * 1.6 + x) * 1.5, s * 0.62, s * 0.8, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(160,80,30,0.6)'; ctx.lineWidth = 1.4;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(i) * s * 0.3 + 2, s * 0.8, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#8a4a22'; ctx.fillRect(x - s * 0.3, y - s * 0.92, s * 0.6, s * 0.18);
  ctx.fillRect(x - s * 0.3, y + s * 0.74, s * 0.6, s * 0.18);
  ctx.restore();
}

export function drawScene(ctx, G) {
  const spot = G.spotObj, time = G.timeObj, t = G.t;
  const night = time.id === 'night' || spot.kind === 'deep';
  const duskish = time.id === 'dusk' || time.id === 'dawn';
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, mix(spot.sky[0], time.sky[0], 0.55));
  sky.addColorStop(1, mix(spot.sky[1], time.sky[1], 0.55));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SURFACE + 2);
  if (night || duskish) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const x = hash(i) * W, y = hash(i + 99) * 300, r = hash(i + 7) * 1.6 + 0.4;
      ctx.globalAlpha = (night ? 0.9 : 0.35) * (0.5 + 0.5 * Math.sin(t * 2 + i));
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon
  if (time.sun >= 0) {
    const sx = 180 + (G.hour - 5) / 15 * 920, sy = 300 - Math.sin(Math.max(0, time.sun) * Math.PI * 0.62) * 215;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 110);
    g.addColorStop(0, 'rgba(255,220,140,0.95)'); g.addColorStop(0.25, 'rgba(255,190,90,0.45)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 110, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 7); ctx.fill();
    G.sunX = sx;
  } else {
    const mx = 1030, my = 108;
    const g = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
    g.addColorStop(0, 'rgba(200,220,255,0.7)'); g.addColorStop(1, 'rgba(200,220,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, 90, 0, 7); ctx.fill();
    ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(mx, my, 27, 0, 7); ctx.fill();
    ctx.fillStyle = mix(spot.sky[0], time.sky[0], 0.55);
    ctx.beginPath(); ctx.arc(mx - 13, my - 6, 23, 0, 7); ctx.fill();
    G.sunX = mx;
  }
  // clouds
  ctx.fillStyle = night ? 'rgba(40,52,92,0.8)' : 'rgba(255,255,255,0.82)';
  const drift = G.weather.id === 'wind' ? 26 : 7;
  for (let i = 0; i < 7; i++) {
    const cx = ((hash(i + 40) * 1500 + t * drift * (0.6 + hash(i) * 0.7)) % 1500) - 110;
    const cy = 52 + hash(i + 3) * 130, s = 0.7 + hash(i + 9) * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 17 * s, 0, 0, 7);
    ctx.ellipse(cx - 34 * s, cy + 5 * s, 40 * s, 13 * s, 0, 0, 7);
    ctx.ellipse(cx + 38 * s, cy + 4 * s, 44 * s, 14 * s, 0, 0, 7);
    ctx.fill();
  }
  // hills
  for (const [base, amp, color, seed] of [[SURFACE - 58, 62, spot.hill, 3], [SURFACE - 16, 40, spot.hill2, 17]]) {
    ctx.fillStyle = night ? mix(color, '#0a1230', 0.55) : color;
    ctx.beginPath(); ctx.moveTo(0, SURFACE + 2);
    for (let x = 0; x <= W; x += 32)
      ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - hash(Math.floor(x / 128) + seed) * 26);
    ctx.lineTo(W, SURFACE + 2); ctx.fill();
  }
  // trees on the near hill
  const treeColor = night ? '#12203c' : spot.hill2;
  const treeCount = spot.kind === 'reservoir' ? 34 : spot.kind === 'sea' || spot.kind === 'deep' ? 0 : 20;
  for (let i = 0; i < treeCount; i++) {
    const x = 340 + hash(i + 60) * 920;
    pine(ctx, x, SURFACE - 8 - hash(i + 61) * 42, 34 + hash(i + 62) * 44, treeColor);
  }
  if (spot.kind === 'falls') {
    ctx.fillStyle = night ? '#1a2c44' : '#5a7484';
    ctx.beginPath(); ctx.moveTo(1050, SURFACE); ctx.lineTo(1085, 120); ctx.lineTo(1280, 96); ctx.lineTo(1280, SURFACE); ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.strokeStyle = `rgba(240,252,255,${0.5 + hash(i) * 0.4})`; ctx.lineWidth = 7 + hash(i + 2) * 9;
      ctx.beginPath(); ctx.moveTo(1128 + i * 17, 128);
      ctx.quadraticCurveTo(1118 + i * 17, 260, 1108 + i * 19, SURFACE + 6); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 16; i++) {
      const x = 1085 + hash(i + 80) * 150, y = SURFACE - 4 - Math.abs(Math.sin(t * 3 + i * 1.7)) * 16;
      ctx.beginPath(); ctx.arc(x, y, 5 + hash(i) * 9, 0, 7); ctx.fill();
    }
  }
  // water
  const water = ctx.createLinearGradient(0, SURFACE, 0, H);
  water.addColorStop(0, mix(spot.water[0], time.sky[1], night ? 0.05 : 0.22));
  water.addColorStop(0.25, spot.water[0]); water.addColorStop(1, spot.water[1]);
  ctx.fillStyle = water; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // sun/moon reflection column
  ctx.fillStyle = night ? 'rgba(190,215,255,0.20)' : 'rgba(255,215,140,0.28)';
  for (let i = 0; i < 26; i++) {
    const y = SURFACE + 8 + i * 11, wdt = 26 + i * 5 + Math.sin(t * 2.4 + i * 1.9) * 16;
    ctx.fillRect((G.sunX || 1000) - wdt / 2 + Math.sin(t * 1.7 + i) * 9, y, wdt, 3.4);
  }
  // wavelets
  ctx.strokeStyle = 'rgba(255,255,255,0.30)'; ctx.lineWidth = 2;
  const chop = G.weather.id === 'wind' ? 2.2 : 1;
  for (let i = 0; i < 42; i++) {
    const y = SURFACE + 12 + hash(i + 120) * 300;
    const x = ((hash(i + 121) * 1400 + t * (14 + hash(i) * 22) * chop) % 1400) - 60;
    const len = 26 + hash(i + 122) * 54;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 4.5 * chop, x + len, y); ctx.stroke();
  }
  // underwater dressing
  if (spot.kind === 'sea') {
    const coral = ['#ff8a6b', '#ff6b9a', '#ffb35c', '#c792ff'];
    for (let i = 0; i < 18; i++) {
      const x = 380 + hash(i + 200) * 870, y = 648 + hash(i + 201) * 52;
      ctx.fillStyle = coral[i % 4] + 'cc';
      ctx.beginPath(); ctx.ellipse(x, y, 16 + hash(i) * 26, 9 + hash(i + 1) * 12, 0, Math.PI, 0); ctx.fill();
    }
  }
  if (spot.kind === 'marsh' || spot.kind === 'lake' || spot.kind === 'river') {
    ctx.strokeStyle = night ? '#1c3a34' : '#3f7a52'; ctx.lineWidth = 4;
    for (let i = 0; i < 26; i++) {
      const x = i < 8 ? 8 + hash(i + 210) * 90 : 1130 + hash(i + 210) * 140;
      const sway = Math.sin(t * 1.3 + i) * 7;
      ctx.beginPath(); ctx.moveTo(x, H - 56);
      ctx.quadraticCurveTo(x + sway * 0.4, SURFACE + 60, x + sway, SURFACE - 26 - hash(i) * 52); ctx.stroke();
      ctx.fillStyle = '#8a6b3d';
      ctx.beginPath(); ctx.ellipse(x + sway, SURFACE - 34 - hash(i) * 52, 4.5, 13, sway * 0.02, 0, 7); ctx.fill();
    }
  }
  // ambient fish silhouettes under the surface
  for (const f of G.ambient) {
    drawFish(ctx, f.x, f.y, f.len, f.dir, f.species,
      { alpha: 0.5, wiggle: t * 7 + f.phase, silhouette: !night && f.y > SURFACE + 90 });
  }
  // floating lanterns on the lake / estuary at low light
  if ((spot.kind === 'lake' || spot.kind === 'estuary') && (duskish || night)) {
    for (let i = 0; i < 6; i++)
      lantern(ctx, 520 + hash(i + 300) * 660, SURFACE + 26 + hash(i + 301) * 120, 13, t + i, true);
  }
  drawAngler(ctx, G, night);
  drawLineAndBobber(ctx, G);
  // ripples + splash particles
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 0.55 - r.age * 0.4)})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 8 + r.age * 62, (8 + r.age * 62) * 0.26, 0, 0, 7); ctx.stroke();
  }
  for (const p of G.particles) {
    ctx.fillStyle = `rgba(235,250,255,${Math.max(0, 1 - p.age / p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  // weather overlays
  if (G.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(200,230,255,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((hash(i + 400) * 1400 + t * 260) % 1400) - 60;
      const y = ((hash(i + 401) * 760 + t * 620) % 760);
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
  } else if (G.weather.id === 'fog') {
    for (let i = 0; i < 5; i++) {
      const y = 240 + i * 74 + Math.sin(t * 0.4 + i * 2) * 12;
      const g = ctx.createLinearGradient(0, y - 42, 0, y + 42);
      g.addColorStop(0, 'rgba(235,242,240,0)'); g.addColorStop(0.5, 'rgba(235,242,240,0.42)'); g.addColorStop(1, 'rgba(235,242,240,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - 42, W, 84);
    }
  } else if (G.weather.id === 'wind') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) {
      const x = ((hash(i + 500) * 1600 + t * 430) % 1600) - 160, y = 90 + hash(i + 501) * 280;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 52, y - 9, x + 104, y); ctx.stroke();
    }
  }
}

function drawAngler(ctx, G, night) {
  const spot = G.spotObj, t = G.t;
  const boat = spot.kind === 'sea' || spot.kind === 'deep' || spot.kind === 'estuary';
  const bob = Math.sin(t * 1.8) * (boat ? 4 : 0);
  if (boat) {
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(96, SURFACE + 26 + bob); ctx.lineTo(392, SURFACE + 26 + bob);
    ctx.lineTo(348, SURFACE + 74 + bob); ctx.lineTo(150, SURFACE + 74 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#96603a'; ctx.fillRect(96, SURFACE + 16 + bob, 296, 13);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(118 + i * 8, SURFACE + 40 + i * 9 + bob); ctx.lineTo(372 - i * 8, SURFACE + 40 + i * 9 + bob); ctx.stroke(); }
    lantern(ctx, 122, SURFACE - 26 + bob, 15, t, true);
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(122, SURFACE + 16 + bob); ctx.lineTo(122, SURFACE - 44 + bob); ctx.stroke();
  } else {
    // wooden pier
    ctx.fillStyle = '#8a6238';
    for (let i = 0; i < 9; i++) ctx.fillRect(28 + i * 42, SURFACE - 8, 38, 12);
    ctx.fillStyle = '#6f4c2a';
    for (const x of [58, 168, 278, 378]) ctx.fillRect(x, SURFACE + 2, 13, 92);
    ctx.fillStyle = '#7a5633'; ctx.fillRect(24, SURFACE + 4, 392, 9);
    // bucket + tackle box
    ctx.fillStyle = '#c94d4d'; ctx.beginPath();
    ctx.moveTo(128, SURFACE - 40); ctx.lineTo(168, SURFACE - 40); ctx.lineTo(162, SURFACE - 8); ctx.lineTo(134, SURFACE - 8); ctx.fill();
    ctx.fillStyle = '#3f7a8a'; rr(ctx, 330, SURFACE - 34, 52, 27, 5); ctx.fill();
    ctx.fillStyle = '#2f5f6b'; ctx.fillRect(330, SURFACE - 34, 52, 8);
    if (spot.kind === 'lake') {
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(66, SURFACE - 8); ctx.lineTo(66, SURFACE - 118); ctx.stroke();
      lantern(ctx, 66, SURFACE - 132, 17, t, true);
    }
  }
  // angler: legs, coat, head, hat, arms to the rod
  const ax = 238, ay = SURFACE - 8 + bob;
  const lean = G.phase === 'fight' ? G.fight.tension / 100 * 10 : G.phase === 'charging' ? -G.power * 0.06 : 0;
  ctx.strokeStyle = '#33415e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax - 17, ay - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 62); ctx.lineTo(ax + 20, ay - 2); ctx.stroke();
  ctx.fillStyle = '#e8b83d'; // raincoat
  ctx.beginPath();
  ctx.moveTo(ax - 21, ay - 58); ctx.quadraticCurveTo(ax - 24, ay - 118, ax + lean * 0.4, ay - 126);
  ctx.quadraticCurveTo(ax + 24 + lean * 0.4, ay - 118, ax + 21, ay - 58);
  ctx.quadraticCurveTo(ax, ay - 48, ax - 21, ay - 58); ctx.fill();
  ctx.fillStyle = '#d89a3d'; ctx.fillRect(ax - 21, ay - 72, 42, 7);
  const hx = ax + 3 + lean * 0.5, hy = ay - 146;
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(hx, hy, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#c94d4d'; // hat
  ctx.beginPath(); ctx.ellipse(hx, hy - 9, 27, 7, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(hx, hy - 10, 16, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#26303e'; ctx.beginPath(); ctx.arc(hx + 8, hy - 1, 2.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b8734a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(hx + 9, hy + 6, 5, 0.3, 2.2); ctx.stroke();
  // arms + rod
  const tip = rodTip(G);
  ctx.strokeStyle = '#e8b83d'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 10 + lean * 0.4, ay - 112); ctx.lineTo(rodBase.x, rodBase.y + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8 + lean * 0.4, ay - 104); ctx.lineTo(rodBase.x + 26, rodBase.y - 20 + bob); ctx.stroke();
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(rodBase.x, rodBase.y + bob, 7, 0, 7); ctx.fill();
  // rod with bend
  const mx = (rodBase.x + tip.x) / 2, my = (rodBase.y + tip.y) / 2 - tip.bend * 26;
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(rodBase.x - 22, rodBase.y + 16 + bob);
  ctx.quadraticCurveTo(mx, my + bob, tip.x, tip.y + bob); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(rodBase.x, rodBase.y + bob);
  ctx.quadraticCurveTo(mx, my + bob, tip.x, tip.y + bob); ctx.stroke();
  // reel
  ctx.fillStyle = '#9aa8b8'; ctx.beginPath(); ctx.arc(rodBase.x + 8, rodBase.y + 13 + bob, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a6a7a'; ctx.beginPath(); ctx.arc(rodBase.x + 8, rodBase.y + 13 + bob, 4, 0, 7); ctx.fill();
  G.tipNow = { x: tip.x, y: tip.y + bob };
}

function drawLineAndBobber(ctx, G) {
  const tip = G.tipNow || rodTip(G);
  const target = G.lineTarget; // {x,y} bobber or fish mouth, or null
  if (G.phase === 'charging') {
    // dotted trajectory preview
    const { vx, vy } = castVelocity(G.power, G.angle);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    let x = tip.x, y = tip.y, px = vx, py = vy;
    for (let i = 0; i < 46; i++) {
      const dt = 0.055; x += px * dt; y += py * dt; py += 620 * dt;
      if (y > SURFACE) break;
      if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); }
    }
  }
  if (!target) return;
  const tension = G.phase === 'fight' ? G.fight.tension : 18;
  ctx.strokeStyle = tension > 82 ? 'rgba(255,120,110,0.95)' : 'rgba(245,250,255,0.88)';
  ctx.lineWidth = tension > 82 ? 2.6 : 1.8;
  const sag = Math.max(0, 46 - tension * 0.5);
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
  ctx.stroke();
  if (G.phase === 'waiting' || G.phase === 'bite' || G.phase === 'flying') {
    const dip = G.bobDip || 0;
    ctx.save(); ctx.translate(target.x, target.y + dip);
    ctx.fillStyle = '#e84d4d'; ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#26303e'; ctx.fillRect(-1.6, -24, 3.2, 15);
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.arc(0, -26, 4.5, 0, 7); ctx.fill();
    ctx.restore();
    if (G.phase === 'bite') {
      const pulse = 1 + Math.sin(G.t * 18) * 0.16;
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(target.x, SURFACE + 4, 44 * pulse, 12 * pulse, 0, 0, 7); ctx.stroke();
      txt(ctx, '!', target.x, target.y - 66, 54, '#ffd24a', 'center', 900);
      ctx.strokeStyle = 'rgba(60,40,0,0.65)'; ctx.lineWidth = 5;
      ctx.font = '900 54px "Segoe UI", system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText('!', target.x, target.y - 66);
    }
  }
}
