// hud-panels.js — top HUD, bottom controls, title, spot picker, shop,
// catch log + medals, catch card, tension meter, prompts and toasts.
// Every clickable thing registers into G.buttons for main.js to hit-test.
import { W, H, rr, txt } from './render-water-sky.js';
import { SPECIES, RARITIES, RARITY_COLORS, BEHAVIOURS, speciesAtSpot } from './species-catalog.js';
import { SPOTS } from './fishing-spots.js';
import { BAITS, RODS, LINES } from './tackle-shop.js';
import { MEDALS, speciesLogged, medalsEarned } from './catch-log-medals.js';
import { fmtClock } from './day-cycle-weather.js';
import { drawFish, fishLenFor } from './render-fish-species.js';
import { xpForLevel } from './save-progress.js';

export const basketValue = (save) => save.basket.reduce((a, f) => a + f.value, 0);
function fit(ctx, s, maxW, size, weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  if (ctx.measureText(s).width <= maxW) return s;
  while (s.length > 3 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s + '…';
}
export function button(ctx, G, x, y, w, h, label, action, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.active ? '#e8873d' : hover ? 'rgba(38,64,92,0.95)' : 'rgba(18,36,56,0.88)';
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.active ? '#ffd24a' : 'rgba(160,200,230,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  txt(ctx, fit(ctx, label, w - 14, opts.size || 16, 700), x + w / 2, y + h / 2 + 1,
    opts.size || 16, opts.color || '#f2f8ff', 'center', 700);
  G.buttons.push({ x, y, w, h, action });
}
// Word-wrap to at most maxLines lines that each fit maxW (no ellipsis cuts).
function wrap(ctx, text, maxW, size, weight = 600, maxLines = 2) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  const lines = []; let line = '';
  for (const word of String(text).split(' ')) {
    if (line && ctx.measureText(line + ' ' + word).width > maxW) { lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}
function panelBox(ctx, x, y, w, h, title, sub) {
  ctx.fillStyle = 'rgba(8,18,32,0.72)'; ctx.fillRect(0, 64, W, H - 128); // never dim the top density bar or the Esc hint bar
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#17334f'); g.addColorStop(1, '#0e2238');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.65)'; ctx.lineWidth = 2.4; ctx.stroke();
  txt(ctx, fit(ctx, title, w - 56, 30, 800), x + 28, y + 34, 30, '#ffd98a', 'left', 800);
  if (sub) txt(ctx, fit(ctx, sub, w - 56, 16), x + 28, y + 66, 16, '#bcd6ea', 'left', 600);
}

export function drawHUD(ctx, G) {
  const s = G.save;
  G.buttons = [];
  // top bar
  ctx.fillStyle = 'rgba(10,24,40,0.88)'; ctx.fillRect(0, 0, W, 62);
  ctx.fillStyle = 'rgba(255,210,120,0.8)'; ctx.fillRect(0, 62, W, 2.4);
  txt(ctx, '🏮 Lantern Tide', 18, 32, 25, '#ffd98a', 'left', 800);
  if (!G.coverBanner) txt(ctx, '120 species · 8 waters · 12 baits · 60 medals', 252, 32, 15.5, '#cfe8ff', 'left', 700);
  const chips = [
    [`🪙 ${s.coins.toLocaleString()}`, '#ffd24a'],
    [ `🧺 ${s.basket.length} · ${basketValue(s)}c`, '#a8e6b8'],
    [`⭐ Lv ${s.level}`, '#c792ff'],
    [`📖 ${speciesLogged(s)}/${SPECIES.length}`, '#57b6ff'],
    [ `D${s.day} ${fmtClock(G.hour)} ${G.timeObj.label}`, '#f2f8ff'],
    [`${{ clear: '☀', rain: '🌧', wind: '💨', fog: '🌫' }[G.weather.id]} ${G.weather.label}`, '#bcd6ea'],
  ];
  // Chips shrink to fit rather than silently dropping the last ones.
  let chipSize = 16, chipPad = 22, chipGap = 8, cx = 600;
  const chipWidths = () => chips.map(([label]) => {
    ctx.font = `700 ${chipSize}px "Segoe UI", system-ui, sans-serif`;
    return ctx.measureText(label).width + chipPad;
  });
  let widths = chipWidths();
  const totalW = () => widths.reduce((a, b) => a + b, 0) + chipGap * (chips.length - 1);
  for (const [size, pad, gap, start] of [[14.5, 18, 6, 600], [13, 14, 5, 600], [12, 12, 4, 600], [11, 10, 4, 600]]) { // chips never slide left over the density line
    if (cx + totalW() <= W - 8) break;
    chipSize = size; chipPad = pad; chipGap = gap; cx = start; widths = chipWidths();
  }
  chips.forEach(([label, color], i) => {
    const wdt = widths[i];
    ctx.fillStyle = 'rgba(255,255,255,0.09)'; rr(ctx, cx, 13, wdt, 36, 18); ctx.fill();
    txt(ctx, label, cx + wdt / 2, 32, chipSize, color, 'center', 700);
    cx += wdt + chipGap;
  });
  // goal strip under the bar (left, never over the bobber zone centre)
  ctx.fillStyle = 'rgba(10,24,40,0.66)'; rr(ctx, 14, 72, 452, 34, 9); ctx.fill();
  txt(ctx, fit(ctx, `🎯 Goal: log all 120 species · today ${s.dayCaught} caught, worth ${s.dayValue}c`, 432, 15),
    26, 90, 15, '#ffe9b8', 'left', 600);
  // spot + tackle strip (right)
  ctx.fillStyle = 'rgba(10,24,40,0.66)'; rr(ctx, 812, 72, 454, 34, 9); ctx.fill();
  txt(ctx, fit(ctx, `📍 ${G.spotObj.name} · 🎣 ${RODS[s.rod].name} · 🪱 ${BAITS[s.bait].name} ×${s.baitStock[s.bait]}`, 434, 15),
    824, 90, 15, '#d8ecff', 'left', 600);

  // bottom control bar
  ctx.fillStyle = 'rgba(10,24,40,0.9)'; ctx.fillRect(0, H - 64, W, 64);
  ctx.fillStyle = 'rgba(255,210,120,0.8)'; ctx.fillRect(0, H - 64, W, 2.4);
  const bw = 118, gap = 10; let bx = 16;
  for (const [label, action] of [['🗺 Spots [1]', 'panel:spots'], ['🛒 Shop [2]', 'panel:shop'],
      ['📖 Log [3]', 'panel:log'], ['🪱 Bait [B]', 'bait'], ['⏩ Wait 1h [T]', 'wait'],
      ['❓ Help [H]', 'panel:help'], [s.muted ? '🔇 Sound [M]' : '🔊 Sound [M]', 'mute']]) {
    button(ctx, G, bx, H - 52, bw, 40, label, action, { size: 15 });
    bx += bw + gap;
  }
  txt(ctx, fit(ctx, G.hint, W - bx - 24, 15.5), bx + 8, H - 32, 15.5, '#ffe9b8', 'left', 600);

  if (G.toast && G.toastT > 0) {
    ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
    const wdt = Math.min(900, ctx.measureText(G.toast).width + 48);
    ctx.fillStyle = 'rgba(24,48,72,0.94)'; rr(ctx, (W - wdt) / 2, 116, wdt, 44, 12); ctx.fill();
    ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2; ctx.stroke();
    txt(ctx, fit(ctx, G.toast, wdt - 36, 19, 700), W / 2, 139, 19, '#fff3d0', 'center', 700);
  }
  if (G.coverBanner) {
    ctx.fillStyle = 'rgba(8,20,38,0.78)'; rr(ctx, 26, 112, 540, 92, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,120,0.8)'; ctx.lineWidth = 2.2; ctx.stroke();
    txt(ctx, 'Lantern Tide', 52, 138, 38, '#ffd98a', 'left', 900);
    txt(ctx, '120 species · 8 waters · 12 baits · 60 medals', 54, 170, 21, '#ffffff', 'left', 800);
    txt(ctx, 'Read the bobber. Feel the tension. Land the legend.', 54, 194, 15.5, '#bcd6ea', 'left', 600);
  }
}

export function drawMeters(ctx, G) {
  if (G.phase === 'charging' || G.phase === 'idle') {
    const x = 470, y = H - 118, w = 340;
    ctx.fillStyle = 'rgba(10,24,40,0.82)'; rr(ctx, x - 14, y - 34, w + 28, 62, 12); ctx.fill();
    txt(ctx, `CAST POWER  ·  angle ${Math.round(G.angle)}°  (A/D)`, x, y - 16, 14.5, '#bcd6ea', 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x, y, w, 17, 8); ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#57c96b'); g.addColorStop(0.65, '#ffd24a'); g.addColorStop(1, '#e84d4d');
    ctx.fillStyle = g; if (G.power > 0) { rr(ctx, x, y, Math.max(10, w * G.power / 100), 17, 8); ctx.fill(); }
    txt(ctx, G.phase === 'charging' ? 'Release to cast!' : 'Hold mouse / SPACE, release to cast',
      x + w / 2, y + 8.5, 14, '#10233a', 'center', 800);
  }
  if (G.phase === 'fight' && G.fight) {
    const f = G.fight, line = LINES[G.save.line];
    const x = 340, y = H - 132, w = 600;
    ctx.fillStyle = 'rgba(10,24,40,0.86)'; rr(ctx, x - 18, y - 52, w + 36, 112, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,120,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
    txt(ctx, fit(ctx, `🎣 ${G.pending ? BEHAVIOURS[G.pending.behaviour].split(' — ')[0] : 'Fish'} on the line — hold to reel, release on its surge!`, w, 16.5, 700),
      x, y - 32, 16.5, '#ffe9b8', 'left', 700);
    // tension track: slack | safe | snap
    const tx = x, tw = w;
    ctx.fillStyle = '#3a6ea8'; rr(ctx, tx, y, tw * 0.22, 20, 6); ctx.fill();
    ctx.fillStyle = '#3fae62'; ctx.fillRect(tx + tw * 0.22, y, tw * (line.strength / 115 - 0.22), 20);
    ctx.fillStyle = '#c93d3d'; rr(ctx, tx + tw * line.strength / 115, y, tw * (1 - line.strength / 115), 20, 6); ctx.fill();
    txt(ctx, 'SLACK', tx + tw * 0.11, y + 10, 12.5, '#eaf4ff', 'center', 800);
    txt(ctx, 'SAFE ZONE — keep the needle here', tx + tw * 0.5, y + 10, 13, '#eaffea', 'center', 800);
    txt(ctx, 'SNAP!', tx + tw * 0.94, y + 10, 12.5, '#ffe2e2', 'center', 800);
    const nx = tx + tw * Math.min(1, f.tension / 115);
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.moveTo(nx, y - 7); ctx.lineTo(nx - 8, y - 19); ctx.lineTo(nx + 8, y - 19); ctx.fill();
    ctx.fillRect(nx - 2, y - 4, 4, 28);
    // distance + stamina
    txt(ctx, 'Fish distance', x, y + 42, 13.5, '#bcd6ea', 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x + 104, y + 34, 210, 14, 7); ctx.fill();
    ctx.fillStyle = '#57b6ff'; rr(ctx, x + 104, y + 34, Math.max(8, 210 * Math.min(1, f.dist)), 14, 7); ctx.fill();
    txt(ctx, 'Fish stamina', x + 336, y + 42, 13.5, '#bcd6ea', 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; rr(ctx, x + 428, y + 34, 172, 14, 7); ctx.fill();
    ctx.fillStyle = '#e8873d'; rr(ctx, x + 428, y + 34, Math.max(8, 172 * f.stamina), 14, 7); ctx.fill();
    if (f.danger > 0.15) txt(ctx, '⚠ LINE ABOUT TO SNAP — RELEASE!', W / 2, y - 76, 24, '#ff8a7a', 'center', 900);
    else if (f.slack > 0.7) txt(ctx, '⚠ TOO SLACK — it will shake free, REEL!', W / 2, y - 76, 24, '#9adfff', 'center', 900);
  }
  if (G.phase === 'waiting') {
    txt(ctx, 'Watch the bobber… small dips are nibbles. Strike on the big dip + !',
      W / 2, H - 92, 19, '#ffffff', 'center', 700);
  }
  if (G.phase === 'bite') {
    txt(ctx, 'NOW! Click / SPACE to strike!', W / 2, H - 92, 30, '#ffd24a', 'center', 900);
  }
}

export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(6,16,30,0.45)'; ctx.fillRect(0, 0, W, H);
  const x = 290, y = 92, w = 700, h = 500;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(23,51,79,0.97)'); g.addColorStop(1, 'rgba(12,30,50,0.97)');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2.6; ctx.stroke();
  txt(ctx, '🏮 Lantern Tide', W / 2, y + 58, 56, '#ffd98a', 'center', 900);
  txt(ctx, '120 species · 8 waters · 12 baits · 10 rods · 8 rigs · 60 medals', W / 2, y + 104, 20, '#eaf4ff', 'center', 700);
  txt(ctx, 'Goal: fill the catch log with all 120 species — from Stickleback', W / 2, y + 146, 18, '#bcd6ea', 'center', 600);
  txt(ctx, 'to the Blue Marlin — and land a Legendary before the day is done.', W / 2, y + 172, 18, '#bcd6ea', 'center', 600);
  const lines = [
    '🖱  Hold mouse / SPACE to charge, release to cast (A/D sets the angle)',
    '👀  Watch the bobber: nibbles tease, the big dip + ! is the bite',
    '🎣  Strike fast for a Perfect Hook, then reel in bursts —',
    '      keep the tension needle in the green while the fish surges',
    '🌦  Dawn, dusk and rain bite best · match the bait to the fish',
    '🛒  Sell your basket, buy better rods, chase all 60 medals',
  ];
  lines.forEach((l, i) => txt(ctx, fit(ctx, l, w - 120, 17), x + 60, y + 216 + i * 31, 17, '#e6f2fc', 'left', 600));
  button(ctx, G, W / 2 - 150, y + h - 82, 300, 56, '▶  Start fishing', 'start', { size: 23, active: true });
}

export function drawSpots(ctx, G) {
  panelBox(ctx, 90, 78, 1100, 552, '🗺 Choose your water',
    '8 spots — each has its own species, depth and character. Dawn, dusk and rain bite best.');
  SPOTS.forEach((sp, i) => {
    const x = 118 + (i % 4) * 268, y = 168 + Math.floor(i / 4) * 212, w = 250, h = 192;
    const here = G.save.spot === i;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, sp.sky[0]); g.addColorStop(0.52, sp.sky[1]);
    g.addColorStop(0.54, sp.water[0]); g.addColorStop(1, sp.water[1]);
    ctx.fillStyle = g; rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = here ? '#ffd24a' : 'rgba(255,255,255,0.5)'; ctx.lineWidth = here ? 3.4 : 1.6; ctx.stroke();
    const pool = speciesAtSpot(i);
    pool.slice(0, 3).forEach((s, j) =>
      drawFish(ctx, x + 58 + j * 66, y + 118 + (j % 2) * 24, 74, j % 2 ? -1 : 1, s, { wiggle: G.t * 6 + j * 2 }));
    ctx.fillStyle = 'rgba(8,20,38,0.82)'; rr(ctx, x, y, w, 88, 14); ctx.fill();
    txt(ctx, `${i + 1}. ${sp.name}`, x + 14, y + 20, 19, here ? '#ffd24a' : '#fff', 'left', 800);
    wrap(ctx, sp.desc, w - 26, 13).forEach((ln, j) =>
      txt(ctx, ln, x + 14, y + 44 + j * 18, 13, '#cfe4f4', 'left', 600));
    ctx.fillStyle = 'rgba(8,20,38,0.85)'; rr(ctx, x, y + h - 30, w, 30, 14); ctx.fill();
    txt(ctx, fit(ctx, `${pool.length} species · depth ${sp.depth}${here ? ' · HERE' : ''}`, w - 26, 13, 700),
      x + 14, y + h - 15, 13, '#ffe9b8', 'left', 700);
    G.buttons.push({ x, y, w, h, action: 'spot:' + i });
  });
  button(ctx, G, W / 2 - 90, 588, 180, 40, 'Close [Esc]', 'close');
}

function shopRow(ctx, G, x, y, w, name, sub, right, action, state, h = 38) {
  ctx.fillStyle = state === 'equipped' ? 'rgba(232,135,61,0.32)'
    : state === 'owned' ? 'rgba(87,201,107,0.18)' : 'rgba(255,255,255,0.07)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.font = '800 14.5px "Segoe UI", system-ui, sans-serif';
  const textW = w - 24 - ctx.measureText(right).width;
  if (h >= 38) {
    txt(ctx, fit(ctx, name, textW, 14.5, 700), x + 10, y + 11, 14.5, '#f2f8ff', 'left', 700);
    wrap(ctx, sub, textW, 10.5).forEach((ln, j) =>
      txt(ctx, ln, x + 10, y + 23 + j * 10.5, 10.5, '#9fc4e0', 'left', 600));
  } else {
    txt(ctx, fit(ctx, name, textW, 14.5, 700), x + 10, y + h * 0.34, 14.5, '#f2f8ff', 'left', 700);
    txt(ctx, fit(ctx, sub, textW, 11.5), x + 10, y + h * 0.74, 11.5, '#9fc4e0', 'left', 600);
  }
  txt(ctx, right, x + w - 10, y + h / 2, 14.5, state === 'cant' ? '#ff9a8a' : '#ffd24a', 'right', 800);
  if (action) G.buttons.push({ x, y, w, h, action });
}

export function drawShop(ctx, G) {
  const s = G.save;
  panelBox(ctx, 56, 66, 1168, 584, '🛒 Tackle shop & fish market',
    `Coins ${s.coins.toLocaleString()} · basket ${s.basket.length} fish worth ${basketValue(s)}c · today so far ${s.dayValue}c`);
  // rods column
  txt(ctx, '🎣 RODS (10) — power + hook window', 84, 158, 17, '#ffd98a', 'left', 800);
  RODS.forEach((r, i) => {
    const owned = s.rodsOwned[i], eq = s.rod === i;
    shopRow(ctx, G, 84, 172 + i * 41, 352, r.name, `power ×${r.power} · window ${r.window}s · ${r.note}`,
      eq ? 'EQUIPPED' : owned ? 'equip' : `${r.price}c`, 'rod:' + i,
      eq ? 'equipped' : owned ? 'owned' : s.coins >= r.price ? '' : 'cant');
  });
  // lines + baits column
  txt(ctx, '🧵 LINE & HOOK RIGS (8) — snap ceiling', 456, 158, 17, '#ffd98a', 'left', 800);
  LINES.forEach((l, i) => {
    const owned = s.linesOwned[i], eq = s.line === i;
    shopRow(ctx, G, 456, 172 + i * 41, 352, l.name, `strength ${l.strength} · ${l.note}`,
      eq ? 'EQUIPPED' : owned ? 'equip' : `${l.price}c`, 'line:' + i,
      eq ? 'equipped' : owned ? 'owned' : s.coins >= l.price ? '' : 'cant');
  });
  txt(ctx, '🧺 YOUR BASKET', 456, 510, 17, '#ffd98a', 'left', 800);
  const bySpecies = {};
  for (const f of s.basket) { bySpecies[f.sp] = bySpecies[f.sp] || { n: 0, kg: 0, v: 0 };
    bySpecies[f.sp].n++; bySpecies[f.sp].kg += f.kg; bySpecies[f.sp].v += f.value; }
  const groups = Object.entries(bySpecies);
  const rows = groups.slice(0, 2);
  if (!rows.length) txt(ctx, 'Empty — go catch something!', 456, 536, 15, '#9fc4e0', 'left', 600);
  rows.forEach(([sp, d], i) =>
    txt(ctx, fit(ctx, `${SPECIES[sp].name} ×${d.n} · ${d.kg.toFixed(1)} kg · ${d.v}c`, 340, 14.5),
      456, 532 + i * 20, 14.5, '#e6f2fc', 'left', 600));
  if (groups.length > rows.length) {
    const rest = groups.slice(rows.length);
    const restN = rest.reduce((a, [, d]) => a + d.n, 0);
    const restV = rest.reduce((a, [, d]) => a + d.v, 0);
    txt(ctx, fit(ctx, `+ ${rest.length} more species (${restN} fish, ${restV}c) — included below`, 352, 13.5),
      456, 572, 13.5, '#9fc4e0', 'left', 600);
  }
  button(ctx, G, 456, 588, 352, 44, `💰 Sell all fish (+${basketValue(s)}c)`, 'sell',
    { active: s.basket.length > 0, size: 17 });
  // baits column
  txt(ctx, '🪱 BAITS (12) — match the fish', 828, 158, 17, '#ffd98a', 'left', 800);
  BAITS.forEach((b, i) => {
    const eq = s.bait === i;
    shopRow(ctx, G, 828, 172 + i * 34, 368, `${b.name}  ×${s.baitStock[i]}`, b.note,
      eq ? 'IN USE' : `buy ${b.price}c`, 'baitbuy:' + i, eq ? 'equipped' : s.coins >= b.price ? '' : 'cant', 31);
  });
  button(ctx, G, 828, 588, 368, 44, 'Close [Esc] — back to the water', 'close', { size: 16 });
}

export function drawLog(ctx, G) {
  const s = G.save;
  panelBox(ctx, 56, 66, 1168, 584, '📖 Catch log & medals',
    `Species ${speciesLogged(s)}/${SPECIES.length} · caught ${s.totalCaught} · heaviest ${s.heaviest.toFixed(1)} kg · ` +
    `today ${s.dayCaught} fish worth ${s.dayValue}c · best day ${s.bestDayValue}c · Lv ${s.level} (${s.xp}/${xpForLevel(s.level)} XP)`);
  // species grid 12 x 10 = all 120 species
  SPECIES.forEach((sp, i) => {
    const x = 84 + (i % 12) * 64, y = 142 + Math.floor(i / 12) * 46, w = 60, h = 43;
    const e = s.log[sp.id];
    ctx.fillStyle = e ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.035)';
    rr(ctx, x, y, w, h, 7); ctx.fill();
    ctx.strokeStyle = e ? RARITY_COLORS[sp.rarity] : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = e ? 1.8 : 1.1; ctx.stroke();
    if (e) {
      drawFish(ctx, x + w / 2, y + 12, 36, 1, sp, { wiggle: G.t * 5 + i });
      txt(ctx, fit(ctx, sp.name, w - 4, 8.5, 700), x + w / 2, y + 29, 8.5, '#f2f8ff', 'center', 700);
      txt(ctx, `×${e.count} · ${e.bestKg.toFixed(1)}kg`, x + w / 2, y + 39.5, 8.5, '#9fc4e0', 'center', 600);
    } else {
      txt(ctx, '?', x + w / 2, y + 17, 17, 'rgba(180,205,230,0.5)', 'center', 800);
      txt(ctx, RARITIES[sp.rarity], x + w / 2, y + 35, 8.5, RARITY_COLORS[sp.rarity], 'center', 700);
    }
  });
  txt(ctx, 'Rarity: Common · Uncommon · Rare · Epic · Legendary — far casts, right bait, dawn/dusk find the rare ones.',
    84, 622, 13.5, '#9fc4e0', 'left', 600);
  // medals: all 60 named, two columns of 30
  const mx = 868;
  txt(ctx, `🏅 MEDALS ${medalsEarned(s)}/${MEDALS.length}`, mx, 150, 17, '#ffd98a', 'left', 800);
  MEDALS.forEach((m, i) => {
    const x = mx + Math.floor(i / 30) * 168, y = 170 + (i % 30) * 14.6, got = s.medals[m.id];
    txt(ctx, got ? '🏅' : '·', x + 7, y, 11, got ? '#ffd24a' : '#5a748c', 'center', 700);
    txt(ctx, fit(ctx, m.name, 146, 11.5, got ? 700 : 600),
      x + 18, y, 11.5, got ? '#ffe9b8' : '#7d99b4', 'left', got ? 700 : 600);
  });
  button(ctx, G, mx, 604, 332, 38, 'Close [Esc]', 'close', { size: 16 });
}

