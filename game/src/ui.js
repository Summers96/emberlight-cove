// ui.js — everything the angler reads: the top HUD (day, clock, coins,
// today's catch and basket), spot and panel buttons along the bottom,
// the tension meter during a fight, the catch card, and the shop, log,
// help and day-end panels. Buttons are laid out as data first so the
// input layer and the painter always agree on where things are.

import { BAITS, RODS, SPOTS, VIEW, formatClock } from './config.js';
import { SPECIES, drawFish, rarityStars } from './species.js';
import { sweetPower } from './fishing.js';
import { bait, basketValue, rod, speciesSeen, spot, spotUnlocked } from './world.js';
import { isMuted } from './audio.js';

const W = VIEW.width, H = VIEW.height;
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function layoutButtons(world, fishing) {
  const buttons = [];
  if (world.panel) {
    buttons.push({ id: 'close', x: W / 2 + 318, y: world.panel === 'shop' ? 76 : 92, w: 40, h: 40, label: '\u2715' });
    if (world.panel === 'shop') {
      buttons.push({ id: 'sell', x: W / 2 - 150, y: 162, w: 300, h: 46, label: 'Sell the basket' });
      RODS.forEach((r, i) => buttons.push({ id: `buy:rod:${i}`, x: W / 2 + 196, y: 242 + i * 58, w: 128, h: 40, label: gearLabel(world, 'rod', i) }));
      BAITS.forEach((b, i) => buttons.push({ id: `buy:bait:${i}`, x: W / 2 + 196, y: 438 + i * 58, w: 128, h: 40, label: gearLabel(world, 'bait', i) }));
    }
    if (world.panel === 'dayend') {
      buttons.push({ id: 'sell', x: W / 2 - 220, y: 470, w: 200, h: 50, label: 'Sell the basket' });
      buttons.push({ id: 'nextday', x: W / 2 + 20, y: 470, w: 200, h: 50, label: 'Sleep \u2192 next day' });
    }
    return buttons;
  }
  SPOTS.forEach((s, i) => {
    buttons.push({
      id: `spot:${i}`, x: 18 + i * 168, y: H - 58, w: 158, h: 44,
      label: `${s.key}  ${s.name}`, active: world.spotIndex === i,
      locked: !spotUnlocked(world, i),
    });
  });
  const right = [
    ['panel:shop', 'Shop (B)'], ['panel:log', 'Log (L)'],
    ['panel:help', 'Help (?)'], ['mute', isMuted() ? 'Sound off (M)' : 'Sound on (M)'],
  ];
  right.forEach(([id, label], i) => {
    buttons.push({ id, x: W - 18 - (right.length - i) * 132, y: H - 58, w: 122, h: 44, label });
  });
  return buttons;
}

function gearLabel(world, kind, index) {
  const item = kind === 'rod' ? RODS[index] : BAITS[index];
  const owned = kind === 'rod' ? world.rodIndex : world.baitIndex;
  if (index === owned) return 'Equipped';
  if (index < owned) return 'Equip';
  return `${item.price} coins`;
}

export function drawUI(ctx, world, fishing, buttons, hoverId) {
  drawTopHud(ctx, world);
  drawSpotBlurb(ctx, world, fishing);
  if (!world.panel) drawMessage(ctx, world);
  if (fishing.state === 'charge') drawPowerBar(ctx, world, fishing);
  if (fishing.state === 'bite') drawBitePrompt(ctx, fishing);
  if (fishing.state === 'fight') drawFightMeters(ctx, world, fishing);
  if (fishing.state === 'aim' && !world.panel) drawHint(ctx, 'Aim with the mouse \u00b7 hold to charge the cast \u00b7 release to throw');
  if (fishing.state === 'wait') drawHint(ctx, 'Watch the bobber\u2026 strike only when it plunges');
  if (fishing.state === 'card' && fishing.lastCatch) drawCatchCard(ctx, world, fishing);
  if (world.panel === 'shop') drawShop(ctx, world);
  if (world.panel === 'log') drawLog(ctx, world);
  if (world.panel === 'help') drawHelp(ctx);
  if (world.panel === 'dayend') drawDayEnd(ctx, world);
  drawButtons(ctx, buttons, hoverId);
}

