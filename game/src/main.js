// main.js — Lantern Tide: 120 species (24 common, 30 uncommon, 32 rare,
// 22 epic, 12 legendary), 8 waters, 12 baits, 10 rods, 8 rigs, 60 medals. State machine + input + update loop; drawing lives in
// render-water-sky.js / render-fish-species.js / hud-panels.js, the bite and
// fight model in fish-behaviour.js, cast/hook/catch in cast-and-reel.js.
import { SPOTS } from './fishing-spots.js';
import { SPECIES, speciesAtSpot } from './species-catalog.js';
import { BAITS, RODS, LINES } from './tackle-shop.js';
import { WEATHERS, timeOf } from './day-cycle-weather.js';
import { pickSpecies, rollWeight, biteDelay, fightStep } from './fish-behaviour.js';
import { launchCast, stepCast, judgeHook, bankCatch } from './cast-and-reel.js';
import { loadSave, storeSave } from './save-progress.js';
import { checkMedals, MEDALS } from './catch-log-medals.js';
import { sfx, setMuted } from './sound-synth.js';
import { W, H, SURFACE, drawScene } from './render-water-sky.js';
import { drawFish, fishLenFor } from './render-fish-species.js';
import { drawHUD, drawMeters, drawTitle, drawSpots, drawShop, drawLog, drawShopLog, drawHelp, drawCatchCard, basketValue } from './hud-panels.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '7', 10) || 7;
function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const rng = mulberry32(seed * 2654435761);
const rand = shot ? rng : Math.random;

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = Math.floor(W * scale) + 'px';
  canvas.style.height = Math.floor(H * scale) + 'px';
}
addEventListener('resize', fitCanvas); fitCanvas();

const G = {
  save: loadSave(!shot), phase: 'title', panel: null, t: shot ? 2.3 : 0,
  hour: 6.6, weather: WEATHERS[0], weatherT: 95,
  power: 0, powerDir: 1, angle: 46, castDepth: 0.5, castX: 820,
  bobber: { x: 820, y: SURFACE, vx: 0, vy: 0 }, bobDip: 0,
  pending: null, pendingKg: 0, perfect: false,
  biteIn: 0, nibbleIn: 0, biteAge: 0, fight: null, holding: false,
  fishPos: null, lineTarget: null, ambient: [], particles: [], ripples: [],
  mouse: { x: -99, y: -99 }, buttons: [], toast: '', toastT: 0,
  hint: 'Hold + release to cast', catchCard: null,
  coverBanner: false, sunX: 1000, tipNow: null, frozen: !!shot,
};
Object.defineProperty(G, 'spotObj', { get: () => SPOTS[G.save.spot] });
Object.defineProperty(G, 'timeObj', { get: () => timeOf(G.hour) });
setMuted(G.save.muted);

function toast(msg, dur = 3.4) { G.toast = msg; G.toastT = dur; statusEl.textContent = msg; }
function save() { storeSave(G.save, !shot); }
function splash(x, y, n = 22, power = 1) {
  for (let i = 0; i < n; i++) G.particles.push({
    x: x + (rand() - 0.5) * 26, y, vx: (rand() - 0.5) * 190 * power,
    vy: -(90 + rand() * 230) * power, r: 1.6 + rand() * 3.2, age: 0, life: 0.55 + rand() * 0.5 });
  G.ripples.push({ x, y: SURFACE + 3, age: 0 });
}
function spawnAmbient() {
  const pool = speciesAtSpot(G.save.spot);
  if (!pool.length) { G.ambient = []; return; }
  G.ambient = Array.from({ length: 10 }, (_, i) => {
    const s = pool[Math.floor(rand() * pool.length)];
    return { species: s, x: 400 + rand() * 760, y: SURFACE + 52 + rand() * 210,
      len: 52 + rand() * 74, dir: rand() < 0.5 ? 1 : -1,
      speed: 14 + rand() * 30, phase: rand() * 9, i };
  });
}
spawnAmbient();