// Combined shop + log for the screenshot (and a handy one-glance view).
export function drawShopLog(ctx, G) {
  const s = G.save;
  panelBox(ctx, 40, 66, 1200, 584, '🛒 Shop & 📖 catch log — what the day was worth',
    `120 species · 8 waters · 12 baits · 60 medals · Day ${s.day} · basket ${s.basket.length} fish (${basketValue(s)}c) · coins ${s.coins.toLocaleString()} · Lv ${s.level}`);
  txt(ctx, '🧺 TODAY\u2019S BASKET', 68, 160, 17, '#ffd98a', 'left', 800);
  const sorted = [...s.basket].sort((a, b) => b.value - a.value).slice(0, 8);
  sorted.forEach((f, i) => {
    const sp = SPECIES[f.sp];
    drawFish(ctx, 120, 188 + i * 37, 54, 1, sp, { wiggle: G.t * 5 + i * 2 });
    txt(ctx, fit(ctx, sp.name, 190, 15, 700), 156, 182 + i * 37, 15, RARITY_COLORS[sp.rarity], 'left', 700);
    txt(ctx, `${f.kg.toFixed(2)} kg · ${f.value}c`, 156, 200 + i * 37, 13, '#bcd6ea', 'left', 600);
  });
  if (s.basket.length > sorted.length) {
    const rest = [...s.basket].sort((a, b) => b.value - a.value).slice(sorted.length);
    txt(ctx, fit(ctx, `+ ${rest.length} more fish worth ${rest.reduce((a, f) => a + f.value, 0)}c — in the sell total`, 340, 13.5),
      68, 474, 13.5, '#9fc4e0', 'left', 600);
  }
  button(ctx, G, 68, 492, 330, 44, `💰 Sell all (+${basketValue(s)}c)`, 'sell', { active: true, size: 18 });
  txt(ctx, '🎣 GEAR IN USE', 68, 560, 15, '#ffd98a', 'left', 800);
  txt(ctx, fit(ctx, `${RODS[s.rod].name} ×${RODS[s.rod].power} · ${LINES[s.line].name}`, 340, 14.5),
    68, 584, 14.5, '#e6f2fc', 'left', 600);
  const nextRod = RODS.find((r, i) => !s.rodsOwned[i]);
  txt(ctx, fit(ctx, nextRod ? `Next: ${nextRod.name} — ${nextRod.price}c · power ×${nextRod.power}` : 'All rods owned!', 340, 14.5),
    68, 606, 14.5, '#bcd6ea', 'left', 600);
  txt(ctx, `🪱 Garden Worm ×${s.baitStock[0]} · Sweet Corn ×${s.baitStock[1]} · +10 baits`,
    68, 628, 12.5, '#9fc4e0', 'left', 600);
  // log grid right: all 120 species, 12 x 10
  txt(ctx, `📖 SPECIES LOG ${speciesLogged(s)}/${SPECIES.length}`, 440, 160, 17, '#ffd98a', 'left', 800);
  SPECIES.forEach((sp, i) => {
    const x = 440 + (i % 12) * 64, y = 176 + Math.floor(i / 12) * 38, w = 60, h = 35;
    const e = s.log[sp.id];
    ctx.fillStyle = e ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.035)';
    rr(ctx, x, y, w, h, 7); ctx.fill();
    ctx.strokeStyle = e ? RARITY_COLORS[sp.rarity] : 'rgba(255,255,255,0.14)'; ctx.lineWidth = e ? 1.8 : 1.1; ctx.stroke();
    if (e) { drawFish(ctx, x + w / 2, y + 14, 38, 1, sp, { wiggle: G.t * 5 + i });
      txt(ctx, `×${e.count}`, x + w / 2, y + 29.5, 10, '#cfe4f4', 'center', 700); }
    else txt(ctx, '?', x + w / 2, y + 18, 16, 'rgba(180,205,230,0.5)', 'center', 800);
  });
  txt(ctx, `🏅 MEDALS ${medalsEarned(s)}/${MEDALS.length}`, 440, 576, 16, '#ffd98a', 'left', 800);
  const got = MEDALS.filter(m => s.medals[m.id]);
  const medalLine = (list, suffix) => fit(ctx,
    (list.map(m => m.name).join(' · ') || 'None yet') + suffix, 760, 14);
  txt(ctx, medalLine(got.slice(0, 5), ''), 440, 598, 14, '#ffe9b8', 'left', 600);
  if (got.length > 5)
    txt(ctx, medalLine(got.slice(5, 10), got.length > 10 ? ` · +${got.length - 10} more` : ''),
      440, 618, 14, '#ffe9b8', 'left', 600);
  txt(ctx, `Heaviest ${s.heaviest.toFixed(1)} kg · perfect hooks ${s.perfects} · best day ${s.bestDayValue}c · Esc close`,
    440, 638, 13.5, '#bcd6ea', 'left', 600);
}