function panel(ctx, x, y, w, h, radius = 18) {
  ctx.save();
  ctx.shadowColor = 'rgba(6,10,20,0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = 'rgba(24,32,48,0.93)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,205,140,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, { size = 17, colour = '#f3ead8', align = 'left', weight = 600, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function drawTopHud(ctx, world) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(14,20,34,0.82)');
  grad.addColorStop(1, 'rgba(14,20,34,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 64);
  text(ctx, 'EMBERLIGHT COVE', 22, 30, { size: 21, colour: '#ffd98a', weight: 800 });
  text(ctx, `Day ${world.day}`, 268, 30, { size: 18 });
  drawClockDial(ctx, world, 372, 30);
  text(ctx, formatClock(world.minutes), 402, 30, { size: 18 });
  // Coins with a little gold disc.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(512, 30, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.beginPath(); ctx.arc(512, 30, 6.4, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${world.coins}`, 530, 30, { size: 19, colour: '#ffe9b0', weight: 800 });
  drawFishIcon(ctx, 640, 30);
  text(ctx, `Caught today: ${world.dayCatches}`, 668, 30, { size: 17 });
  text(ctx, `Basket: ${world.basket.length} fish \u00b7 ${basketValue(world)} coins`, 880, 30, { size: 17, colour: '#cfe3f2' });
  text(ctx, `Species ${speciesSeen(world)}/${SPECIES.length}`, W - 22, 30, { size: 17, align: 'right', colour: '#cfe3f2' });
  ctx.restore();
}

function drawClockDial(ctx, world, cx, cy) {
  const t = (world.minutes - 330) / (1260 - 330);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,210,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 15, Math.PI, Math.PI * 2); ctx.stroke();
  const angle = Math.PI + Math.min(1, Math.max(0, t)) * Math.PI;
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(angle) * 15, cy + Math.sin(angle) * 15, 4.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFishIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#8fd0c2';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-13, 0); ctx.lineTo(-22, -7); ctx.lineTo(-22, 7); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#17202b';
  ctx.beginPath(); ctx.arc(8, -1.6, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSpotBlurb(ctx, world, fishing) {
  if (world.panel || fishing.state === 'fight' || fishing.state === 'card') return;
  const s = spot(world);
  ctx.save();
  ctx.fillStyle = 'rgba(14,20,34,0.55)';
  ctx.beginPath();
  ctx.roundRect(18, 72, 430, 54, 12);
  ctx.fill();
  text(ctx, s.name, 34, 90, { size: 18, colour: '#ffd98a', weight: 800 });
  text(ctx, s.blurb, 34, 112, { size: 14.5, colour: '#d8e4f0', weight: 500 });
  text(ctx, `${rod(world).name} \u00b7 ${bait(world).name}`, W - 22, 84, { size: 15, align: 'right', colour: '#ffe9b0' });
  ctx.restore();
}

function drawMessage(ctx, world) {
  if (!world.message || world.time > world.messageUntil) return;
  const fade = Math.min(1, (world.messageUntil - world.time) / 0.5);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.font = `700 21px ${FONT}`;
  const w = ctx.measureText(world.message).width + 44;
  ctx.fillStyle = 'rgba(14,20,34,0.78)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - w / 2, 76, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.45)';
  ctx.stroke();
  text(ctx, world.message, W / 2, 98, { size: 21, align: 'center', colour: '#fff3da', weight: 700 });
  ctx.restore();
}

function drawHint(ctx, str) {
  text(ctx, str, W / 2, H - 82, { size: 16, align: 'center', colour: '#eaf2fa', weight: 600, alpha: 0.92 });
}

function drawPowerBar(ctx, world, fishing) {
  const x = W / 2 - 210, y = H - 128, w = 420, h = 22;
  panel(ctx, x - 16, y - 40, w + 32, 84, 14);
  text(ctx, 'CAST POWER', W / 2, y - 20, { size: 14, align: 'center', colour: '#ffd98a', weight: 800 });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 11); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.65, '#ffd166');
  grad.addColorStop(1, '#ff7a59');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, w * fishing.power, h, 11); ctx.fill();
  // The sweet spot that lands on the aim marker.
  const sweetX = x + w * sweetPower(world, fishing);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sweetX - 2, y - 6, 4, h + 12);
  text(ctx, 'release on the white mark', W / 2, y + h + 16, { size: 13.5, align: 'center', colour: '#cfe3f2', weight: 500 });
}

