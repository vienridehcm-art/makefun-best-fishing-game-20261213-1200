// cast-and-reel.js — cast physics, hook timing judgement and catch
// resolution (basket, log, XP, level-ups). Pure-ish: operates on the save.
import { SURFACE, castVelocity, rodTip } from './render-water-sky.js';
import { fishValue } from './fish-behaviour.js';
import { xpForLevel } from './save-progress.js';
import { checkMedals } from './catch-log-medals.js';
import { SPECIES } from './species-catalog.js';

export function launchCast(G) {
  const tip = rodTip(G);
  const { vx, vy } = castVelocity(G.power, G.angle);
  G.bobber = { x: tip.x, y: tip.y, vx, vy };
  G.phase = 'flying';
}
// Returns true on splashdown.
export function stepCast(G, dt) {
  const b = G.bobber;
  b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 620 * dt;
  if (b.y >= SURFACE && b.vy > 0) {
    b.y = SURFACE;
    G.castDepth = Math.max(0, Math.min(1, (b.x - 430) / 700));
    return true;
  }
  if (b.x > 1252) { b.x = 1252; b.y = SURFACE; G.castDepth = 1; return true; }
  return false;
}
// How good was the hook-set? Reaction seconds since the bite cue.
export function judgeHook(reaction, windowSec) {
  if (reaction <= 0.28) return 'perfect';
  if (reaction <= windowSec) return 'hooked';
  return 'missed';
}
// Bank a landed fish into the save. Returns {value, xp, leveled, medals}.
export function bankCatch(save, speciesIn, kgIn, { perfect, timeId, weatherId, spot }) {
  // Only a real catalogue row can enter the basket/log (id 0..119).
  const species = SPECIES[speciesIn && speciesIn.id] || SPECIES[0];
  const kg = Number.isFinite(+kgIn) && +kgIn > 0 ? +(+kgIn).toFixed(2) : species.minKg;
  const value = Math.round(fishValue(species, kg) * (perfect ? 1.25 : 1));
  save.basket.push({ sp: species.id, kg, value });
  const entry = save.log[species.id] || { count: 0, bestKg: 0 };
  entry.count++; entry.bestKg = Math.max(entry.bestKg, kg);
  save.log[species.id] = entry;
  save.totalCaught++; save.dayCaught++;
  save.dayValue += value;
  save.bestDayValue = Math.max(save.bestDayValue, save.dayValue);
  save.heaviest = Math.max(save.heaviest, kg);
  save.bestRarity = Math.max(save.bestRarity, species.rarity);
  save.spotsCaught[spot] = 1;
  if (perfect) save.perfects++;
  if (timeId === 'night') save.nightCaught++;
  if (timeId === 'dawn') save.dawnCaught = (save.dawnCaught || 0) + 1;
  if (timeId === 'dusk') save.duskCaught = (save.duskCaught || 0) + 1;
  if (weatherId === 'rain') save.rainCaught++;
  const rarityKey = ['commonCaught', 'uncommonCaught', 'rareCaught',
    'epicCaught', 'legendCaught'][species.rarity];
  save[rarityKey] = (save[rarityKey] || 0) + 1;
  save.bestValue = Math.max(save.bestValue || 0, value);
  save.bestDayCaught = Math.max(save.bestDayCaught || 0, save.dayCaught);
  const xp = 6 + species.rarity * 7 + Math.round(Math.min(30, kg * 2)) + (perfect ? 6 : 0);
  save.xp += xp;
  let leveled = false;
  while (save.xp >= xpForLevel(save.level)) {
    save.xp -= xpForLevel(save.level); save.level++; leveled = true;
    save.coins += 40 + save.level * 10;   // level-up purse
  }
  return { value, xp, leveled, medals: checkMedals(save) };
}