function toIdle(msg) {
  G.phase = 'idle'; G.pending = null; G.fight = null; G.fishPos = null;
  G.lineTarget = null; G.bobDip = 0; G.power = 0; G.holding = false;
  if (msg) toast(msg);
}
function startCharge() {
  if (G.save.baitStock[G.save.bait] <= 0) {
    toast(`Out of ${BAITS[G.save.bait].name}! Press B for another bait or visit the shop.`);
    return;
  }
  G.phase = 'charging'; G.power = 0; G.powerDir = 1;
}
function releaseCast() {
  G.save.baitStock[G.save.bait]--;
  launchCast(G); sfx.cast(); save();
}
function splashdown() {
  G.castX = G.bobber.x;
  const s = G.save;
  G.pending = pickSpecies(rand, { spot: s.spot, timeId: G.timeObj.id,
    weatherBite: G.weather.bite, bait: s.bait, castDepth: G.castDepth, rodPower: RODS[s.rod].power });
  G.pendingKg = rollWeight(rand, G.pending);
  G.biteIn = biteDelay(rand, { spotBite: G.spotObj.bite, timeBite: G.timeObj.bite,
    weatherBite: G.weather.bite, baitMatch: G.pending.bait === s.bait });
  G.nibbleIn = 0.9 + rand() * 1.6;
  G.phase = 'waiting'; sfx.splash(); splash(G.bobber.x, SURFACE, 16, 0.8);
}
function strike() {
  if (G.phase === 'waiting') {
    splash(G.bobber.x, SURFACE, 12, 0.7); sfx.escape();
    toIdle('Too soon — that was only a nibble. The fish bolted!');
    return;
  }
  if (G.phase !== 'bite') return;
  const verdict = judgeHook(G.biteAge, RODS[G.save.rod].window);
  if (verdict === 'missed') { sfx.escape(); toIdle('Too late — it spat the hook.'); return; }
  G.perfect = verdict === 'perfect';
  // Perfect Hook: up to +18% weight, capped at the catalogue maximum.
  if (G.perfect) G.pendingKg = +Math.min(G.pending.maxKg, G.pendingKg * 1.18).toFixed(2);
  G.phase = 'fight'; G.holding = true;
  G.fight = { dist: 0.42 + G.castDepth * 0.5, tension: 32, stamina: 1,
    surge: 0.6, surgeT: 0.7, jumpT: 0, danger: 0, slack: 0, spin: 0, outcome: null };
  sfx.hook(); splash(G.bobber.x, SURFACE, 26, 1.1);
  toast(G.perfect ? '✨ PERFECT HOOK! Now keep the tension in the green!'
    : 'Hooked! Reel in bursts — release when it surges!', 2.6);
}
function landFish() {
  const s = G.save, sp = G.pending, kg = G.pendingKg;
  const res = bankCatch(s, sp, kg, { perfect: G.perfect, timeId: G.timeObj.id,
    weatherId: G.weather.id, spot: s.spot });
  G.catchCard = { species: sp, kg, value: res.value, xp: res.xp, perfect: G.perfect };
  G.phase = 'caught'; G.fight = null; G.fishPos = null; G.lineTarget = null; G.holding = false;
  sfx.caught(); splash(452, SURFACE, 34, 1.25);
  if (res.leveled) setTimeout(() => toast(`⭐ Level ${s.level}! Purse of coins added.`), 600);
  if (res.medals.length) { sfx.medal();
    setTimeout(() => toast(`🏅 Medal: ${res.medals.map(m => m.name).join(' · ')}`, 4.2), res.leveled ? 1800 : 700); }
  save();
}
function pressAction() {
  if (G.panel || G.phase === 'title' || G.phase === 'caught') return;
  if (G.phase === 'idle') startCharge();
  else if (G.phase === 'waiting' || G.phase === 'bite') strike();
  else if (G.phase === 'fight') G.holding = true;
}
function releaseAction() {
  if (G.phase === 'charging') releaseCast();
  G.holding = false;
}