function drawBitePrompt(ctx, fishing) {
  const bob = fishing.bobber;
  ctx.save();
  const t = Math.max(0, fishing.biteWindow / 0.9);
  ctx.strokeStyle = '#ff8a5c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(bob.x, bob.y - 34, 12 + (1 - t) * 26, 0, Math.PI * 2);
  ctx.globalAlpha = 0.35 + t * 0.65;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff8a5c';
  ctx.beginPath(); ctx.arc(bob.x, bob.y - 34, 15, 0, Math.PI * 2); ctx.fill();
  text(ctx, '!', bob.x, bob.y - 33, { size: 22, align: 'center', colour: '#fff7ea', weight: 900 });
  text(ctx, 'STRIKE!', bob.x, bob.y - 66, { size: 19, align: 'center', colour: '#ffd98a', weight: 900 });
  ctx.restore();
}

function drawFightMeters(ctx, world, fishing) {
  const fish = fishing.fish;
  const x = W / 2 - 230, w = 460;
  panel(ctx, x - 18, 70, w + 36, 104, 14);
  text(ctx, 'LINE TENSION', x, 92, { size: 13.5, colour: '#ffd98a', weight: 800 });
  text(ctx, fish.surge > 0 ? 'IT SURGES \u2014 EASE OFF!' : 'hold to reel', x + w, 92,
    { size: 14.5, align: 'right', colour: fish.surge > 0 ? '#ff9a7a' : '#cfe3f2', weight: 800 });
  // Tension bar with the snap zone marked.
  const cap = rod(world).tensionCap;
  const frac = Math.min(1.15, fishing.tension / cap);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, 104, w, 20, 10); ctx.fill();
  ctx.fillStyle = 'rgba(255,92,72,0.35)';
  ctx.fillRect(x + w * 0.87, 104, w * 0.13, 20);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.6, '#ffd166');
  grad.addColorStop(0.87, '#ff8a5c');
  grad.addColorStop(1, '#ff5c48');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, 104, w * Math.min(1, frac), 20, 10); ctx.fill();
  if (fishing.overTensionTime > 0) {
    text(ctx, 'LINE ABOUT TO SNAP!', W / 2, 140, { size: 16, align: 'center', colour: '#ff7a66', weight: 900 });
  }
  // Distance-to-dock and fish stamina.
  text(ctx, 'DISTANCE', x, 146, { size: 12.5, colour: '#9fb8cc', weight: 800 });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 86, 138, w - 86, 13, 6); ctx.fill();
  ctx.fillStyle = '#8fd0c2';
  const distFrac = Math.min(1, fish.distance / 760);
  ctx.beginPath(); ctx.roundRect(x + 86, 138, (w - 86) * (1 - distFrac), 13, 6); ctx.fill();
  drawFishIcon(ctx, x + 86 + (w - 86) * (1 - distFrac), 144);
}

function drawButtons(ctx, buttons, hoverId) {
  for (const b of buttons) {
    ctx.save();
    const hover = b.id === hoverId;
    ctx.fillStyle = b.active ? 'rgba(214,120,64,0.94)'
      : hover ? 'rgba(58,76,102,0.96)' : 'rgba(24,34,52,0.88)';
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = b.active ? '#ffd98a' : 'rgba(255,205,140,0.35)';
    ctx.lineWidth = b.active ? 2.2 : 1.3;
    ctx.stroke();
    text(ctx, b.locked ? `${b.label} \u00b7 locked` : b.label, b.x + b.w / 2, b.y + b.h / 2 + 1,
      { size: b.w < 60 ? 19 : b.locked ? 13 : 15.5, align: 'center', colour: b.locked ? '#8fa3b8' : '#f7efdd', weight: 700 });
    ctx.restore();
  }
}

