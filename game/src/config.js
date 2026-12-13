// Reefline Atoll — shared constants: the lagoon's geometry, the length of a
// fishing day, and the four palettes the sky and sea drift through as the
// sun crosses the atoll. Everything is drawn in code; there are no assets.

export const VIEW = { width: 1280, height: 720 };
export const SURFACE_Y = 398;          // where sky ends and lagoon begins
export const BOAT_X = 300;             // centre of the little outrigger boat
export const ROD_TIP = { x: 512, y: 252 };
export const DAY_SECONDS = 240;        // one fishing day, morning to sunset
export const CAST_MIN_X = 560;         // nearest a bobber may land
export const CAST_MAX_X = 1210;        // farthest a fully charged cast reaches

export const PHASES = [
  { name: 'Morning',   skyTop: '#5ec8f2', skyLow: '#cdeffd', seaTop: '#2ec4c6', seaDeep: '#0a6e8c', sunX: 190,  sunY: 150, glow: 'rgba(255,244,190,0.55)' },
  { name: 'Midday',    skyTop: '#2fa9ec', skyLow: '#b8ecff', seaTop: '#19c8c0', seaDeep: '#076b8f', sunX: 640,  sunY: 92,  glow: 'rgba(255,250,205,0.65)' },
  { name: 'Afternoon', skyTop: '#3d9be0', skyLow: '#ffe3b3', seaTop: '#17b3b8', seaDeep: '#0a5f83', sunX: 1010, sunY: 150, glow: 'rgba(255,226,160,0.6)' },
  { name: 'Sunset',    skyTop: '#7a6fd0', skyLow: '#ffb37a', seaTop: '#2a9db4', seaDeep: '#173f6e', sunX: 1160, sunY: 300, glow: 'rgba(255,170,110,0.7)' },
];

export const WEATHERS = [
  { id: 'calm',   label: 'Calm lagoon',   bobAmp: 2,  surge: 0.85, wind: 0 },
  { id: 'breeze', label: 'Trade breeze',  bobAmp: 5,  surge: 1.0,  wind: 1 },
  { id: 'chop',   label: 'Reef chop',     bobAmp: 9,  surge: 1.2,  wind: 2 },
];

export const UPGRADES = [
  { id: 'rod',  name: 'Bamboo Rod',   icon: '🎣', blurb: 'Longer casts, gentler tension', costs: [60, 140, 300] },
  { id: 'line', name: 'Silk Line',    icon: '🧵', blurb: 'Holds far longer in the red',   costs: [50, 120, 260] },
  { id: 'bait', name: 'Golden Bait',  icon: '✨', blurb: 'Rare fish come to look',        costs: [70, 160, 340] },
];

export const KEYS_HELP = [
  ['Mouse', 'aim the cast along the lagoon'],
  ['Hold + release', 'charge power, then cast'],
  ['Click / Space', 'hook when the bobber dips!'],
  ['Hold / release', 'reel in — watch the tension meter'],
  ['Tab / J', 'catch journal & day ledger'],
  ['B', 'dockside shop (rod, line, bait)'],
  ['H', 'help'], ['P', 'pause'], ['M', 'mute'], ['R', 'restart the day'],
];

export function lerp(a, b, t) { return a + (b - a) * t; }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
/** Blend two #rrggbb colours, returning an rgb() string for canvas fills. */
export function mixColour(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}

/** The palette for a moment of the day: progress 0 (dawn) to 1 (sunset). */
export function paletteAt(progress) {
  const scaled = clamp(progress, 0, 0.999) * (PHASES.length - 1);
  const i = Math.floor(scaled), t = scaled - i;
  const a = PHASES[i], b = PHASES[Math.min(i + 1, PHASES.length - 1)];
  return {
    name: t < 0.5 ? a.name : b.name,
    skyTop: mixColour(a.skyTop, b.skyTop, t), skyLow: mixColour(a.skyLow, b.skyLow, t),
    seaTop: mixColour(a.seaTop, b.seaTop, t), seaDeep: mixColour(a.seaDeep, b.seaDeep, t),
    sunX: lerp(a.sunX, b.sunX, t), sunY: lerp(a.sunY, b.sunY, t),
    glow: t < 0.5 ? a.glow : b.glow,
  };
}
