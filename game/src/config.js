// config.js — every tunable number in Emberlight Cove lives here:
// the cove's fishing spots, the shop's gear, and the sky palettes that
// carry the day from first light to lantern-lit dusk.

export const VIEW = { width: 1280, height: 720 };
export const WATERLINE = 408;          // y of the water surface, design pixels
export const DOCK_EDGE = 300;          // x where the dock ends and open water begins
export const DAY_START = 5.5 * 60;     // minutes after midnight: 05:30
export const DAY_END = 21 * 60;        // the lanterns come on at 21:00
export const CAST_MINUTES = 24;        // each cast moves the clock this far

// Three spots along the cove. Deeper water holds heavier fish but the
// cast must travel further and the fight runs longer.
export const SPOTS = [
  {
    id: 'shallows', name: 'Pier Shallows', key: '1',
    blurb: 'Warm sand, quick bites, small bright fish.',
    depth: 0.32, castRange: [380, 760], biteSpeed: 1.25, sizeBias: 0.8,
    kelp: 0.15, unlock: 0,
  },
  {
    id: 'kelp', name: 'Kelp Garden', key: '2',
    blurb: 'Green shadows. Patient fish, better prices.',
    depth: 0.58, castRange: [560, 980], biteSpeed: 1.0, sizeBias: 1.0,
    kelp: 1.0, unlock: 0,
  },
  {
    id: 'channel', name: 'Deep Channel', key: '3',
    blurb: 'Cold dark water where the old ones cruise.',
    depth: 0.92, castRange: [760, 1180], biteSpeed: 0.78, sizeBias: 1.35,
    kelp: 0.35, unlock: 200,
  },
];

// Rods change how far the cast flies and how much tension the line
// forgives; baits tilt which species come sniffing.
export const RODS = [
  { id: 'willow', name: 'Willow Switch', price: 0,   castBonus: 0,   tensionCap: 1.0,  reelSpeed: 1.0,
    blurb: 'A bent willow branch and good intentions.' },
  { id: 'ashwood', name: 'Ashwood Rod', price: 140,  castBonus: 70,  tensionCap: 1.18, reelSpeed: 1.12,
    blurb: 'Seasoned ash, cork grip, honest flex.' },
  { id: 'emberglass', name: 'Emberglass Rod', price: 420, castBonus: 140, tensionCap: 1.38, reelSpeed: 1.28,
    blurb: 'Amber glass blank that sings under load.' },
];

export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', price: 0,   tags: ['small', 'bright'],
    blurb: 'Yesterday\u2019s loaf. The little ones approve.' },
  { id: 'shrimp', name: 'Brine Shrimp', price: 90,  tags: ['silver', 'swift'],
    blurb: 'Pink and twitching. Silver fish cannot resist.' },
  { id: 'glowworm', name: 'Glowworm Lure', price: 300, tags: ['deep', 'dusk'],
    blurb: 'It glows. Things in the dark notice.' },
];

// Sky and water palettes keyed by hour; the renderer blends between
// neighbouring stops so dawn melts into noon and noon into ember dusk.
export const SKY_STOPS = [
  { hour: 5.5,  skyTop: '#2e3a5c', skyMid: '#7a6a8f', skyLow: '#f2a56b', sun: '#ffd9a0',
    waterTop: '#4a5f7d', waterDeep: '#1d2c44', hillFar: '#4b4a6e', hillNear: '#33354f', glow: 0.85 },
  { hour: 8,    skyTop: '#5f9fd6', skyMid: '#a8cfe8', skyLow: '#fdeec9', sun: '#fff3c4',
    waterTop: '#5d93b8', waterDeep: '#24506e', hillFar: '#7d9bb5', hillNear: '#4e6f86', glow: 0.55 },
  { hour: 13,   skyTop: '#3f8fd2', skyMid: '#8fc7ea', skyLow: '#e8f6ff', sun: '#ffffff',
    waterTop: '#4d97c4', waterDeep: '#1c4d70', hillFar: '#84a9c4', hillNear: '#527a94', glow: 0.4 },
  { hour: 17.5, skyTop: '#4a6fa5', skyMid: '#d98e6a', skyLow: '#ffb36b', sun: '#ffcf87',
    waterTop: '#527a9e', waterDeep: '#223c5c', hillFar: '#6a5f7d', hillNear: '#403d5c', glow: 0.8 },
  { hour: 19.5, skyTop: '#2c2a52', skyMid: '#8a4a6b', skyLow: '#ff8a5c', sun: '#ffb37a',
    waterTop: '#3d4f73', waterDeep: '#16233d', hillFar: '#453a5e', hillNear: '#2b2745', glow: 1.0 },
  { hour: 21,   skyTop: '#141a33', skyMid: '#2c3358', skyLow: '#5c4a6e', sun: '#e8ecff',
    waterTop: '#26365a', waterDeep: '#0d1626', hillFar: '#232946', hillNear: '#171c33', glow: 0.35 },
];

export function paletteAt(hour) {
  const stops = SKY_STOPS;
  if (hour <= stops[0].hour) return stops[0];
  for (let i = 1; i < stops.length; i++) {
    if (hour <= stops[i].hour) {
      const a = stops[i - 1], b = stops[i];
      const t = (hour - a.hour) / (b.hour - a.hour);
      const out = { hour };
      for (const k of Object.keys(a)) {
        if (k === 'hour') continue;
        out[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : mixHex(a[k], b[k], t);
      }
      return out;
    }
  }
  return stops[stops.length - 1];
}

export function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
  return `rgb(${r},${g},${bl})`;
}

export function formatClock(minutes) {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatCoins(n) {
  return `${Math.round(n)} coins`;
}