function drawCatchCard(ctx, world, fishing) {
  const c = fishing.lastCatch;
  const w = 560, h = 330, x = W / 2 - w / 2, y = 150;
  panel(ctx, x, y, w, h, 22);
  text(ctx, c.isNewSpecies ? 'NEW SPECIES!' : 'CAUGHT!', W / 2, y + 38,
    { size: 19, align: 'center', colour: '#ffd98a', weight: 900 });
  // The fish itself, large and proud, over a soft pool of light.
  const glow = ctx.createRadialGradient(W / 2, y + 128, 8, W / 2, y + 128, 190);
  glow.addColorStop(0, 'rgba(120,190,220,0.4)');
  glow.addColorStop(1, 'rgba(120,190,220,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y + 52, w, 170);
  ctx.save();
  ctx.translate(W / 2, y + 128);
  ctx.rotate(Math.sin(world.time * 3) * 0.05);
  drawFish(ctx, c.species, 300, world.time * 7);
  ctx.restore();
  text(ctx, c.species.name, W / 2, y + 222, { size: 31, align: 'center', colour: '#fff3da', weight: 900 });
  text(ctx, rarityStars(c.species.rarity), W / 2, y + 250, { size: 19, align: 'center', colour: '#f2c14e' });
  const lengthCm = Math.round(18 + Math.cbrt(c.weightKg) * 34);
  text(ctx, `${c.weightKg.toFixed(2)} kg \u00b7 ${lengthCm} cm \u00b7 worth ${c.value} coins`,
    W / 2, y + 280, { size: 18, align: 'center', colour: '#cfe3f2' });
  if (c.isPersonalBest && !c.isNewSpecies) {
    text(ctx, 'Personal best!', W / 2, y + 306, { size: 15.5, align: 'center', colour: '#8fd0c2', weight: 800 });
  } else {
    text(ctx, c.species.note, W / 2, y + 306, { size: 15, align: 'center', colour: '#9fb8cc', weight: 500 });
  }
  text(ctx, `Basket: ${world.basket.length} fish \u00b7 ${basketValue(world)} coins \u2014 click to cast again`,
    W / 2, y + h + 26, { size: 15.5, align: 'center', colour: '#eaf2fa' });
}

function drawShop(ctx, world) {
  const w = 720, h = 560, x = W / 2 - w / 2, y = 64;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'The Tackle Shed', W / 2, y + 42, { size: 30, align: 'center', colour: '#ffd98a', weight: 900 });
  text(ctx, `Purse: ${world.coins} coins \u00b7 Basket: ${world.basket.length} fish worth ${basketValue(world)} coins`,
    W / 2, y + 76, { size: 16.5, align: 'center', colour: '#cfe3f2' });
  text(ctx, 'RODS \u2014 further casts, stronger line', x + 36, y + 168, { size: 14, colour: '#9fb8cc', weight: 800 });
  RODS.forEach((r, i) => gearRow(ctx, x, y + 198 + i * 58, r, world.rodIndex === i));
  text(ctx, 'BAITS \u2014 different fish come sniffing', x + 36, y + 364, { size: 14, colour: '#9fb8cc', weight: 800 });
  BAITS.forEach((b, i) => gearRow(ctx, x, y + 394 + i * 58, b, world.baitIndex === i));
}

function gearRow(ctx, panelX, y, item, equipped) {
  ctx.save();
  ctx.fillStyle = equipped ? 'rgba(214,120,64,0.22)' : 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.roundRect(panelX + 28, y - 26, 664, 54, 12);
  ctx.fill();
  text(ctx, item.name, panelX + 48, y - 8, { size: 18, colour: '#fff3da', weight: 800 });
  text(ctx, item.blurb, panelX + 48, y + 14, { size: 14, colour: '#a9bfd2', weight: 500 });
  ctx.restore();
}

