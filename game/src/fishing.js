// fishing.js — the heart of the game: aim, charge, cast, read the
// bobber, strike on the bite, then fight the fish on a tension meter.
// Holding reels the fish in but loads the line; the fish surges in
// readable bursts, so winning is about timing, never button mashing.

import { DOCK_EDGE, WATERLINE } from './config.js';
import { pickSpecies, rollWeight } from './species.js';
import { bait, hourOf, recordCatch, rod, say, splash, sparkle, spot } from './world.js';
import { range } from './random.js';

export const ROD_TIP = { x: 262, y: 288 };

export function createFishing() {
  return {
    state: 'aim',            // aim | charge | cast | wait | bite | fight | card | gone
    aimX: 720,
    power: 0,
    powerDir: 1,
    bobber: { x: ROD_TIP.x, y: ROD_TIP.y },
    castFrom: { x: ROD_TIP.x, y: ROD_TIP.y },
    castTo: { x: 720, y: WATERLINE + 6 },
    castT: 0,
    waitTimer: 0,
    nibbleTimer: 0,
    nibbling: 0,
    biteWindow: 0,
    fish: null,              // {species, weightKg, x, y, distance, stamina, surge, surgeTimer, phase}
    tension: 0,
    overTensionTime: 0,
    rodBend: 0,
    lastCatch: null,         // {species, weightKg, value, isNewSpecies, isPersonalBest}
    goneTimer: 0,
    goneText: '',
    events: [],
  };
}

export function castRange(world) {
  const [lo, hi] = spot(world).castRange;
  return [lo, hi + rod(world).castBonus];
}

// The power that lands the bobber exactly on the aim marker.
export function sweetPower(world, fishing) {
  const [lo, hi] = castRange(world);
  return Math.min(1, Math.max(0.08, (fishing.aimX - lo) / (hi - lo)));
}

export function pressAction(world, fishing) {
  if (fishing.state === 'aim') {
    fishing.state = 'charge';
    fishing.power = 0;
    fishing.powerDir = 1;
  } else if (fishing.state === 'bite') {
    hookFish(world, fishing);
  } else if (fishing.state === 'wait') {
    // Striking at a nibble: usually scares the fish off the bait.
    if (world.rng() < 0.75) {
      fishing.events.push('escape');
      endAttempt(world, fishing, 'Too eager — you struck at a nibble and scared it off.');
    } else {
      say(world, 'A nibble! Wait for the plunge\u2026');
      fishing.nibbling = 0.3;
    }
  } else if (fishing.state === 'card') {
    fishing.state = 'aim';
    fishing.lastCatch = null;
  }
}

export function releaseAction(world, fishing) {
  if (fishing.state !== 'charge') return;
  const [lo, hi] = castRange(world);
  const sweet = sweetPower(world, fishing);
  const error = fishing.power - sweet;
  const landing = Math.min(hi + 60, Math.max(lo - 40,
    fishing.aimX + error * (hi - lo) * 0.85));
  fishing.castFrom = { ...ROD_TIP };
  fishing.castTo = { x: landing, y: WATERLINE + 6 };
  fishing.castT = 0;
  fishing.state = 'cast';
  fishing.events.push('cast');
  if (Math.abs(error) < 0.045) say(world, 'Perfect cast — right on the mark.', 1.6);
}

function hookFish(world, fishing) {
  const species = pickSpecies(world.rng, spot(world).id, hourOf(world), bait(world).tags);
  const weightKg = rollWeight(world.rng, species, spot(world).sizeBias);
  const strength = 0.55 + weightKg * 0.32 + (species.rarity - 1) * 0.16;
  fishing.fish = {
    species, weightKg,
    x: fishing.bobber.x, y: WATERLINE + 26,
    distance: Math.max(120, fishing.bobber.x - DOCK_EDGE),
    stamina: 46 + weightKg * 26 + species.rarity * 9,
    strength,
    surge: 0, surgeTimer: range(world.rng, 0.7, 1.4),
    phase: 0, jump: 0,
  };
  fishing.tension = 0.25;
  fishing.overTensionTime = 0;
  fishing.state = 'fight';
  fishing.events.push('hook');
  splash(world, fishing.bobber.x, WATERLINE + 4, 1.1);
  say(world, 'Hooked! Hold to reel — ease off when it surges.', 2.6);
}