export function drawHelp(ctx, G) {
  panelBox(ctx, 240, 96, 800, 528, '❓ How to fish',
    'Read the water, not the button: timing and tension beat mashing.');
  const lines = [
    ['Cast', 'Hold mouse / SPACE to charge power, A/D sets angle, release to cast. Far casts reach rarer fish.'],
    ['Bite', 'Small dips are nibbles — wait. Big dip + ! is the bite: strike fast for a Perfect Hook (up to +25% value / +18% weight, capped).'],
    ['Fight', 'Hold to reel, release when the fish surges. Keep tension in the green: too high snaps the line, too slack lets it shake free.'],
    ['Fish', '120 species across 8 waters. Dashers run, jumpers leap, divers drag deep, spinners roll, lurkers wait then explode.'],
    ['Time', 'Dawn and dusk bite hardest; rain wakes fish, noon sun and fog slow them. Night brings legends. Wait 1h [T] to skip ahead.'],
    ['Bait', '12 baits — each species has a favourite. The log hints rarity; the shop notes say who loves what.'],
    ['Gear', '10 rods widen the hook window and reel faster; 8 rigs raise the snap ceiling. Sell fish to fund upgrades.'],
    ['Goal', 'Log all 120 species, earn 60 medals, reach level 15, land a Legendary. Progress saves automatically.'],
  ];
  lines.forEach(([k, v], i) => {
    txt(ctx, k, 286, 196 + i * 48, 17, '#ffd24a', 'left', 800);
    // simple two-line wrap
    const words = v.split(' '); let line = '', ly = 196 + i * 48;
    ctx.font = '600 15.5px "Segoe UI", system-ui, sans-serif';
    for (const word of words) {
      if (ctx.measureText(line + word).width > 620) { txt(ctx, line, 386, ly, 15.5, '#e6f2fc', 'left', 600); line = ''; ly += 21; }
      line += word + ' ';
    }
    txt(ctx, line, 386, ly, 15.5, '#e6f2fc', 'left', 600);
  });
  button(ctx, G, W / 2 - 90, 560, 180, 42, 'Close [Esc]', 'close');
}