function drawLog(ctx, world) {
  const w = 760, h = 560, x = W / 2 - w / 2, y = 80;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'Cove Log', W / 2, y + 42, { size: 30, align: 'center', colour: '#ffd98a', weight: 900 });
  text(ctx, `${speciesSeen(world)} of ${SPECIES.length} species \u00b7 ${world.totalCatches} fish landed all told`,
    W / 2, y + 76, { size: 16.5, align: 'center', colour: '#cfe3f2' });
  SPECIES.forEach((s, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const cx = x + 36 + col * 356, cy = y + 112 + row * 86;
    const entry = world.log[s.id];
    ctx.save();
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)';
    ctx.beginPath();
    ctx.roundRect(cx, cy, 340, 76, 12);
    ctx.fill();
    ctx.save();
    ctx.translate(cx + 62, cy + 38);
    if (entry) drawFish(ctx, s, 104, world.time * 4 + i);
    else {
      ctx.globalAlpha = 0.32;
      drawFish(ctx, { ...s, body: '#54657a', belly: '#54657a', fin: '#42536a' }, 104, 0);
    }
    ctx.restore();
    text(ctx, entry ? s.name : '???', cx + 126, cy + 22, { size: 16.5, colour: entry ? '#fff3da' : '#7d92a8', weight: 800 });
    text(ctx, rarityStars(s.rarity), cx + 126, cy + 44, { size: 13.5, colour: '#f2c14e' });
    text(ctx, entry ? `caught ${entry.count} \u00b7 best ${entry.bestKg.toFixed(2)} kg` : 'not yet caught',
      cx + 126, cy + 62, { size: 13.5, colour: '#a9bfd2', weight: 500 });
    ctx.restore();
  });
}

function drawHelp(ctx) {
  const w = 680, h = 520, x = W / 2 - w / 2, y = 100;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'How to fish Emberlight Cove', W / 2, y + 44, { size: 27, align: 'center', colour: '#ffd98a', weight: 900 });
  const lines = [
    ['Aim', 'Move the mouse; the gold ring is your target.'],
    ['Cast', 'Hold mouse or Space to charge, release on the white mark.'],
    ['Wait', 'Nibbles dip the bobber. Striking early scares the fish.'],
    ['Strike', 'When it plunges and shouts, click or tap Space at once.'],
    ['Reel', 'Hold to reel in. When the fish surges, ease off or the'],
    ['', 'line snaps in the red. Tire it out, then bring it home.'],
    ['Spots', 'Keys 1\u20133: shallows, kelp garden, deep channel.'],
    ['Time', 'Every cast costs daylight. Some fish only feed at dawn'],
    ['', 'or dusk \u2014 the sky tells you who is awake.'],
    ['Coins', 'Sell the basket at the Tackle Shed (B). Better rods'],
    ['', 'cast further and forgive more tension; baits choose'],
    ['', 'your company. Fill the Cove Log (L), all ten species.'],
  ];
  lines.forEach(([head, body], i) => {
    text(ctx, head, x + 52, y + 104 + i * 33, { size: 16.5, colour: '#ffd98a', weight: 800 });
    text(ctx, body, x + 140, y + 104 + i * 33, { size: 16.5, colour: '#e6eef6', weight: 500 });
  });
}

function drawDayEnd(ctx, world) {
  const w = 640, h = 500, x = W / 2 - w / 2, y = 96;
  panel(ctx, x, y, w, h, 22);
  text(ctx, `Day ${world.day} at Emberlight Cove`, W / 2, y + 48, { size: 29, align: 'center', colour: '#ffd98a', weight: 900 });
  text(ctx, 'The lanterns are lit and the water is settling.', W / 2, y + 84,
    { size: 16.5, align: 'center', colour: '#cfe3f2', weight: 500 });
  const rows = [
    ['Fish caught today', `${world.dayCatches}`],
    ['In the basket', `${world.basket.length} fish \u00b7 ${basketValue(world)} coins`],
    ['Sold today', `${world.dayEarned} coins`],
    ['Purse', `${world.coins} coins`],
    ['Species in the log', `${speciesSeen(world)} of ${SPECIES.length}`],
  ];
  if (world.bestEver) {
    const best = SPECIES.find((s) => s.id === world.bestEver.speciesId);
    rows.push(['Best fish ever', `${best.name} \u00b7 ${world.bestEver.weightKg.toFixed(2)} kg \u00b7 ${world.bestEver.value} coins`]);
  }
  rows.forEach(([label, value], i) => {
    const ry = y + 140 + i * 44;
    text(ctx, label, x + 70, ry, { size: 17.5, colour: '#a9bfd2', weight: 600 });
    text(ctx, value, x + w - 70, ry, { size: 17.5, align: 'right', colour: '#fff3da', weight: 800 });
  });
  text(ctx, 'What the day was worth, counted by lantern light.', W / 2, y + 140 + rows.length * 44 + 8,
    { size: 15, align: 'center', colour: '#9fb8cc', weight: 500 });
}
