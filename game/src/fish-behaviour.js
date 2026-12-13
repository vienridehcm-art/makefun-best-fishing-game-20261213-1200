// fish-behaviour.js — who bites, when, and how hard they fight.
// Pure functions (rng injected) so the logic can be unit-tested headlessly.
import { SPECIES, speciesAtSpot } from './species-catalog.js';

// Weighted pick: rarity is rare, the right bait / favourite hour / weather
// and a longer cast (deeper water) all tilt the odds toward bigger fish.
export function pickSpecies(rng, { spot, timeId, weatherBite, bait, castDepth, rodPower }) {
  const pool = speciesAtSpot(spot);
  if (!pool.length) return SPECIES[0];   // out-of-range spot can never crash the cast
  let total = 0;
  const weights = pool.map(s => {
    let w = [100, 42, 15, 4.5, 1.1][s.rarity];
    if (s.bait === bait) w *= 3.2;
    if (s.times.includes(timeId)) w *= 2.1;
    w *= 0.75 + weatherBite * 0.25;
    if (s.rarity >= 2) w *= 0.45 + castDepth * 0.9;          // far casts reach rare fish
    if (s.rarity >= 3) w *= 0.7 + rodPower * 0.25;           // better rods, better fish
    total += w; return w;
  });
  let roll = Math.min(1, Math.max(0, rng())) * total;
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

export function rollWeight(rng, s) {
  // Skewed toward small; a perfect hook nudges the size up (applied by caller).
  const t = Math.pow(rng(), 1.6);
  return +(s.minKg + (s.maxKg - s.minKg) * t).toFixed(2);
}
export const fishValue = (s, kg) => Math.max(1, Math.round(kg * s.coinsPerKg * (1 + s.rarity * 0.22)));

// Seconds until the real bite: prime time/weather/bait shorten the wait.
export function biteDelay(rng, { spotBite, timeBite, weatherBite, baitMatch }) {
  const rate = spotBite * timeBite * weatherBite * (baitMatch ? 1.45 : 1);
  return Math.min(11, Math.max(1.6, (3.2 + rng() * 6.5) / rate));
}

// One fight tick. Returns the mutated fight object.
// fight: {dist 0..1, tension 0..115, stamina, surge, surgeT, jumpT, danger, slack}
// reeling: player holding. Read the fish: reeling into a surge spikes tension.
export function fightStep(f, dt, { reeling, species, kg, rodPower, lineStrength, rng }) {
  const str = species.strength / 60 * (0.7 + Math.min(1.6, kg / Math.max(1, species.maxKg)) * 0.6);
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    const b = species.behaviour;
    f.surgeT = b === 'lurker' ? 2.2 + rng() * 2.4 : 1.1 + rng() * 1.7;
    f.surge = (b === 'dasher' ? 1.5 : b === 'lurker' ? 1.9 : b === 'diver' ? 1.25
      : b === 'spinner' ? 1.15 : b === 'jumper' ? 1.05 : 0.8) * (0.55 + rng() * 0.8);
    if (b === 'jumper' && rng() < 0.55) f.jumpT = 0.85;
    if (b === 'spinner') f.spin = (f.spin || 0) + Math.PI * 2;
    if (reeling) f.tension += f.surge * 7 * str;   // caught reeling into the surge: spike
  }
  f.jumpT = Math.max(0, (f.jumpT || 0) - dt);
  const surgeNow = f.surge * Math.max(0, Math.sin(Math.min(1, f.surgeT / 1.4) * Math.PI));
  const tired = 1 - f.stamina * 0.55;                       // fish tires as stamina drains
  if (reeling) {
    f.tension += dt * (23 + surgeNow * 48 * str * tired) / (0.75 + rodPower * 0.3);
    f.dist -= dt * 0.09 * rodPower * (f.tension > 88 ? 0.35 : 1) / (0.5 + str * 0.5);
    f.stamina = Math.max(0, f.stamina - dt * 0.058 * (0.6 + rodPower * 0.4));
  } else {
    f.tension -= dt * 46;
    f.dist += dt * 0.016 * surgeNow * str * tired;          // it runs while you rest
    f.stamina = Math.min(1, f.stamina + dt * 0.012);
  }
  f.tension = Math.max(0, Math.min(118, f.tension));
  f.dist = Math.max(0, Math.min(1.15, f.dist));
  f.danger = f.tension > lineStrength ? f.danger + dt : Math.max(0, f.danger - dt * 2);
  f.slack = f.tension < 7 && f.dist > 0.12 ? f.slack + dt : Math.max(0, f.slack - dt * 2);
  f.outcome = f.dist <= 0.015 ? 'caught'
    : f.danger > 0.85 ? 'snapped'
    : f.slack > 2.6 ? 'shook' : null;
  return f;
}
export { SPECIES };
