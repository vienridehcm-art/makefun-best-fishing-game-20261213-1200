// day-cycle-weather.js — 6 times of day and 4 weathers. Both feed the bite
// model: dawn/dusk and light rain are prime; noon sun and fog slow things.
export const TIMES = [
  { id:'dawn',      label:'Dawn',      from:5,  to:8,  bite:1.35, sky:['#3a4a7a','#ff9a5c'], sun:0.12 },
  { id:'morning',   label:'Morning',   from:8,  to:11, bite:1.15, sky:['#57a8e0','#dff4ff'], sun:0.4 },
  { id:'noon',      label:'Noon',      from:11, to:14, bite:0.8,  sky:['#3f9fe0','#eafaff'], sun:0.95 },
  { id:'afternoon', label:'Afternoon', from:14, to:17, bite:1.0,  sky:['#5aa8d8','#ffeec8'], sun:0.65 },
  { id:'dusk',      label:'Dusk',      from:17, to:20, bite:1.4,  sky:['#2b2f5e','#ff7a4d'], sun:0.08 },
  { id:'night',     label:'Night',     from:20, to:29, bite:0.95, sky:['#0a1030','#24305e'], sun:-1 },
];
export const WEATHERS = [
  { id:'clear', label:'Clear', bite:1.0,  note:'Calm water, honest bites.' },
  { id:'rain',  label:'Rain',  bite:1.3,  note:'Rain wakes the fish up.' },
  { id:'wind',  label:'Wind',  bite:0.85, note:'Chop hides your bobber.' },
  { id:'fog',   label:'Fog',   bite:0.9,  note:'Muffled, mysterious, slow.' },
];
export const timeOf = (hour) => {
  const h = ((hour % 24) + 24) % 24;
  return TIMES.find(t => (t.to <= 24 ? (h >= t.from && h < t.to) : (h >= t.from || h < t.to - 24))) || TIMES[5];
};
export const fmtClock = (hour) => {
  const h = Math.floor(((hour % 24) + 24) % 24), m = Math.floor((hour % 1) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
};