function landFish(world, fishing) {
  const { species, weightKg } = fishing.fish;
  const result = recordCatch(world, species, weightKg);
  fishing.lastCatch = { species, weightKg, ...result };
  fishing.fish = null;
  fishing.state = 'card';
  fishing.events.push('land');
  splash(world, DOCK_EDGE + 46, WATERLINE + 2, 1.5);
  sparkle(world, DOCK_EDGE + 60, WATERLINE - 70);
}

function endAttempt(world, fishing, text) {
  fishing.fish = null;
  fishing.state = 'gone';
  fishing.goneTimer = 1.5;
  fishing.goneText = text;
  say(world, text, 3);
}

export function updateFishing(world, fishing, dt, input) {
  const rng = world.rng;
  fishing.rodBend += ((fishing.state === 'fight' ? fishing.tension : fishing.state === 'charge' ? fishing.power * 0.5 : 0.06) - fishing.rodBend) * Math.min(1, dt * 7);

  switch (fishing.state) {
    case 'aim': {
      const [lo, hi] = castRange(world);
      fishing.aimX = Math.min(hi, Math.max(lo, input.aimX));
      fishing.bobber.x = ROD_TIP.x + Math.sin(world.time * 1.7) * 3;
      fishing.bobber.y = ROD_TIP.y + 26 + Math.cos(world.time * 1.7) * 2;
      break;
    }
    case 'charge': {
      fishing.power += fishing.powerDir * dt / 1.05;
      if (fishing.power >= 1) { fishing.power = 1; fishing.powerDir = -1; }
      if (fishing.power <= 0) { fishing.power = 0; fishing.powerDir = 1; }
      break;
    }
    case 'cast': {
      fishing.castT += dt / 0.85;
      const t = Math.min(1, fishing.castT);
      fishing.bobber.x = fishing.castFrom.x + (fishing.castTo.x - fishing.castFrom.x) * t;
      const arc = Math.sin(t * Math.PI) * 150;
      fishing.bobber.y = fishing.castFrom.y + (fishing.castTo.y - fishing.castFrom.y) * t - arc;
      if (t >= 1) {
        fishing.state = 'wait';
        const speed = spot(world).biteSpeed * (bait(world).tags.length ? 1.12 : 1);
        fishing.waitTimer = range(rng, 2.2, 5.2) / speed;
        fishing.nibbleTimer = range(rng, 0.7, 1.4);
        fishing.events.push('plink');
        splash(world, fishing.bobber.x, WATERLINE + 2, 0.45);
        world.onCastLanded?.();
      }
      break;
    }
    case 'wait': {
      fishing.bobber.y = WATERLINE + 6 + Math.sin(world.time * 2.4) * 2.2 - (fishing.nibbling > 0 ? 5 : 0);
      fishing.nibbling = Math.max(0, fishing.nibbling - dt);
      fishing.waitTimer -= dt;
      fishing.nibbleTimer -= dt;
      if (fishing.nibbleTimer <= 0 && fishing.waitTimer > 0.5) {
        fishing.nibbleTimer = range(rng, 0.8, 1.8);
        fishing.nibbling = 0.28;
        fishing.events.push('nibble');
        world.ripples.push({ x: fishing.bobber.x, y: WATERLINE + 8, r: 3, maxR: 34, life: 0, maxLife: 1.1 });
      }
      if (fishing.waitTimer <= 0) {
        fishing.state = 'bite';
        fishing.biteWindow = 0.9;
        fishing.events.push('bite');
        splash(world, fishing.bobber.x, WATERLINE + 2, 0.7);
      }
      break;
    }
    case 'bite': {
      fishing.bobber.y = WATERLINE + 20 + Math.sin(world.time * 26) * 3;
      fishing.biteWindow -= dt;
      if (fishing.biteWindow <= 0) {
        fishing.events.push('escape');
        endAttempt(world, fishing, 'It took the bait and slipped away. Strike on the plunge!');
      }
      break;
    }
    case 'fight': {
      updateFight(world, fishing, dt, input);
      break;
    }
    case 'gone': {
      fishing.goneTimer -= dt;
      if (fishing.goneTimer <= 0) fishing.state = 'aim';
      break;
    }
    default:
      break;
  }
}