function doAction(action) {
  const s = G.save;
  sfx.click();
  if (action === 'start') { G.phase = 'idle'; toast('Hold to charge, release to cast. Dawn bites best!'); }
  else if (action === 'close') G.panel = null;
  else if (action.startsWith('panel:')) G.panel = action.slice(6);
  else if (action.startsWith('spot:')) {
    const spotIdx = +action.slice(5);
    if (!SPOTS[spotIdx]) return;
    s.spot = spotIdx; G.panel = null; toIdle(); spawnAmbient();
    toast(`📍 ${G.spotObj.name} — ${speciesAtSpot(s.spot).length} species live here. ${G.spotObj.desc}`, 4);
    save();
  } else if (action === 'bait') {
    for (let k = 1; k <= BAITS.length; k++) {
      const i = (s.bait + k) % BAITS.length;
      if (s.baitStock[i] > 0) { s.bait = i; toast(`🪱 Bait: ${BAITS[i].name} ×${s.baitStock[i]} — ${BAITS[i].note}`); break; }
      if (k === BAITS.length) toast('No bait left! Visit the shop [2].');
    }
    save();
  } else if (action === 'wait') {
    if (G.phase !== 'idle' && G.phase !== 'title') { toast('Finish this cast first.'); return; }
    advanceHour(1);
    toast(`⏩ ${G.timeObj.label}, ${G.weather.label}. ${G.weather.note}`, 3);
  } else if (action === 'mute') {
    s.muted = !s.muted; setMuted(s.muted); toast(s.muted ? '🔇 Sound off' : '🔊 Sound on'); save();
  } else if (action === 'sell') {
    if (!s.basket.length) { toast('Basket is empty.'); return; }
    const v = basketValue(s); s.coins += v;
    s.totalEarned = (s.totalEarned || 0) + v;
    s.fishSold = (s.fishSold || 0) + s.basket.length;
    s.basket = [];
    sfx.coin(); toast(`💰 Sold for ${v} coins. Balance ${s.coins.toLocaleString()}c.`);
    const fresh = checkMedals(s);
    if (fresh.length) { sfx.medal(); setTimeout(() => toast(`🏅 Medal: ${fresh.map(m => m.name).join(' · ')}`, 4), 900); }
    save();
  } else if (action.startsWith('rod:') || action.startsWith('line:')) {
    const isRod = action.startsWith('rod:');
    const i = +action.split(':')[1], item = isRod ? RODS[i] : LINES[i];
    if (!item) return;
    const owned = isRod ? s.rodsOwned : s.linesOwned;
    if (owned[i]) { if (isRod) s.rod = i; else s.line = i; toast(`Equipped ${item.name}.`); }
    else if (s.coins >= item.price) {
      s.coins -= item.price; owned[i] = 1; if (isRod) s.rod = i; else s.line = i;
      sfx.buy(); toast(`🛒 Bought & equipped ${item.name}!`);
    } else toast(`Need ${item.price}c for ${item.name} — sell some fish first.`);
    const freshGear = checkMedals(s);
    if (freshGear.length) { sfx.medal(); setTimeout(() => toast(`🏅 Medal: ${freshGear.map(m => m.name).join(' · ')}`, 4), 900); }
    save();
  } else if (action.startsWith('baitbuy:')) {
    const i = +action.split(':')[1];
    if (!BAITS[i]) return;
    if (s.coins >= BAITS[i].price) {
      s.coins -= BAITS[i].price; s.baitStock[i]++; s.bait = i; sfx.buy();
      toast(`🪱 ${BAITS[i].name} ×${s.baitStock[i]} — now in use.`);
    } else toast(`Need ${BAITS[i].price}c for ${BAITS[i].name}.`);
    const freshBait = checkMedals(s);
    if (freshBait.length) { sfx.medal(); setTimeout(() => toast(`🏅 Medal: ${freshBait.map(m => m.name).join(' · ')}`, 4), 900); }
    save();
  } else if (action === 'catch-close') { G.catchCard = null; toIdle(); }
  else if (action === 'catch-shop') { G.catchCard = null; toIdle(); G.panel = 'shop'; }
}
function advanceHour(h) {
  G.hour += h;
  if (G.hour >= 29) {
    G.hour -= 24; const s = G.save;
    s.day++; s.dayCaught = 0; s.dayValue = 0;
    toast(`🌅 Day ${s.day} dawns on Lantern Tide.`, 3.6); save();
  }
  if (rand() < 0.4) G.weather = WEATHERS[Math.floor(rand() * WEATHERS.length)];
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('mousemove', e => { G.mouse = canvasPos(e); });
canvas.addEventListener('mousedown', e => {
  G.mouse = canvasPos(e);
  const hit = [...G.buttons].reverse().find(b =>
    G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h);
  if (hit) { doAction(hit.action); return; }
  pressAction();
});
addEventListener('mouseup', releaseAction);
addEventListener('keydown', e => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); pressAction(); }
  else if (k === 'a' || k === 'arrowleft') G.angle = Math.max(24, G.angle - 3);
  else if (k === 'd' || k === 'arrowright') G.angle = Math.min(68, G.angle + 3);
  else if (k === '1') G.panel = G.panel === 'spots' ? null : 'spots';
  else if (k === '2') G.panel = G.panel === 'shop' ? null : 'shop';
  else if (k === '3') G.panel = G.panel === 'log' ? null : 'log';
  else if (k === 'h') G.panel = G.panel === 'help' ? null : 'help';
  else if (k === 'b') doAction('bait');
  else if (k === 't') doAction('wait');
  else if (k === 'm') doAction('mute');
  else if (k === 'escape') { G.panel = null; if (G.phase === 'caught') { G.catchCard = null; toIdle(); } }
  else if (k === 'enter' && G.phase === 'title') doAction('start');
});
addEventListener('keyup', e => { if (e.key === ' ') releaseAction(); });

