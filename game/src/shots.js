// shots.js — staged moments for screenshots, reached with ?shot=name.
// Each scene puts the real game into a photogenic state (a leaping fish
// at golden hour, the strike moment at dawn, a new-species catch card,
// the tackle shed at dusk) so the screenshots are honest renders of the
// game's own code. Normal play never passes through here.

import { WATERLINE } from './config.js';
import { speciesById } from './species.js';
import { recordCatch, splash } from './world.js';

function stockBasket(world, catches) {
  for (const [id, kg] of catches) recordCatch(world, speciesById(id), kg);
}

export function setupShot(world, fishing, name) {
  if (name === 'cover') {
    world.day = 3;
    world.minutes = 19 * 60 + 5;                 // golden hour
    world.coins = 184;
    world.spotIndex = 1;
    world.rodIndex = 1;
    world.baitIndex = 1;
    stockBasket(world, [
      ['ember-minnow', 0.22], ['glass-perch', 0.41], ['swift-darter', 0.63],
      ['kelp-grouper', 1.84], ['copper-koi', 1.12], ['sunset-trout', 0.94],
    ]);
    const species = speciesById('sunset-trout');
    fishing.state = 'fight';
    fishing.tension = 0.95;
    fishing.rodBend = 0.68;
    fishing.fish = {
      species, weightKg: 2.05, x: 648, y: WATERLINE - 34,
      distance: 348, stamina: 52, strength: 1.5,
      surge: 1, surgeTimer: 5, phase: 2.4, jump: 0.72,
    };
    splash(world, 648, WATERLINE + 2, 1.25);
    splash(world, 590, WATERLINE + 2, 0.7);
  } else if (name === 'bite') {
    world.day = 2;
    world.minutes = 6 * 60 + 12;                 // first light
    world.coins = 96;
    world.spotIndex = 0;
    stockBasket(world, [['ember-minnow', 0.18], ['glass-perch', 0.33], ['ember-minnow', 0.26]]);
    fishing.state = 'bite';
    fishing.biteWindow = 0.62;
    fishing.bobber = { x: 812, y: WATERLINE + 19 };
    fishing.rodBend = 0.3;
    splash(world, 812, WATERLINE + 2, 0.8);
    world.ripples.push({ x: 812, y: WATERLINE + 8, r: 30, maxR: 96, life: 0.5, maxLife: 1.8 });
  } else if (name === 'card') {
    world.day = 4;
    world.minutes = 19 * 60 + 48;                // ember dusk
    world.coins = 262;
    world.spotIndex = 2;
    world.rodIndex = 1;
    world.baitIndex = 2;
    stockBasket(world, [
      ['swift-darter', 0.71], ['kelp-grouper', 2.3], ['lantern-eel', 1.24],
      ['sunset-trout', 1.47], ['glass-perch', 0.52],
    ]);
    const species = speciesById('moonfin');
    const result = recordCatch(world, species, 2.36);
    fishing.state = 'card';
    fishing.lastCatch = { species, weightKg: 2.36, ...result, isNewSpecies: true };
    splash(world, 356, WATERLINE + 2, 0.9);
  } else if (name === 'shop') {
    world.day = 5;
    world.minutes = 18 * 60 + 36;
    world.coins = 231;
    world.spotIndex = 1;
    world.rodIndex = 1;
    world.baitIndex = 1;
    stockBasket(world, [
      ['ember-minnow', 0.24], ['copper-koi', 1.31], ['kelp-grouper', 2.02],
      ['swift-darter', 0.58], ['sunset-trout', 1.66], ['lantern-eel', 0.97],
    ]);
    fishing.state = 'aim';
    fishing.aimX = 860;
    world.panel = 'shop';
  }
  world.message = '';
  world.messageUntil = 0;
  world.frozen = true;   // hold the staged moment still for the camera
}