function updateFight(world, fishing, dt, input) {
  const fish = fishing.fish;
  const cap = rod(world).tensionCap;
  fish.phase += dt * (6 + fish.strength * 3);
  fish.surgeTimer -= dt;
  if (fish.surgeTimer <= 0) {
    fish.surge = fish.surge > 0 ? 0 : range(world.rng, 0.7, 1.25);
    fish.surgeTimer = fish.surge > 0
      ? range(world.rng, 0.55, 1.05)
      : range(world.rng, 0.8, 1.6) * Math.max(0.45, fish.stamina / 90);
    if (fish.surge > 0 && world.rng() < 0.45) {
      fish.jump = 1;                       // it breaks the surface
      splash(world, fish.x, WATERLINE + 2, 0.9);
      fishing.events.push('splash');
    }
  }
  const surging = fish.surge > 0;
  const reeling = input.held;

  if (reeling) {
    fish.distance -= (52 * rod(world).reelSpeed) * dt * (surging ? 0.25 : 1);
    fish.stamina -= dt * (surging ? 2.2 : 7.5);
    fishing.tension += dt * (surging ? 0.85 : 0.34) * fish.strength;
    if (world.rng() < dt * 14) fishing.events.push('reelTick');
  } else {
    fishing.tension -= dt * 0.55;
    fish.stamina -= dt * 0.7;
  }
  if (surging) {
    fish.distance += 44 * fish.strength * fish.surge * dt * (reeling ? 0.35 : 1);
    fishing.tension += dt * 0.3 * fish.strength * (reeling ? 1 : 0.45);
    if (fishing.tension > cap * 0.82 && world.rng() < dt * 3) fishing.events.push('strain');
  } else if (!reeling) {
    fish.distance += 6 * dt;               // it drifts back a little
  }
  fish.stamina = Math.max(0, fish.stamina);
  if (fish.stamina <= 0) {                 // spent: it comes in easy
    fishing.tension = Math.min(fishing.tension, cap * 0.45);
    fish.distance -= 30 * dt;
  }
  fishing.tension = Math.max(0, fishing.tension);

  if (fishing.tension > cap) {
    fishing.overTensionTime += dt;
    if (fishing.overTensionTime > 0.38) {
      fishing.events.push('snap');
      splash(world, fish.x, WATERLINE + 2, 1.2);
      endAttempt(world, fishing, 'The line snapped! Ease off when the meter runs red.');
      return;
    }
  } else {
    fishing.overTensionTime = Math.max(0, fishing.overTensionTime - dt * 2);
  }

  fish.jump = Math.max(0, fish.jump - dt * 1.6);
  fish.x = DOCK_EDGE + fish.distance;
  const jumpHeight = Math.sin(Math.min(1, fish.jump) * Math.PI) * 64;
  fish.y = WATERLINE + 30 - jumpHeight + Math.sin(fish.phase * 0.7) * 5;
  if (fish.jump > 0.55 && world.rng() < dt * 20) {
    world.particles.push({
      kind: 'drop', x: fish.x + range(world.rng, -30, 30), y: fish.y + 8,
      vx: range(world.rng, -30, 30), vy: range(world.rng, 10, 70),
      life: 0, maxLife: 0.5, size: range(world.rng, 1.4, 3),
    });
  }
  if (fish.distance <= 44) landFish(world, fishing);
}
