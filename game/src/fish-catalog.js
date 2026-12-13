// Twenty-four named fish. Sixteen regulars plus one legendary per moon
// phase: the legend only bites under its own moon, and fights like it.
'use strict';

// phases: moon phase indices that favour this fish. tide: -1 low .. +1 high.
// strength: how hard it surges in the tension fight. size: draw scale.
const FISH_CATALOG = [
  { name:'Dockside Minnow',   minKg:0.1, maxKg:0.4,  coins:3,   phases:[0,1,2,3,4,5,6,7], tide:0.0,  strength:0.25, size:0.45, color:'#9fd8d2', belly:'#e8f6f0' },
  { name:'Lantern Sprat',     minKg:0.2, maxKg:0.6,  coins:5,   phases:[1,2,3],             tide:0.3,  strength:0.35, size:0.55, color:'#f2c96b', belly:'#fff3cf' },
  { name:'Teal Gudgeon',      minKg:0.3, maxKg:0.9,  coins:7,   phases:[2,3,5,6],           tide:-0.2, strength:0.4,  size:0.6,  color:'#2fa8a0', belly:'#c9efe4' },
  { name:'Moonmilk Herring',  minKg:0.4, maxKg:1.1,  coins:9,   phases:[3,4,5],             tide:0.5,  strength:0.5,  size:0.7,  color:'#cfd8e6', belly:'#ffffff' },
  { name:'Brine Perch',       minKg:0.5, maxKg:1.6,  coins:12,  phases:[0,2,6],             tide:-0.5, strength:0.6,  size:0.75, color:'#5b8f6e', belly:'#e3eed3' },
  { name:'Copper Bream',      minKg:0.6, maxKg:2.0,  coins:15,  phases:[1,3,5,7],           tide:0.1,  strength:0.65, size:0.85, color:'#c97e4a', belly:'#f6ddba' },
  { name:'Velvet Eel',        minKg:0.8, maxKg:2.6,  coins:20,  phases:[0,7],               tide:-0.7, strength:0.8,  size:1.0,  color:'#3c4a72', belly:'#9fb0d8', long:true },
  { name:'Starfall Trout',    minKg:0.7, maxKg:2.2,  coins:22,  phases:[4,5],               tide:0.6,  strength:0.85, size:0.9,  color:'#7fb2d9', belly:'#eaf4ff', spots:true },
  { name:'Kelpback Cod',      minKg:1.2, maxKg:3.8,  coins:26,  phases:[5,6,7],             tide:-0.3, strength:0.95, size:1.05, color:'#6e7f4f', belly:'#dde3c2' },
  { name:'Ink Squid',         minKg:0.9, maxKg:2.8,  coins:30,  phases:[0,1,7],             tide:0.4,  strength:0.9,  size:0.95, color:'#8a6bb8', belly:'#e2d4f5', squid:true },
  { name:'Amber Jack',        minKg:1.5, maxKg:4.5,  coins:38,  phases:[3,4],               tide:0.8,  strength:1.15, size:1.1,  color:'#e0a83e', belly:'#fff0c4' },
  { name:'Ghost Ray',         minKg:2.0, maxKg:6.0,  coins:48,  phases:[0,4],               tide:-0.8, strength:1.2,  size:1.25, color:'#aebfd4', belly:'#f2f6fb', ray:true },
  { name:'Scarlet Snapper',   minKg:1.8, maxKg:5.2,  coins:55,  phases:[2,3,4],             tide:0.2,  strength:1.3,  size:1.15, color:'#d9534a', belly:'#ffd9c9' },
  { name:'Storm Mackerel',    minKg:2.2, maxKg:6.5,  coins:66,  phases:[5,6],               tide:0.9,  strength:1.45, size:1.2,  color:'#4a7fa5', belly:'#d9ecf7', stripes:true },
  { name:'Golden Koi of the Pier', minKg:1.0, maxKg:3.0, coins:90, phases:[4],           tide:0.0,  strength:1.1,  size:1.0,  color:'#f5b921', belly:'#fff6d8', spots:true },
  { name:'Abyss Lanternfish', minKg:1.4, maxKg:4.0,  coins:110, phases:[0,7],               tide:-0.9, strength:1.5,  size:1.05, color:'#22304f', belly:'#5f7fb8', glow:true },
  // One legendary per moon phase — index in this list matches its phase.
  { name:'The Unlit Leviathan',   minKg:9,  maxKg:14, coins:400, phases:[0], tide:-0.6, strength:2.2, size:1.9, color:'#1d2b45', belly:'#54698c', legendary:true, phase:0 },
  { name:'Crescentfin',           minKg:6,  maxKg:10, coins:340, phases:[1], tide:0.3,  strength:2.0, size:1.7, color:'#bfe3e0', belly:'#ffffff', legendary:true, phase:1 },
  { name:'The Half-Moon Halibut', minKg:8,  maxKg:12, coins:360, phases:[2], tide:-0.2, strength:2.1, size:1.8, color:'#8fa3b8', belly:'#eef3f8', legendary:true, phase:2, ray:true },
  { name:'Gibbous Goliath',       minKg:10, maxKg:15, coins:420, phases:[3], tide:0.6,  strength:2.3, size:2.0, color:'#7a6a4f', belly:'#e8dcc0', legendary:true, phase:3 },
  { name:'The Moon Itself (a fish)', minKg:12, maxKg:18, coins:600, phases:[4], tide:0.0, strength:2.5, size:2.2, color:'#f4ecd2', belly:'#ffffff', legendary:true, phase:4, glow:true },
  { name:'Waning Widow',          minKg:7,  maxKg:11, coins:380, phases:[5], tide:0.4,  strength:2.1, size:1.75, color:'#5c4a6e', belly:'#cbb8dd', legendary:true, phase:5, long:true },
  { name:'Quarterdeck Kraken Jr.',minKg:9,  maxKg:13, coins:440, phases:[6], tide:-0.4, strength:2.4, size:1.9, color:'#9a4a5e', belly:'#f0cdd4', legendary:true, phase:6, squid:true },
  { name:'The Last Light Angler', minKg:8,  maxKg:12, coins:460, phases:[7], tide:-0.8, strength:2.3, size:1.85, color:'#2c3e5e', belly:'#7d94b8', legendary:true, phase:7, glow:true },
];

