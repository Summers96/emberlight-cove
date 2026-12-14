// input.js — mouse and keyboard, translated into design coordinates
// and simple verbs: aim, press, release, hold, and named key actions.
// The game logic never touches raw DOM events.

import { VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    aimX: 720,
    aimY: 420,
    held: false,
    queue: [],          // {type:'press'|'release'|'key', x, y, key}
    hoverX: -1,
    hoverY: -1,
  };
  let mouseHeld = false;
  let spaceHeld = false;

  function toDesign(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW.width,
      y: (event.clientY - rect.top) / rect.height * VIEW.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toDesign(event);
    input.aimX = p.x;
    input.aimY = p.y;
    input.hoverX = p.x;
    input.hoverY = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toDesign(event);
    input.aimX = p.x;
    mouseHeld = true;
    input.held = true;
    input.queue.push({ type: 'press', x: p.x, y: p.y });
  });
  window.addEventListener('pointerup', (event) => {
    if (!mouseHeld) return;
    mouseHeld = false;
    input.held = spaceHeld;
    const p = toDesign(event);
    input.queue.push({ type: 'release', x: p.x, y: p.y });
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      spaceHeld = true;
      input.held = true;
      input.queue.push({ type: 'press', x: input.aimX, y: input.aimY, viaKey: true });
    } else {
      input.queue.push({ type: 'key', key: event.key.toLowerCase() });
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      spaceHeld = false;
      input.held = mouseHeld;
      input.queue.push({ type: 'release', x: input.aimX, y: input.aimY, viaKey: true });
    }
  });
  return input;
}

export function buttonAt(buttons, x, y) {
  return buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) || null;
}
