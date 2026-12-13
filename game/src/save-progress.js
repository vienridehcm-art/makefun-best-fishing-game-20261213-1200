// save-progress.js — localStorage persistence (skipped in screenshot mode).
// A save is untrusted input (older builds, hand edits, corruption): every
// catalogue index and count is range-checked on load so no species/spot/rod/
// line/bait index can ever point outside its catalogue and crash a panel,
// and the log/medal counts can never exceed 120 species / 60 medals.
// Save key stays v1: species indices 0-59 are unchanged (new species were
// appended), and new counters default to 0 on old saves.
import { SPECIES } from './species-catalog.js';
import { SPOTS } from './fishing-spots.js';
import { BAITS, RODS, LINES } from './tackle-shop.js';
import { MEDALS } from './catch-log-medals.js';
const KEY = 'lantern-tide-save-v1';
export function freshSave() {
  return {
    coins: 120, level: 1, xp: 0, spot: 0, rod: 0, line: 0, bait: 0,
    rodsOwned: [1], linesOwned: [1], baitStock: [12, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    basket: [],           // {sp, kg, value}
    log: {},              // speciesId -> {count, bestKg}
    medals: {}, spotsCaught: {},
    totalCaught: 0, perfects: 0, heaviest: 0, bestRarity: -1,
    nightCaught: 0, rainCaught: 0, day: 1, dayValue: 0, bestDayValue: 0,
    dayCaught: 0, muted: false,
    commonCaught: 0, uncommonCaught: 0, rareCaught: 0, epicCaught: 0,
    legendCaught: 0, dawnCaught: 0, duskCaught: 0, bestValue: 0,
    bestDayCaught: 0, totalEarned: 0, fishSold: 0,
  };
}
const num = (v, fallback, min = 0, max = 1e9) =>
  Number.isFinite(+v) ? Math.min(max, Math.max(min, +v)) : fallback;
const idx = (v, len, fallback = 0) =>
  Number.isInteger(+v) && +v >= 0 && +v < len ? +v : fallback;
export function sanitizeSave(raw) {
  const s = Object.assign(freshSave(), raw && typeof raw === 'object' ? raw : {});
  s.coins = Math.floor(num(s.coins, 120));
  s.level = Math.max(1, Math.floor(num(s.level, 1, 1, 999)));
  s.xp = Math.floor(num(s.xp, 0));
  while (s.xp >= xpForLevel(s.level)) { s.xp -= xpForLevel(s.level); s.level++; }
  s.spot = idx(s.spot, SPOTS.length);
  s.rod = idx(s.rod, RODS.length);
  s.line = idx(s.line, LINES.length);
  s.bait = idx(s.bait, BAITS.length);
  const owned = (arr, len, equipped) => {
    const out = Array.from({ length: len }, (_, i) => (Array.isArray(arr) && arr[i] ? 1 : 0));
    out[0] = 1; out[equipped] = 1; return out;
  };
  s.rodsOwned = owned(s.rodsOwned, RODS.length, s.rod);
  s.linesOwned = owned(s.linesOwned, LINES.length, s.line);
  s.baitStock = Array.from({ length: BAITS.length },
    (_, i) => Math.floor(num(Array.isArray(s.baitStock) ? s.baitStock[i] : 0, 0, 0, 99999)));
  s.basket = (Array.isArray(s.basket) ? s.basket : [])
    .filter(f => f && Number.isInteger(+f.sp) && +f.sp >= 0 && +f.sp < SPECIES.length)
    .slice(0, 500)
    .map(f => ({ sp: +f.sp, kg: +num(f.kg, 0.1, 0.01, 999).toFixed(2),
      value: Math.floor(num(f.value, 1, 0)) }));
  const log = {};
  if (s.log && typeof s.log === 'object')
    for (const [k, e] of Object.entries(s.log)) {
      const id = idx(k, SPECIES.length, -1);
      if (id >= 0 && e && typeof e === 'object')
        log[id] = { count: Math.max(1, Math.floor(num(e.count, 1, 1))),
          bestKg: +num(e.bestKg, 0.1, 0.01, 999).toFixed(2) };
    }
  s.log = log;
  const medals = {};
  if (s.medals && typeof s.medals === 'object')
    for (const m of MEDALS) if (s.medals[m.id]) medals[m.id] = 1;
  s.medals = medals;
  const spots = {};
  if (s.spotsCaught && typeof s.spotsCaught === 'object')
    for (const k of Object.keys(s.spotsCaught)) {
      const id = idx(k, SPOTS.length, -1); if (id >= 0) spots[id] = 1;
    }
  s.spotsCaught = spots;
  for (const k of ['totalCaught', 'perfects', 'nightCaught', 'rainCaught',
    'dayValue', 'bestDayValue', 'dayCaught', 'commonCaught', 'uncommonCaught',
    'rareCaught', 'epicCaught', 'legendCaught', 'dawnCaught', 'duskCaught',
    'bestValue', 'bestDayCaught', 'totalEarned', 'fishSold'])
    s[k] = Math.floor(num(s[k], 0));
  s.heaviest = +num(s.heaviest, 0, 0, 999).toFixed(2);
  s.bestRarity = Math.floor(num(s.bestRarity, -1, -1, 4));
  s.day = Math.max(1, Math.floor(num(s.day, 1, 1)));
  s.muted = !!s.muted;
  return s;
}
export function loadSave(enabled) {
  if (!enabled) return freshSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return freshSave();
    return sanitizeSave(JSON.parse(raw));
  } catch { return freshSave(); }
}
export function storeSave(save, enabled) {
  if (!enabled) return;
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* full/blocked: play on */ }
}
export function xpForLevel(level) { return 60 + (level - 1) * 55; }
