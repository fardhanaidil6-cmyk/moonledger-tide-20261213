// The moon runs this dock: eight phases, and the tide that follows them.
// Which fish bite tonight is decided here and in the fish catalog.
'use strict';

const MOON_PHASES = [
  { name: 'New Moon',        lit: 0.04, biteRate: 0.85, note: 'dark water, shy fish' },
  { name: 'Waxing Crescent', lit: 0.22, biteRate: 0.95, note: 'first silver on the swell' },
  { name: 'First Quarter',   lit: 0.50, biteRate: 1.05, note: 'half-lit, honest fishing' },
  { name: 'Waxing Gibbous',  lit: 0.78, biteRate: 1.15, note: 'the ledger fills faster' },
  { name: 'Full Moon',       lit: 1.00, biteRate: 1.35, note: 'everything hunts tonight' },
  { name: 'Waning Gibbous',  lit: 0.78, biteRate: 1.15, note: 'fat fish, slow water' },
  { name: 'Last Quarter',    lit: 0.50, biteRate: 1.05, note: 'deep fish rise late' },
  { name: 'Waning Crescent', lit: 0.22, biteRate: 0.95, note: 'last light, rare visitors' },
];

// Tide is a slow sine of the night clock: -1 low water, +1 high water.
function tideLevelAt(nightClock) {
  return Math.sin(nightClock * 0.11);
}

function tideName(level) {
  if (level > 0.55) return 'High tide';
  if (level > 0.12) return 'Rising tide';
  if (level < -0.55) return 'Low tide';
  if (level < -0.12) return 'Falling tide';
  return 'Slack tide';
}

// How well a fish's preferred tide matches the water right now (0..1).
function tideMatch(fish, level) {
  const d = Math.abs(fish.tide - level);
  return Math.max(0, 1 - d * 0.55);
}
