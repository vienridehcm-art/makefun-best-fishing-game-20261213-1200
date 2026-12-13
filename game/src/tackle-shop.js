// tackle-shop.js — 12 baits, 10 rods, 8 line/hook rigs. Stats are real:
// rod power widens the hook window and reels faster, line strength raises the
// tension ceiling before a snap, bait match multiplies a species' bite weight.
export const BAITS = [
  { name:'Garden Worm',    price:2,  note:'The classic. Everything nibbles.' },
  { name:'Sweet Corn',     price:2,  note:'Roach, dace and grayling love it.' },
  { name:'Bread Flake',    price:3,  note:'Surface feeders rise for it.' },
  { name:'Boilie',         price:6,  note:'Carp and koi cannot resist.' },
  { name:'Shrimp',         price:6,  note:'Sea fish strike it hard.' },
  { name:'Silver Spinner', price:9,  note:'Trout and salmon chase the flash.' },
  { name:'Stinkbait',      price:7,  note:'Catfish and eels follow the smell.' },
  { name:'Live Minnow',    price:10, note:'Predators: pike, bass, gar.' },
  { name:'Crab Chunk',     price:9,  note:'Drum, grouper and sturgeon.' },
  { name:'Trolling Lure',  price:14, note:'Tuna, marlin, swordfish.' },
  { name:'Glow Squid',     price:16, note:'Deep-sea lights draw deep fish.' },
  { name:'Crystal Fly',    price:18, note:'Rare fish rise to the impossible.' },
];
export const RODS = [
  { name:'Bamboo Pole',      price:0,    power:1.0, window:0.85, note:'Grandfather\u2019s pole. Honest.' },
  { name:'Willow Rod',       price:60,   power:1.12, window:0.92, note:'Light and forgiving.' },
  { name:'Fibreglass Rod',   price:140,  power:1.25, window:1.0,  note:'A proper all-rounder.' },
  { name:'Carbon Rod',       price:300,  power:1.4,  window:1.08, note:'Crisp hook-sets.' },
  { name:'Tournament Rod',   price:560,  power:1.55, window:1.16, note:'Built for trophies.' },
  { name:'Deep-Sea Rod',     price:900,  power:1.7,  window:1.2,  note:'Winches tuna from the dark.' },
  { name:'Lantern Rod',      price:1350, power:1.85, window:1.28, note:'Its tip glows at dusk.' },
  { name:'Aurora Rod',       price:2000, power:2.0,  window:1.36, note:'Shimmers like northern light.' },
  { name:'Dragonbone Rod',   price:3000, power:2.2,  window:1.45, note:'Feels alive in the hand.' },
  { name:'Rod of the Tide King', price:5000, power:2.45, window:1.55, note:'The sea itself leans closer.' },
];
export const LINES = [
  { name:'Twine + Tin Hook',   price:0,    strength:62,  note:'Snaps if you bully it.' },
  { name:'Nylon 4 lb',         price:40,   strength:70,  note:'Fine for panfish.' },
  { name:'Nylon 8 lb',         price:90,   strength:78,  note:'Handles a good carp.' },
  { name:'Fluorocarbon 12 lb', price:180,  strength:85,  note:'Nearly invisible.' },
  { name:'Braided 20 lb',      price:340,  strength:91,  note:'No stretch, all feel.' },
  { name:'Braided 40 lb',      price:620,  strength:96,  note:'For pike and drum.' },
  { name:'Titanium Leader',    price:1100, strength:101, note:'Teeth meet their match.' },
  { name:'Starlight Silk',     price:2200, strength:108, note:'Woven under a full moon.' },
];