// Weighted pick for tonight: phase favour, tide match and bait all count.
// bait: 0 worm (steady), 1 shrimp (heavier fish), 2 glow lure (rare fish).
function pickFishForTonight(phaseIndex, tide, bait, rand) {
  let total = 0;
  const weights = FISH_CATALOG.map(fish => {
    let w = 10;
    if (fish.legendary) {
      if (fish.phase !== phaseIndex) return 0;
      w = bait === 2 ? 1.9 : 0.45;   // the glow lure is how legends are found
    } else {
      if (fish.phases.includes(phaseIndex)) w *= 2.4;
      if (bait === 1 && fish.maxKg > 2) w *= 1.9;
      if (bait === 2 && fish.coins >= 48) w *= 2.2;
      if (bait === 0 && fish.coins <= 15) w *= 1.6;
    }
    w *= 0.35 + tideMatch(fish, tide);
    total += w;
    return w;
  });
  let roll = rand() * total;
  for (let i = 0; i < FISH_CATALOG.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return FISH_CATALOG[i];
  }
  return FISH_CATALOG[0];
}

function rollCatchWeight(fish, rand) {
  // Skew light: most fish are ordinary, the odd one is a story.
  const t = Math.pow(rand(), 1.6);
  return fish.minKg + t * (fish.maxKg - fish.minKg);
}

function coinsForCatch(fish, kg) {
  const mid = (fish.minKg + fish.maxKg) / 2;
  return Math.max(1, Math.round(fish.coins * (0.55 + 0.65 * (kg / mid))));
}