function update(dt) {
  if (G.frozen) return;
  G.t += dt;
  G.toastT = Math.max(0, G.toastT - dt);
  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1190) { f.x = 1190; f.dir = -1; }
    if (f.x < 380) { f.x = 380; f.dir = 1; }
  }
  for (const p of G.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; }
  G.particles = G.particles.filter(p => p.age < p.life);
  for (const r of G.ripples) r.age += dt;
  G.ripples = G.ripples.filter(r => r.age < 1.6);
  if (G.panel || G.phase === 'title') { G.hint = 'Esc close · 1 spots · 2 shop · 3 log'; return; }

  advanceHour(dt / 28);
  G.weatherT -= dt;
  if (G.weatherT <= 0) {
    G.weatherT = 75 + rand() * 55;
    G.weather = WEATHERS[[0, 0, 1, 2, 3][Math.floor(rand() * 5)]];
    toast(`🌦 Weather turns: ${G.weather.label}. ${G.weather.note}`, 3);
  }
  G.bobDip *= Math.pow(0.02, dt);   // spring back

  if (G.phase === 'idle') G.hint = 'Hold + release to cast · A/D angle';
  else if (G.phase === 'charging') {
    G.power += G.powerDir * dt * 88;
    if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
    G.hint = 'Release to cast — far = rarer fish!';
  } else if (G.phase === 'flying') {
    if (stepCast(G, dt)) splashdown();
    G.lineTarget = { x: G.bobber.x, y: G.bobber.y };
    G.hint = '…';
  } else if (G.phase === 'waiting') {
    G.lineTarget = { x: G.bobber.x, y: SURFACE };
    G.biteIn -= dt; G.nibbleIn -= dt;
    if (G.nibbleIn <= 0 && G.biteIn > 0.7) {
      G.nibbleIn = 0.8 + rand() * 1.8; G.bobDip = 6 + rand() * 5;
      G.ripples.push({ x: G.bobber.x, y: SURFACE + 3, age: 0 }); sfx.nibble();
    }
    if (G.biteIn <= 0) {
      G.phase = 'bite'; G.biteAge = 0; G.bobDip = 17;
      splash(G.bobber.x, SURFACE, 18, 0.9); sfx.bite();
    }
    G.hint = 'Wait for the big dip + !';
  } else if (G.phase === 'bite') {
    G.lineTarget = { x: G.bobber.x, y: SURFACE };
    G.biteAge += dt; G.bobDip = 15 + Math.sin(G.t * 22) * 4;
    if (G.biteAge > RODS[G.save.rod].window + 0.25) {
      sfx.escape(); toIdle('Too slow — it felt the hook and left.');
    }
    G.hint = 'NOW! Click / SPACE!';
  } else if (G.phase === 'fight') {
    const f = G.fight, wasJumping = f.jumpT > 0;
    fightStep(f, dt, { reeling: G.holding, species: G.pending, kg: G.pendingKg,
      rodPower: RODS[G.save.rod].power, lineStrength: LINES[G.save.line].strength, rng: rand });
    if (G.holding && rand() < dt * 9) sfx.reel();
    const len = fishLenFor(G.pending, G.pendingKg);
    const fx = 448 + f.dist * (G.castX - 448);
    let fy = SURFACE + 44, ang = Math.sin(G.t * 3.2) * 0.14;
    if (f.jumpT > 0) {
      const p = 1 - f.jumpT / 0.85;
      fy = SURFACE + 30 - Math.sin(p * Math.PI) * 128;
      ang = -0.7 + p * 1.5;
      if (!wasJumping) { splash(fx, SURFACE, 24, 1.1); sfx.jump(); }
    } else if (wasJumping) splash(fx, SURFACE, 24, 1.1);
    G.fishPos = { x: fx, y: fy, len, angle: ang, dir: -1 };
    G.lineTarget = { x: fx - len * 0.48, y: fy };
    G.hint = 'Hold = reel · release on surge';
    if (f.outcome === 'caught') landFish();
    else if (f.outcome === 'snapped') { sfx.escape(); splash(fx, SURFACE, 20, 1); toIdle('💥 SNAP! The line parted — ease off during surges, or buy a stronger rig.'); }
    else if (f.outcome === 'shook') { sfx.escape(); toIdle('It shook free in the slack. Keep gentle tension on.'); }
  } else if (G.phase === 'caught') G.hint = 'Keep fishing or sell in shop [2]';
}

