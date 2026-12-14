// species.js — the fish of Emberlight Cove: who lives where, when they
// feed, what they are worth, and how to draw each one with canvas paths
// so every species reads at a glance, even shrunk into a screenshot.

export const SPECIES = [
  { id: 'ember-minnow', name: 'Ember Minnow', rarity: 1, tags: ['small', 'bright'],
    spots: ['shallows', 'kelp'], hours: [5.5, 21], weightKg: [0.05, 0.3], coinsPerKg: 34,
    body: '#f28c4b', belly: '#ffd9a8', fin: '#d96a35', pattern: 'stripe', depth: 0.34, tail: 'fork',
    note: 'A spark with fins. First catch of most childhoods.' },
  { id: 'glass-perch', name: 'Glass Perch', rarity: 1, tags: ['small', 'silver'],
    spots: ['shallows', 'kelp'], hours: [6, 19], weightKg: [0.1, 0.6], coinsPerKg: 26,
    body: '#b8d4e2', belly: '#eef7fa', fin: '#7fb2c9', pattern: 'bands', depth: 0.52, tail: 'fan',
    note: 'You can nearly read through it. Nearly.' },
  { id: 'copper-koi', name: 'Copper Koi', rarity: 2, tags: ['bright'],
    spots: ['shallows'], hours: [7, 18], weightKg: [0.4, 1.6], coinsPerKg: 32,
    body: '#e8e3d8', belly: '#f7f2e8', fin: '#d97b4f', pattern: 'patches', depth: 0.42, tail: 'veil',
    note: 'Escaped from somebody\u2019s pond generations ago. Thriving.' },
  { id: 'swift-darter', name: 'Swift Darter', rarity: 2, tags: ['silver', 'swift'],
    spots: ['kelp', 'channel'], hours: [5.5, 12], weightKg: [0.2, 0.9], coinsPerKg: 46,
    body: '#8fd0c2', belly: '#e6f6f0', fin: '#3f9d8a', pattern: 'stripe', depth: 0.26, tail: 'fork',
    note: 'Dawn hunter. Blink and the ripple is empty.' },
  { id: 'kelp-grouper', name: 'Kelp Grouper', rarity: 2, tags: ['deep'],
    spots: ['kelp'], hours: [8, 20], weightKg: [0.8, 3.2], coinsPerKg: 30,
    body: '#5d7d4f', belly: '#c9d6a8', fin: '#425c38', pattern: 'mottle', depth: 0.5, tail: 'round',
    note: 'Wears the garden it lives in. Grumpy about it.' },
  { id: 'lantern-eel', name: 'Lantern Eel', rarity: 3, tags: ['deep', 'dusk'],
    spots: ['kelp', 'channel'], hours: [17, 21], weightKg: [0.5, 2.0], coinsPerKg: 64,
    body: '#3d4a7a', belly: '#8a97c9', fin: '#2b3560', pattern: 'glowdots', depth: 0.2, tail: 'ribbon',
    note: 'Carries its own light into the dark water.' },
  { id: 'sunset-trout', name: 'Sunset Trout', rarity: 3, tags: ['bright', 'swift'],
    spots: ['shallows', 'kelp'], hours: [16.5, 20.5], weightKg: [0.6, 2.4], coinsPerKg: 56,
    body: '#e2703a', belly: '#f9c784', fin: '#b34a24', pattern: 'speckle', depth: 0.38, tail: 'fork',
    note: 'Only feeds while the sky is on fire.' },
  { id: 'moonfin', name: 'Moonfin', rarity: 3, tags: ['silver', 'dusk'],
    spots: ['channel', 'kelp'], hours: [18, 21], weightKg: [0.7, 2.8], coinsPerKg: 62,
    body: '#c9d4ea', belly: '#f2f5fc', fin: '#93a7d4', pattern: 'crescent', depth: 0.46, tail: 'veil',
    note: 'A crescent of pale silver along each flank.' },
  { id: 'old-bramble', name: 'Old Brambleback', rarity: 4, tags: ['deep'],
    spots: ['channel'], hours: [5.5, 21], weightKg: [3.5, 9.0], coinsPerKg: 42,
    body: '#6b5a44', belly: '#b8a888', fin: '#4d4030', pattern: 'mottle', depth: 0.55, tail: 'round',
    note: 'Scarred, whiskered, and older than the dock.' },
  { id: 'emberlight-leviathan', name: 'Emberlight Leviathan', rarity: 5, tags: ['deep', 'dusk'],
    spots: ['channel'], hours: [18.5, 21], weightKg: [8, 16], coinsPerKg: 96,
    body: '#7a2e3a', belly: '#e88a5c', fin: '#571f2b', pattern: 'glowdots', depth: 0.44, tail: 'veil',
    note: 'The cove\u2019s legend. The water warms where it passes.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

// Weighted pick for a spot, hour and bait. Rarity is the base weight;
// matching bait tags and feeding hours tilt the odds.
export function pickSpecies(rng, spotId, hour, baitTags) {
  const pool = [];
  for (const s of SPECIES) {
    if (!s.spots.includes(spotId)) continue;
    let w = Math.pow(0.42, s.rarity - 1) * 100;
    const feeding = hour >= s.hours[0] && hour <= s.hours[1];
    if (!feeding) w *= 0.06;
    for (const tag of s.tags) if (baitTags.includes(tag)) w *= 1.9;
    pool.push([s, w]);
  }
  let total = pool.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [s, w] of pool) {
    roll -= w;
    if (roll <= 0) return s;
  }
  return pool[pool.length - 1][0];
}

export function rollWeight(rng, species, sizeBias) {
  const [lo, hi] = species.weightKg;
  const t = Math.pow(rng(), 1.6);            // most fish are modest
  return Math.min(hi * 1.15, (lo + (hi - lo) * t) * sizeBias);
}

export function fishValue(species, weightKg) {
  return Math.max(1, Math.round(weightKg * species.coinsPerKg * (1 + (species.rarity - 1) * 0.25)));
}

export function rarityStars(rarity) {
  return '\u2605'.repeat(rarity) + '\u2606'.repeat(5 - rarity);
}

// Draw one fish centred on (0,0), facing right, `len` pixels nose to
// tail-tip. `wiggle` bends the body as it swims or thrashes.
export function drawFish(ctx, species, len, wiggle = 0, alpha = 1) {
  const h = len * species.depth;
  const bend = Math.sin(wiggle) * len * 0.06;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Tail fin behind the body.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const tailX = -len * 0.34, tailY = bend * 1.6;
  if (species.tail === 'fork') {
    ctx.moveTo(tailX, tailY);
    ctx.quadraticCurveTo(-len * 0.52, tailY - h * 0.62, -len * 0.56, tailY - h * 0.7);
    ctx.quadraticCurveTo(-len * 0.46, tailY, -len * 0.56, tailY + h * 0.7);
    ctx.quadraticCurveTo(-len * 0.52, tailY + h * 0.62, tailX, tailY);
  } else if (species.tail === 'veil') {
    ctx.moveTo(tailX, tailY - h * 0.2);
    ctx.bezierCurveTo(-len * 0.62, tailY - h * 0.85, -len * 0.66, tailY + h * 0.3, -len * 0.5, tailY + h * 0.75);
    ctx.bezierCurveTo(-len * 0.44, tailY + h * 0.35, -len * 0.4, tailY + h * 0.1, tailX, tailY + h * 0.2);
  } else if (species.tail === 'ribbon') {
    ctx.moveTo(tailX, tailY - h * 0.3);
    ctx.quadraticCurveTo(-len * 0.6, tailY - h * 0.5, -len * 0.62, tailY + h * 0.1);
    ctx.quadraticCurveTo(-len * 0.5, tailY + h * 0.45, tailX, tailY + h * 0.3);
  } else { // round / fan
    ctx.moveTo(tailX, tailY);
    ctx.quadraticCurveTo(-len * 0.58, tailY - h * 0.55, -len * 0.55, tailY);
    ctx.quadraticCurveTo(-len * 0.58, tailY + h * 0.55, tailX, tailY);
  }
  ctx.closePath();
  ctx.globalAlpha = alpha * 0.9;
  ctx.fill();
  ctx.globalAlpha = alpha;

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42 + bend * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.78 + bend * 0.4, len * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(len * 0.0, -h * 0.5, -len * 0.18, -h * 0.42 + bend * 0.4);
  ctx.fill();

  // Body: a tapered teardrop with a pale belly gradient.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, bend * 0.2);
  ctx.bezierCurveTo(len * 0.34, -h * 0.52, -len * 0.05, -h * 0.55 + bend * 0.5, tailX, tailY - h * 0.16);
  ctx.lineTo(tailX, tailY + h * 0.16);
  ctx.bezierCurveTo(-len * 0.05, h * 0.55 + bend * 0.5, len * 0.34, h * 0.52, len * 0.5, bend * 0.2);
  ctx.closePath();
  ctx.fill();

  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip();
  drawPattern(ctx, species, len, h, bend);
  // Sheen along the flank.
  const sheen = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  sheen.addColorStop(0, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(0.4, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-len / 2, -h / 2, len, h);
  ctx.restore();

  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.18, h * 0.08);
  ctx.quadraticCurveTo(len * 0.02, h * 0.42, -len * 0.08, h * 0.44);
  ctx.quadraticCurveTo(len * 0.04, h * 0.14, len * 0.18, h * 0.08);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,40,0.35)';
  ctx.lineWidth = Math.max(1, len * 0.012);
  ctx.beginPath();
  ctx.arc(len * 0.3, bend * 0.2, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#17202b';
  ctx.beginPath();
  ctx.arc(len * 0.38, -h * 0.12 + bend * 0.2, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(len * 0.39, -h * 0.15 + bend * 0.2, Math.max(0.7, len * 0.011), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,30,40,0.45)';
  ctx.beginPath();
  ctx.arc(len * 0.47, bend * 0.2 + h * 0.05, len * 0.035, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

function drawPattern(ctx, species, len, h, bend) {
  ctx.fillStyle = species.fin;
  if (species.pattern === 'stripe') {
    ctx.globalAlpha *= 0.55;
    ctx.beginPath();
    ctx.moveTo(len * 0.5, bend * 0.2 - h * 0.06);
    ctx.quadraticCurveTo(0, -h * 0.02 + bend * 0.5, -len * 0.36, bend * 1.6 - h * 0.05);
    ctx.lineTo(-len * 0.36, bend * 1.6 + h * 0.09);
    ctx.quadraticCurveTo(0, h * 0.12 + bend * 0.5, len * 0.5, bend * 0.2 + h * 0.08);
    ctx.closePath();
    ctx.fill();
  } else if (species.pattern === 'bands') {
    ctx.globalAlpha *= 0.4;
    for (let i = 0; i < 4; i++) {
      const x = len * (0.22 - i * 0.16);
      ctx.fillRect(x, -h / 2, len * 0.055, h);
    }
  } else if (species.pattern === 'patches') {
    ctx.globalAlpha *= 0.85;
    const blobs = [[0.24, -0.18, 0.16], [-0.02, 0.14, 0.2], [-0.24, -0.1, 0.13], [0.08, -0.3, 0.1]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * bx, h * by + bend * 0.4, len * br, h * br * 0.9, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'mottle') {
    ctx.globalAlpha *= 0.35;
    for (let i = 0; i < 14; i++) {
      const x = len * (0.35 - (i % 7) * 0.11);
      const y = h * (((i * 37) % 10) / 10 - 0.5) * 0.8;
      ctx.beginPath();
      ctx.ellipse(x, y + bend * 0.4, len * 0.05, h * 0.1, i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'speckle') {
    ctx.fillStyle = 'rgba(70,30,20,0.55)';
    for (let i = 0; i < 22; i++) {
      const x = len * (0.4 - ((i * 53) % 80) / 100);
      const y = h * (((i * 29) % 10) / 10 - 0.5) * 0.85;
      ctx.beginPath();
      ctx.arc(x, y + bend * 0.4, Math.max(1, len * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glowdots') {
    ctx.fillStyle = '#ffd98a';
    ctx.shadowColor = '#ffb36b';
    ctx.shadowBlur = len * 0.05;
    for (let i = 0; i < 7; i++) {
      const x = len * (0.32 - i * 0.1);
      ctx.beginPath();
      ctx.arc(x, h * 0.16 + bend * (0.3 + i * 0.15), Math.max(1.2, len * 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (species.pattern === 'crescent') {
    ctx.globalAlpha *= 0.75;
    ctx.beginPath();
    ctx.arc(len * 0.02, bend * 0.4, h * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.arc(len * 0.1, bend * 0.4 - h * 0.06, h * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
}
