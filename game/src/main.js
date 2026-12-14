// main.js — Emberlight Cove boots here: canvas sizing, the frame loop,
// and routing input verbs to the fishing state machine, the panels and
// the shop. A small fishing game about reading water and light.

import { SPOTS, VIEW } from './config.js';
import { createFishing, pressAction, releaseAction, updateFishing } from './fishing.js';
import { buttonAt, createInput } from './input.js';
import { makeRng } from './random.js';
import { drawScene } from './render.js';
import { setupShot } from './shots.js';
import { drawUI, layoutButtons } from './ui.js';
import {
  advanceClock, bait, basketValue, buyGear, createWorld, rod, say,
  sellBasket, spot, spotUnlocked, startNextDay, updateAmbient,
} from './world.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - VIEW.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - VIEW.height * scale) / 2)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || (Date.now() % 2147483647);
const world = createWorld(makeRng(seed));
const fishing = createFishing();
const input = createInput(canvas);
const shotName = params.get('shot');
if (shotName) setupShot(world, fishing, shotName);
else say(world, 'Dawn on Emberlight Cove. The water is waking up.', 4.5);

// Each landed cast costs daylight; when the light goes, the day ends.
let dayOverPending = false;
world.onCastLanded = () => {
  if (advanceClock(world)) dayOverPending = true;
};

function handleButton(id) {
  unlockAudio();
  if (id.startsWith('spot:')) {
    const index = Number(id.slice(5));
    if (!spotUnlocked(world, index)) {
      sfx.denied();
      say(world, `The Deep Channel opens once you have earned ${SPOTS[index].unlock} coins in a day, or landed 12 fish.`);
      return;
    }
    world.spotIndex = index;
    sfx.click();
    say(world, `${spot(world).name} — ${spot(world).blurb}`, 2.6);
  } else if (id.startsWith('panel:')) {
    world.panel = id.slice(6);
    sfx.click();
  } else if (id === 'close') {
    world.panel = null;
    sfx.click();
  } else if (id === 'mute') {
    say(world, toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
  } else if (id === 'sell') {
    const total = sellBasket(world);
    if (total > 0) {
      sfx.coin();
      say(world, `Sold for ${total} coins. The shed keeper nods approvingly.`, 3);
    } else {
      sfx.denied();
      say(world, 'The basket is empty — catch something first.', 2.4);
    }
  } else if (id.startsWith('buy:')) {
    const [, kind, indexText] = id.split(':');
    const result = buyGear(world, kind, Number(indexText));
    if (result === 'bought') {
      sfx.buy();
      say(world, kind === 'rod' ? `${rod(world).name} — feel that flex.` : `${bait(world).name} tied on.`, 2.6);
    } else if (result === 'equipped') {
      sfx.click();
    } else {
      sfx.denied();
      say(world, 'Not enough coins yet. The fish are out there.', 2.4);
    }
  } else if (id === 'nextday') {
    startNextDay(world);
    fishing.state = 'aim';
    dayOverPending = false;
    sfx.click();
    say(world, `Day ${world.day}. First light, flat water, hungry fish.`, 3.6);
  }
}

function handleKey(key) {
  if (key === 'escape') { world.panel = null; return; }
  if (key === 'm') { handleButton('mute'); return; }
  if (world.panel) {
    if (key === 'b' && world.panel === 'shop') world.panel = null;
    if (key === 'l' && world.panel === 'log') world.panel = null;
    return;
  }
  if (key === '1' || key === '2' || key === '3') handleButton(`spot:${Number(key) - 1}`);
  else if (key === 'b') handleButton('panel:shop');
  else if (key === 'l') handleButton('panel:log');
  else if (key === '?' || key === 'h') handleButton('panel:help');
}

function drainInput(buttons) {
  for (const event of input.queue.splice(0)) {
    if (event.type === 'key') { handleKey(event.key); continue; }
    if (event.type === 'press') {
      unlockAudio();
      const button = event.viaKey ? null : buttonAt(buttons, event.x, event.y);
      if (button) { handleButton(button.id); continue; }
      if (world.panel) continue;
      pressAction(world, fishing);
    } else if (event.type === 'release') {
      if (!world.panel) releaseAction(world, fishing);
    }
  }
}

function drainSfx() {
  for (const name of fishing.events.splice(0)) {
    if (sfx[name]) sfx[name]();
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const buttons = layoutButtons(world, fishing);
  drainInput(buttons);
  updateAmbient(world, dt);
  if (!world.panel && !world.frozen) updateFishing(world, fishing, dt, input);
  drainSfx();

  // The day ends once the current cast resolves.
  if (dayOverPending && !world.panel && (fishing.state === 'aim' || fishing.state === 'gone')) {
    world.panel = 'dayend';
    dayOverPending = false;
  }

  const hover = buttonAt(buttons, input.hoverX, input.hoverY);
  drawScene(ctx, world, fishing);
  drawUI(ctx, world, fishing, buttons, hover ? hover.id : null);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A quiet line for screen readers, updated as the day turns.
const status = document.getElementById('status');
setInterval(() => {
  status.textContent =
    `Day ${world.day}, ${spot(world).name}. ${world.dayCatches} fish caught today, ` +
    `basket worth ${basketValue(world)} coins, purse ${world.coins} coins.`;
}, 4000);