function render() {
  drawScene(ctx, G);
  // the hooked / biting fish itself, over the water
  if ((G.phase === 'fight' || G.phase === 'bite') && G.fishPos && G.pending) {
    const f = G.fishPos;
    drawFish(ctx, f.x, f.y, f.len, f.dir, G.pending,
      { angle: f.angle, wiggle: G.t * 11 });
  }
  drawHUD(ctx, G);
  if (!G.panel && G.phase !== 'title') drawMeters(ctx, G);
  if (G.phase === 'title' && !G.panel) drawTitle(ctx, G);
  if (G.phase === 'caught') drawCatchCard(ctx, G);
  if (G.panel === 'spots') drawSpots(ctx, G);
  else if (G.panel === 'shop') drawShop(ctx, G);
  else if (G.panel === 'log') drawLog(ctx, G);
  else if (G.panel === 'shop-log') drawShopLog(ctx, G);
  else if (G.panel === 'help') drawHelp(ctx, G);
}

// ---- deterministic screenshot staging (?shot=cover|bite|fight|shop-log&seed=N)
function stageShot() {
  const s = G.save;
  // Build the staged save by actually banking catches through bankCatch
  // (which prices with fishValue), so basket value, day value, log counts,
  // total caught, heaviest, level and medals all agree with each other.
  const richSave = (logCount, basketSpec) => {
    const bank = (sp, kg, i) => bankCatch(s, sp, kg, {
      perfect: i % 3 === 0, timeId: i % 4 === 0 ? 'night' : 'dusk',
      weatherId: i % 5 === 0 ? 'rain' : 'clear', spot: sp.spots[0] });
    SPECIES.slice(0, logCount).forEach((sp, i) => {
      for (let j = 0; j < 1 + (i % 5); j++) {
        const frac = 0.35 + 0.13 * ((i + j) % 5);
        bank(sp, +(sp.minKg + frac * (sp.maxKg - sp.minKg)).toFixed(2), i + j);
      }
    });
    // previous days' fish were sold; today starts empty on day 4
    s.basket = []; s.dayCaught = 0; s.dayValue = 0; s.day = 4;
    for (const [id, kg] of basketSpec) bank(SPECIES[id], kg, 1);
    s.bestDayValue = s.dayValue + 184;
    s.coins = 1840;
    s.rod = 3; s.line = 3; s.rodsOwned = [1, 1, 1, 1]; s.linesOwned = [1, 1, 1, 1];
    s.baitStock = [18, 9, 7, 5, 6, 4, 3, 5, 4, 2, 2, 1];
    checkMedals(s);
  };
  const basket = [[19, 3.2], [16, 2.8], [13, 0.4], [4, 1.9],
    [10, 1.2], [27, 0.09], [21, 1.6], [8, 0.9]];
  if (shot === 'cover') {
    richSave(68, basket.slice(0, 7));
    s.spot = 0; s.bait = 3; G.hour = 18.35; G.weather = WEATHERS[0];
    G.phase = 'fight'; G.coverBanner = true;
    G.pending = SPECIES[19]; G.pendingKg = 3.2; G.castX = 880;
    G.fight = { dist: 0.52, tension: 57, stamina: 0.62, surge: 1, surgeT: 1, jumpT: 0.45, danger: 0, slack: 0, outcome: null };
    G.fishPos = { x: 672, y: SURFACE - 92, len: 168, angle: -0.42, dir: -1 };
    G.lineTarget = { x: 672 - 80, y: SURFACE - 92 };
    splash(672, SURFACE, 30, 1.15); splash(612, SURFACE, 14, 0.8);
    G.hint = 'Hold = reel · release on surge';
  } else if (shot === 'bite') {
    richSave(68, basket.slice(0, 4));
    s.spot = 1; s.bait = 5; G.hour = 7.2; G.weather = WEATHERS[1];
    G.phase = 'bite'; G.biteAge = 0.1; G.bobDip = 16;
    G.bobber = { x: 836, y: SURFACE, vx: 0, vy: 0 }; G.castX = 836;
    G.pending = SPECIES[10]; G.pendingKg = 1.2;
    G.fishPos = { x: 884, y: SURFACE + 52, len: 118, angle: 0.5, dir: -1 };
    G.lineTarget = { x: 836, y: SURFACE };
    splash(836, SURFACE, 22, 1);
    G.hint = 'NOW! Click / SPACE!';
    toast('🌧 Rain at dawn — the trout are feeding!', 99);
  } else if (shot === 'fight') {
    richSave(68, basket.slice(0, 6));
    s.spot = 2; s.bait = 8; G.hour = 15.4; G.weather = WEATHERS[0];
    G.phase = 'fight';
    G.pending = SPECIES[32]; G.pendingKg = 6.4; G.castX = 980;
    G.fight = { dist: 0.58, tension: 76, stamina: 0.48, surge: 1.4, surgeT: 1, jumpT: 0.4, danger: 0, slack: 0, outcome: null };
    G.fishPos = { x: 756, y: SURFACE - 78, len: 196, angle: -0.55, dir: -1 };
    G.lineTarget = { x: 756 - 94, y: SURFACE - 78 };
    splash(756, SURFACE, 36, 1.3); splash(690, SURFACE, 16, 0.9);
    G.hint = 'Hold = reel · release on surge';
    toast('Red Drum surging — ease off, then reel!', 99);
  } else if (shot === 'spots') {
    s.spot = 0; G.phase = 'idle'; G.panel = 'spots';
  } else if (shot === 'shop-log') {
    richSave(68, basket);
    s.spot = 6; s.bait = 4; G.hour = 18.1; G.weather = WEATHERS[0];
    G.phase = 'idle'; G.panel = 'shop-log';
    G.hint = 'Esc close · 1 spots · 2 shop · 3 log';
  }
  spawnAmbient();
  // pre-age splash particles so the frozen frame shows them mid-air
  for (const p of G.particles) { const a = 0.16 + rand() * 0.22; p.age = a;
    p.x += p.vx * a; p.y += p.vy * a + 310 * a * a; }
  for (const r of G.ripples) r.age = 0.35 + rand() * 0.5;
}
if (shot) stageShot();
statusEl.textContent = 'Lantern Tide fishing game. Hold mouse or space to charge a cast, release to cast, strike on the bite, reel keeping tension in the green.';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
