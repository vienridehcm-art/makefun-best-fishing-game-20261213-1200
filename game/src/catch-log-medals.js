// catch-log-medals.js — 60 medals/quests checked against the real save state
// after every catch, sale and purchase. speciesLogged is the ONE definition
// of "species in the log" — the HUD, the log panel and these medals all call
// it, so the counts can never disagree, and stray keys (120, 999, -1, ...)
// in a hand-edited save count for nothing.
import { SPECIES } from './species-catalog.js';

export const speciesLogged = (s) => Object.keys(s.log || {})
  .filter(k => Number.isInteger(+k) && +k >= 0 && +k < SPECIES.length).length;
export const spotsLogged = (s) => Object.keys(s.spotsCaught || {})
  .filter(k => Number.isInteger(+k) && +k >= 0 && +k < 8).length;
export const medalsEarned = (s) => MEDALS.filter(m => s.medals && s.medals[m.id]).length;
const owned = (arr) => (Array.isArray(arr) ? arr.filter(Boolean).length : 0);

export const MEDALS = [
  { id:'first',    name:'First Cast',        desc:'Catch your first fish',            test:s=>s.totalCaught>=1 },
  { id:'ten',      name:'Ten in the Basket', desc:'Catch 10 fish in all',             test:s=>s.totalCaught>=10 },
  { id:'fifty',    name:'Fifty Fins',        desc:'Catch 50 fish in all',             test:s=>s.totalCaught>=50 },
  { id:'hundred',  name:'Centurion Angler',  desc:'Catch 100 fish in all',            test:s=>s.totalCaught>=100 },
  { id:'twohundred',name:'Two Hundred Tides',desc:'Catch 200 fish in all',            test:s=>s.totalCaught>=200 },
  { id:'fivehundred',name:'Five Hundred Fins',desc:'Catch 500 fish in all',           test:s=>s.totalCaught>=500 },
  { id:'species10',name:'Field Guide I',     desc:'Log 10 different species',         test:s=>speciesLogged(s)>=10 },
  { id:'species25',name:'Field Guide II',    desc:'Log 25 different species',         test:s=>speciesLogged(s)>=25 },
  { id:'species45',name:'Field Guide III',   desc:'Log 45 different species',         test:s=>speciesLogged(s)>=45 },
  { id:'all60',    name:'Half the Tide',     desc:'Log 60 different species',         test:s=>speciesLogged(s)>=60 },
  { id:'species90',name:'Field Guide IV',    desc:'Log 90 different species',         test:s=>speciesLogged(s)>=90 },
  { id:'all120',   name:'The Complete Tide', desc:'Log all 120 species',              test:s=>speciesLogged(s)>=SPECIES.length },
  { id:'common50', name:'Everyday Angler',   desc:'Catch 50 Common fish',             test:s=>s.commonCaught>=50 },
  { id:'uncommon50',name:'Beyond the Ordinary',desc:'Catch 50 Uncommon fish',         test:s=>s.uncommonCaught>=50 },
  { id:'rare',     name:'Rare Find',         desc:'Catch a Rare fish',                test:s=>s.bestRarity>=2 },
  { id:'rare10',   name:'Rare Company',      desc:'Catch 10 Rare fish',               test:s=>s.rareCaught>=10 },
  { id:'rare25',   name:'Collector of Rares',desc:'Catch 25 Rare fish',               test:s=>s.rareCaught>=25 },
  { id:'epic',     name:'Epic Encounter',    desc:'Catch an Epic fish',               test:s=>s.bestRarity>=3 },
  { id:'epic10',   name:'Epic Season',       desc:'Catch 10 Epic fish',               test:s=>s.epicCaught>=10 },
  { id:'epic25',   name:'Legend in the Making',desc:'Catch 25 Epic fish',             test:s=>s.epicCaught>=25 },
  { id:'legend',   name:'Living Legend',     desc:'Catch a Legendary fish',           test:s=>s.bestRarity>=4 },
  { id:'legend3',  name:'Thrice Blessed',    desc:'Catch 3 Legendary fish',           test:s=>s.legendCaught>=3 },
  { id:'legend5',  name:'Keeper of Legends', desc:'Catch 5 Legendary fish',           test:s=>s.legendCaught>=5 },
  { id:'big5',     name:'Heavy Hands',       desc:'Land a fish over 5 kg',            test:s=>s.heaviest>=5 },
  { id:'big15',    name:'Back Breaker',      desc:'Land a fish over 15 kg',           test:s=>s.heaviest>=15 },
  { id:'big40',    name:'Sea Monster',       desc:'Land a fish over 40 kg',           test:s=>s.heaviest>=40 },
  { id:'big80',    name:'Leviathan',         desc:'Land a fish over 80 kg',           test:s=>s.heaviest>=80 },
  { id:'perfect',  name:'Perfect Hook',      desc:'Hook within a heartbeat',          test:s=>s.perfects>=1 },
  { id:'perfect10',name:'Lightning Wrist',   desc:'10 Perfect Hooks',                 test:s=>s.perfects>=10 },
  { id:'perfect25',name:'Hair-Trigger',      desc:'25 Perfect Hooks',                 test:s=>s.perfects>=25 },
  { id:'perfect50',name:'One With the Bobber',desc:'50 Perfect Hooks',                test:s=>s.perfects>=50 },
  { id:'rich',     name:'Coin Purse',        desc:'Hold 1,000 coins at once',         test:s=>s.coins>=1000 },
  { id:'rich5k',   name:'Tide Merchant',     desc:'Hold 5,000 coins at once',         test:s=>s.coins>=5000 },
  { id:'rich15k',  name:'Harbour Baron',     desc:'Hold 15,000 coins at once',        test:s=>s.coins>=15000 },
  { id:'earned1k', name:'First Takings',     desc:'Earn 1,000 coins selling fish',    test:s=>s.totalEarned>=1000 },
  { id:'earned10k',name:'Market Regular',    desc:'Earn 10,000 coins selling fish',   test:s=>s.totalEarned>=10000 },
  { id:'earned50k',name:'Fish Market Royalty',desc:'Earn 50,000 coins selling fish',  test:s=>s.totalEarned>=50000 },
  { id:'sold10',   name:'Off to Market',     desc:'Sell 10 fish in all',              test:s=>s.fishSold>=10 },
  { id:'sold50',   name:'Stall Holder',      desc:'Sell 50 fish in all',              test:s=>s.fishSold>=50 },
  { id:'sold150',  name:'Wholesale Tide',    desc:'Sell 150 fish in all',             test:s=>s.fishSold>=150 },
  { id:'value500', name:'Golden Catch',      desc:'Land one fish worth 500 coins',    test:s=>s.bestValue>=500 },
  { id:'value2000',name:'Treasure of the Deep',desc:'Land one fish worth 2,000 coins',test:s=>s.bestValue>=2000 },
  { id:'spots4',   name:'Four Waters',       desc:'Catch a fish at 4 different spots',test:s=>spotsLogged(s)>=4 },
  { id:'spots',    name:'Eight Waters',      desc:'Catch a fish at every spot',       test:s=>spotsLogged(s)>=8 },
  { id:'night',    name:'Night Owl',         desc:'Catch 5 fish at night',            test:s=>s.nightCaught>=5 },
  { id:'night25',  name:'Moonlight Angler',  desc:'Catch 25 fish at night',           test:s=>s.nightCaught>=25 },
  { id:'rain',     name:'Rain Walker',       desc:'Catch 5 fish in the rain',         test:s=>s.rainCaught>=5 },
  { id:'rain25',   name:'Storm Chaser',      desc:'Catch 25 fish in the rain',        test:s=>s.rainCaught>=25 },
  { id:'dawn10',   name:'First Light',       desc:'Catch 10 fish at dawn',            test:s=>s.dawnCaught>=10 },
  { id:'dusk10',   name:'Lantern Hour',      desc:'Catch 10 fish at dusk',            test:s=>s.duskCaught>=10 },
  { id:'level5',   name:'Seasoned Angler',   desc:'Reach angler level 5',             test:s=>s.level>=5 },
  { id:'level10',  name:'Master of the Tide',desc:'Reach angler level 10',            test:s=>s.level>=10 },
  { id:'level15',  name:'Grandmaster Angler',desc:'Reach angler level 15',            test:s=>s.level>=15 },
  { id:'day500',   name:'Golden Day',        desc:'Earn 500 coins of fish in a day',  test:s=>s.bestDayValue>=500 },
  { id:'day1500',  name:'Day of Days',       desc:'Earn 1,500 coins of fish in a day',test:s=>s.bestDayValue>=1500 },
  { id:'daycount15',name:'Full Basket Day',  desc:'Catch 15 fish in a single day',    test:s=>s.bestDayCaught>=15 },
  { id:'rods5',    name:'Rod Collector',     desc:'Own 5 different rods',             test:s=>owned(s.rodsOwned)>=5 },
  { id:'rods10',   name:'The Full Rack',     desc:'Own all 10 rods',                  test:s=>owned(s.rodsOwned)>=10 },
  { id:'lines8',   name:'Rigged for Anything',desc:'Own all 8 line/hook rigs',        test:s=>owned(s.linesOwned)>=8 },
  { id:'baits12',  name:'Full Tackle Box',   desc:'Hold all 12 baits at once',        test:s=>(s.baitStock||[]).filter(n=>n>0).length>=12 },
];
export function checkMedals(save) {
  const fresh = [];
  for (const m of MEDALS) if (!save.medals[m.id] && m.test(save)) { save.medals[m.id] = 1; fresh.push(m); }
  return fresh;
}
