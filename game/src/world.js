// world.js — the state of one angler's life at Emberlight Cove:
// the clock, the coin purse, the basket of unsold fish, the species
// log, and the ambient life (swimming shadows, ripples, particles)
// that keeps the water alive between casts.

import { BAITS, CAST_MINUTES, DAY_END, DAY_START, RODS, SPOTS, VIEW, WATERLINE } from './config.js';
import { SPECIES, fishValue } from './species.js';
import { range } from './random.js';

export function createWorld(rng) {
  return {
    rng,
    day: 1,
    minutes: DAY_START + 40,
    coins: 25,
    spotIndex: 0,
    rodIndex: 0,
    baitIndex: 0,
    basket: [],            // caught today, not yet sold: {speciesId, weightKg, value}
    log: {},               // speciesId -> {count, bestKg}
    dayCatches: 0,
    dayEarned: 0,
    totalCatches: 0,
    bestEver: null,        // {speciesId, weightKg, value}
    message: '',
    messageUntil: 0,
    panel: null,           // null | 'shop' | 'log' | 'help' | 'dayend'
    particles: [],
    ripples: [],
    shadows: spawnShadows(rng),
    birds: spawnBirds(rng),
    time: 0,
  };
}

export function spot(world) { return SPOTS[world.spotIndex]; }
export function rod(world) { return RODS[world.rodIndex]; }
export function bait(world) { return BAITS[world.baitIndex]; }
export function hourOf(world) { return world.minutes / 60; }
export function basketValue(world) {
  return world.basket.reduce((sum, f) => sum + f.value, 0);
}
export function speciesSeen(world) {
  return SPECIES.filter((s) => world.log[s.id]).length;
}

export function say(world, text, seconds = 3.2) {
  world.message = text;
  world.messageUntil = world.time + seconds;
}

// Record a landed fish: basket, log, records. Returns what changed so
// the catch card can celebrate a new species or a personal best.
export function recordCatch(world, species, weightKg) {
  const value = fishValue(species, weightKg);
  world.basket.push({ speciesId: species.id, weightKg, value });
  world.dayCatches += 1;
  world.totalCatches += 1;
  const entry = world.log[species.id];
  const isNewSpecies = !entry;
  const isPersonalBest = !entry || weightKg > entry.bestKg;
  world.log[species.id] = {
    count: (entry ? entry.count : 0) + 1,
    bestKg: Math.max(entry ? entry.bestKg : 0, weightKg),
  };
  if (!world.bestEver || value > world.bestEver.value) {
    world.bestEver = { speciesId: species.id, weightKg, value };
  }
  return { value, isNewSpecies, isPersonalBest };
}

export function sellBasket(world) {
  const total = basketValue(world);
  world.coins += total;
  world.dayEarned += total;
  world.basket = [];
  return total;
}

export function buyGear(world, kind, index) {
  const catalogue = kind === 'rod' ? RODS : BAITS;
  const item = catalogue[index];
  const ownedIndex = kind === 'rod' ? world.rodIndex : world.baitIndex;
  if (index <= ownedIndex) {           // already owned: just equip it
    if (kind === 'rod') world.rodIndex = index; else world.baitIndex = index;
    return 'equipped';
  }
  if (world.coins < item.price) return 'cannot-afford';
  world.coins -= item.price;
  if (kind === 'rod') world.rodIndex = index; else world.baitIndex = index;
  return 'bought';
}

export function spotUnlocked(world, index) {
  return world.coins + basketValue(world) + world.dayEarned >= SPOTS[index].unlock
    || world.totalCatches >= 12;
}

// One cast costs daylight. Returns true when the day is over.
export function advanceClock(world) {
  world.minutes += CAST_MINUTES;
  return world.minutes >= DAY_END;
}

export function startNextDay(world) {
  world.day += 1;
  world.minutes = DAY_START + 40;
  world.dayCatches = 0;
  world.dayEarned = 0;
  world.panel = null;
}

// ---- ambient life ----------------------------------------------------

function spawnShadows(rng) {
  const shadows = [];
  for (let i = 0; i < 9; i++) {
    shadows.push({
      x: range(rng, 340, VIEW.width - 40),
      y: range(rng, WATERLINE + 46, VIEW.height - 60),
      len: range(rng, 34, 96),
      speed: range(rng, 8, 26) * (rng() < 0.5 ? -1 : 1),
      phase: range(rng, 0, Math.PI * 2),
      depthShade: range(rng, 0.1, 0.3),
    });
  }
  return shadows;
}

function spawnBirds(rng) {
  const birds = [];
  for (let i = 0; i < 5; i++) {
    birds.push({
      x: range(rng, 0, VIEW.width),
      y: range(rng, 60, 190),
      speed: range(rng, 14, 30),
      phase: range(rng, 0, Math.PI * 2),
      size: range(rng, 7, 12),
    });
  }
  return birds;
}

export function splash(world, x, y, strength = 1) {
  const rng = world.rng;
  for (let i = 0; i < 26 * strength; i++) {
    const angle = -Math.PI / 2 + range(rng, -0.9, 0.9);
    const speed = range(rng, 60, 260) * strength;
    world.particles.push({
      kind: 'drop', x, y,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0, maxLife: range(rng, 0.35, 0.8), size: range(rng, 1.5, 3.6),
    });
  }
  world.ripples.push({ x, y: WATERLINE + 4, r: 6, maxR: 90 * strength, life: 0, maxLife: 1.6 });
  world.ripples.push({ x, y: WATERLINE + 4, r: 2, maxR: 55 * strength, life: -0.25, maxLife: 1.4 });
}

export function sparkle(world, x, y, colour = '#ffd98a') {
  for (let i = 0; i < 18; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = range(world.rng, 20, 110);
    world.particles.push({
      kind: 'spark', x, y, colour,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      life: 0, maxLife: range(world.rng, 0.5, 1.1), size: range(world.rng, 1.6, 3.4),
    });
  }
}

export function updateAmbient(world, dt) {
  world.time += dt;
  for (const s of world.shadows) {
    s.x += s.speed * dt;
    s.phase += dt * 3;
    if (s.x < 320) { s.x = 320; s.speed = Math.abs(s.speed); }
    if (s.x > VIEW.width - 30) { s.x = VIEW.width - 30; s.speed = -Math.abs(s.speed); }
  }
  for (const b of world.birds) {
    b.x += b.speed * dt;
    b.phase += dt * 6;
    if (b.x > VIEW.width + 40) b.x = -40;
  }
  world.particles = world.particles.filter((p) => {
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'drop' ? 620 : 130) * dt;
    return p.life < p.maxLife;
  });
  world.ripples = world.ripples.filter((r) => {
    r.life += dt;
    if (r.life > 0) r.r += (r.maxR - r.r) * dt * 2.2;
    return r.life < r.maxLife;
  });
  if (world.rng() < dt * 0.5) {  // a fish rises somewhere, now and then
    const x = range(world.rng, 420, VIEW.width - 60);
    world.ripples.push({ x, y: WATERLINE + range(world.rng, 6, 60), r: 4, maxR: range(world.rng, 40, 80), life: 0, maxLife: 1.8 });
  }
}