export function drawCatchCard(ctx, G) {
  const c = G.catchCard; if (!c) return;
  const sp = c.species;
  ctx.fillStyle = 'rgba(6,16,30,0.45)'; ctx.fillRect(0, 0, W, H);
  const x = 390, y = 104, w = 500, h = 484;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#1b3d5e'); g.addColorStop(1, '#0e2238');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = RARITY_COLORS[sp.rarity]; ctx.lineWidth = 3.4; ctx.stroke();
  txt(ctx, c.perfect ? '✨ PERFECT HOOK! ✨' : '🎉 Caught!', W / 2, y + 42, 30,
    c.perfect ? '#ffd24a' : '#a8e6b8', 'center', 900);
  // water tank with the fish
  const wg = ctx.createLinearGradient(0, y + 76, 0, y + 256);
  wg.addColorStop(0, G.spotObj.water[0]); wg.addColorStop(1, G.spotObj.water[1]);
  ctx.fillStyle = wg; rr(ctx, x + 36, y + 76, w - 72, 180, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.6; ctx.stroke();
  drawFish(ctx, W / 2, y + 166, Math.min(330, fishLenFor(sp, c.kg) * 1.9), 1, sp, { wiggle: G.t * 6 });
  txt(ctx, fit(ctx, sp.name, w - 70, 34, 900), W / 2, y + 292, 34, '#fff', 'center', 900);
  txt(ctx, fit(ctx, `${RARITIES[sp.rarity]} · ${c.kg.toFixed(2)} kg · worth ${c.value} coins · +${c.xp} XP`, w - 70, 19, 700),
    W / 2, y + 330, 19, RARITY_COLORS[sp.rarity], 'center', 700);
  txt(ctx, fit(ctx, BEHAVIOURS[sp.behaviour], w - 70, 15.5), W / 2, y + 360, 15.5, '#bcd6ea', 'center', 600);
  txt(ctx, `Today: ${G.save.dayCaught} caught, worth ${G.save.dayValue}c · log ${speciesLogged(G.save)}/${SPECIES.length}`,
    W / 2, y + 388, 15.5, '#ffe9b8', 'center', 600);
  button(ctx, G, x + 36, y + h - 62, 200, 46, '🎣 Keep fishing', 'catch-close', { active: true, size: 17 });
  button(ctx, G, x + w - 236, y + h - 62, 200, 46, '🛒 Sell in shop', 'catch-shop', { size: 17 });
}
