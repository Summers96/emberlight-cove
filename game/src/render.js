// render.js — painting Emberlight Cove: a sky that melts through the
// day, layered hills, shimmering water with a sun-road, kelp and fish
// shadows below the surface, and a lantern-lit dock where the angler
// stands. Everything is canvas paths and gradients; no image files.

import { DOCK_EDGE, VIEW, WATERLINE, paletteAt } from './config.js';
import { drawFish } from './species.js';
import { ROD_TIP } from './fishing.js';
import { hourOf, spot } from './world.js';

const W = VIEW.width, H = VIEW.height;

export function drawScene(ctx, world, fishing) {
  const hour = hourOf(world);
  const pal = paletteAt(hour);
  const sun = sunPosition(hour);
  drawSky(ctx, pal, sun, hour, world.time);
  drawHills(ctx, pal);
  drawWater(ctx, world, pal, sun);
  drawUnderwater(ctx, world, pal);
  drawRipples(ctx, world);
  drawDock(ctx, world, pal, hour);
  drawAnglerAndRod(ctx, world, fishing, pal);
  drawLineAndBobber(ctx, world, fishing);
  drawHookedFish(ctx, world, fishing);
  drawAimMarker(ctx, world, fishing);
  drawParticles(ctx, world);
  drawVignette(ctx, hour);
}

function sunPosition(hour) {
  const t = Math.min(1, Math.max(0, (hour - 5.5) / (20.2 - 5.5)));
  return {
    x: 240 + t * 820,
    y: WATERLINE - 30 - Math.sin(t * Math.PI) * 265,
    t,
    isMoon: hour >= 20.4,
  };
}

function drawSky(ctx, pal, sun, hour, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATERLINE);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATERLINE + 2);

  // Stars fade in as the light goes.
  const starAlpha = Math.max(0, (hour - 18.6) / 2.2) * 0.9 + Math.max(0, (6.4 - hour)) * 0.5;
  if (starAlpha > 0.02) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % (WATERLINE - 140);
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.7);
      ctx.globalAlpha = starAlpha * tw * 0.85;
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun (or moon) with a breathing halo.
  const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
  halo.addColorStop(0, hexA(pal.sun, 0.75 * pal.glow));
  halo.addColorStop(0.35, hexA(pal.sun, 0.28 * pal.glow));
  halo.addColorStop(1, hexA(pal.sun, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.isMoon ? 24 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (sun.isMoon) {
    ctx.fillStyle = pal.skyMid;
    ctx.beginPath();
    ctx.arc(sun.x + 11, sun.y - 6, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  drawClouds(ctx, pal, time);
}

function drawClouds(ctx, pal, time) {
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const speed = 4 + i * 1.3;
    const x = ((i * 311 + time * speed) % (W + 420)) - 210;
    const y = 52 + (i * 53) % 190;
    const s = 0.7 + (i % 3) * 0.35;
    ctx.globalAlpha = 0.16 + (i % 3) * 0.05;
    ctx.fillStyle = pal.skyLow;
    for (const [dx, dy, r] of [[0, 0, 46], [42, 6, 34], [-44, 8, 30], [14, -14, 30]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * s, y + dy * s, r * s * 1.7, r * s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawHills(ctx, pal) {
  ridge(ctx, pal.hillFar, WATERLINE - 96, [0.0, 0.5, 0.28, 0.72, 0.4, 0.62, 0.3, 0.55], 58);
  ridge(ctx, pal.hillNear, WATERLINE - 40, [0.35, 0.15, 0.55, 0.22, 0.48, 0.18, 0.4, 0.26], 74);
  // A tiny lighthouse on the far headland, blinking after dark.
  const lx = 1158, ly = WATERLINE - 128;
  ctx.fillStyle = pal.hillNear;
  ctx.fillRect(lx - 7, ly, 14, 52);
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(lx - 7, ly + 12, 14, 9);
  ctx.fillRect(lx - 7, ly + 30, 14, 9);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(lx, ly - 4, 5, 0, Math.PI * 2);
  ctx.fill();
}

function ridge(ctx, colour, baseY, peaks, amp) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, WATERLINE + 2);
  const step = W / (peaks.length - 1);
  peaks.forEach((p, i) => {
    const x = i * step, y = baseY - p * amp;
    if (i === 0) ctx.lineTo(x, y);
    else {
      const px = (i - 1) * step, py = baseY - peaks[i - 1] * amp;
      ctx.quadraticCurveTo(px + step / 2, Math.min(py, y) - 16, x, y);
    }
  });
  ctx.lineTo(W, WATERLINE + 2);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, world, pal, sun) {
  const grad = ctx.createLinearGradient(0, WATERLINE, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, pal.waterDeep);
  grad.addColorStop(1, shade(pal.waterDeep, -28));
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATERLINE, W, H - WATERLINE);

  // The sun-road: a shimmering column of light under the sun.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 64; i++) {
    const y = WATERLINE + 8 + i * 4.6;
    const spread = 26 + i * 2.1;
    const wobble = Math.sin(world.time * 2.1 + i * 1.93) * spread * 0.4;
    const len = spread * (0.5 + 0.5 * Math.abs(Math.sin(i * 12.9898)));
    ctx.globalAlpha = 0.16 * pal.glow * (1 - i / 78);
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.ellipse(sun.x + wobble, y, len, 1.7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Wind streaks drifting across the surface.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 46; i++) {
    const y = WATERLINE + 14 + ((i * 61.7) % (H - WATERLINE - 40));
    const x = ((i * 271.3 + world.time * (9 + (i % 5) * 3)) % (W + 160)) - 80;
    const len = 26 + (i % 4) * 18;
    ctx.globalAlpha = 0.1 + 0.12 * Math.sin(world.time * 1.4 + i);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  ctx.restore();

  // Bright waterline where sky meets sea.
  ctx.fillStyle = hexA(pal.skyLow, 0.55);
  ctx.fillRect(0, WATERLINE - 1, W, 2.4);
}

function drawUnderwater(ctx, world, pal) {
  const kelpAmount = spot(world).kelp;
  // Sandy floor glow in the shallows.
  const floor = ctx.createLinearGradient(0, H - 130, 0, H);
  floor.addColorStop(0, 'rgba(240,214,160,0)');
  floor.addColorStop(1, `rgba(240,214,160,${0.2 * (1 - spot(world).depth)})`);
  ctx.fillStyle = floor;
  ctx.fillRect(0, H - 130, W, 130);

  // Rocks along the bottom.
  ctx.fillStyle = 'rgba(16,26,40,0.55)';
  for (let i = 0; i < 8; i++) {
    const x = 360 + i * 118 + (i % 3) * 22;
    ctx.beginPath();
    ctx.ellipse(x, H - 16 - (i % 2) * 12, 58 - (i % 3) * 9, 30, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Kelp strands swaying, denser in the Kelp Garden.
  const strands = Math.round(4 + kelpAmount * 16);
  for (let i = 0; i < strands; i++) {
    const baseX = 400 + ((i * 173.9) % 830);
    const height = 90 + ((i * 67) % 120) * (0.5 + kelpAmount);
    const sway = Math.sin(world.time * 0.9 + i * 1.3) * 14;
    ctx.strokeStyle = `rgba(46,110,74,${0.35 + kelpAmount * 0.3})`;
    ctx.lineWidth = 5 - (i % 3);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, H - 8);
    ctx.bezierCurveTo(baseX + sway * 0.4, H - height * 0.4, baseX - sway * 0.6, H - height * 0.75, baseX + sway, H - height);
    ctx.stroke();
    ctx.fillStyle = `rgba(64,140,92,${0.3 + kelpAmount * 0.3})`;
    for (let leaf = 1; leaf <= 3; leaf++) {
      const ly = H - height * leaf / 3.4;
      const lx = baseX + sway * leaf / 3.4 + (leaf % 2 ? 9 : -9);
      ctx.beginPath();
      ctx.ellipse(lx, ly, 13, 5, leaf % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Fish shadows cruising below: the promise of what's down there.
  for (const s of world.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(s.phase * 0.6) * 4);
    if (s.speed < 0) ctx.scale(-1, 1);
    ctx.fillStyle = `rgba(10,20,34,${s.depthShade})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, s.len / 2, s.len * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    const wag = Math.sin(s.phase * 2.2) * s.len * 0.08;
    ctx.moveTo(-s.len / 2, 0);
    ctx.lineTo(-s.len * 0.72, -s.len * 0.18 + wag);
    ctx.lineTo(-s.len * 0.72, s.len * 0.18 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawRipples(ctx, world) {
  ctx.save();
  for (const r of world.ripples) {
    if (r.life <= 0) continue;
    const fade = 1 - r.life / r.maxLife;
    ctx.strokeStyle = `rgba(255,255,255,${0.4 * fade})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.22 * fade})`;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

const DECK_Y = WATERLINE - 36;

function drawDock(ctx, world, pal, hour) {
  // Posts down into the water, with dark wet bands.
  for (const px of [36, 128, 220, 292]) {
    ctx.fillStyle = '#4a3826';
    ctx.fillRect(px, DECK_Y, 15, H - DECK_Y - 120);
    ctx.fillStyle = 'rgba(10,20,30,0.45)';
    ctx.fillRect(px, WATERLINE + 6, 15, H - WATERLINE - 126);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(px + 2, DECK_Y + 4, 3, 60);
  }
  // Deck planks with warm top light.
  for (let i = 0; i < 9; i++) {
    const x = i * 38 - 6;
    ctx.fillStyle = i % 2 ? '#7a5a3c' : '#86643f';
    ctx.fillRect(x, DECK_Y, 36, 15);
    ctx.fillStyle = 'rgba(255,220,170,0.28)';
    ctx.fillRect(x, DECK_Y, 36, 3);
    ctx.fillStyle = 'rgba(40,26,14,0.5)';
    ctx.fillRect(x, DECK_Y + 13, 36, 2);
  }
  ctx.fillStyle = '#5d4430';
  ctx.fillRect(0, DECK_Y + 15, DOCK_EDGE + 24, 9);

  // Crate, bucket with today's catch tails, coiled rope.
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(38, DECK_Y - 34, 44, 34);
  ctx.strokeStyle = 'rgba(50,34,18,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(38, DECK_Y - 34, 44, 34);
  ctx.beginPath();
  ctx.moveTo(38, DECK_Y - 34); ctx.lineTo(82, DECK_Y);
  ctx.moveTo(82, DECK_Y - 34); ctx.lineTo(38, DECK_Y);
  ctx.stroke();

  ctx.fillStyle = '#5c6b7a';
  ctx.beginPath();
  ctx.moveTo(96, DECK_Y - 30); ctx.lineTo(132, DECK_Y - 30);
  ctx.lineTo(127, DECK_Y); ctx.lineTo(101, DECK_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93a7ba';
  ctx.fillRect(94, DECK_Y - 33, 40, 5);
  const tails = Math.min(4, world.basket.length);
  for (let i = 0; i < tails; i++) {
    const tx = 104 + i * 7, wag = Math.sin(world.time * 5 + i * 2) * 3;
    ctx.fillStyle = ['#f28c4b', '#b8d4e2', '#8fd0c2', '#e2703a'][i % 4];
    ctx.beginPath();
    ctx.moveTo(tx, DECK_Y - 30);
    ctx.lineTo(tx - 5 + wag, DECK_Y - 46);
    ctx.lineTo(tx + 6 + wag, DECK_Y - 44);
    ctx.closePath(); ctx.fill();
  }

  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(168, DECK_Y - 3 - i * 4, 20 - i * 4, 6 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lantern post: its glow takes over as the day dies.
  const lx = 306;
  ctx.fillStyle = '#3d2c1e';
  ctx.fillRect(lx - 3, DECK_Y - 118, 7, 118);
  ctx.fillRect(lx - 3, DECK_Y - 118, 30, 6);
  const lampX = lx + 24, lampY = DECK_Y - 96;
  const darkness = Math.max(0, (hour - 17) / 3.4) + Math.max(0, (6.6 - hour)) * 0.7;
  if (darkness > 0.03) {
    const glow = ctx.createRadialGradient(lampX, lampY, 2, lampX, lampY, 130);
    glow.addColorStop(0, `rgba(255,190,110,${0.55 * Math.min(1, darkness)})`);
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lampX - 130, lampY - 130, 260, 260);
  }
  ctx.strokeStyle = '#2c2015';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lampX, DECK_Y - 112); ctx.lineTo(lampX, lampY - 12); ctx.stroke();
  ctx.fillStyle = '#2c2015';
  ctx.fillRect(lampX - 9, lampY - 13, 18, 5);
  ctx.fillRect(lampX - 9, lampY + 11, 18, 4);
  ctx.fillStyle = darkness > 0.05 ? '#ffcf87' : '#d8c9a8';
  ctx.fillRect(lampX - 7, lampY - 8, 14, 19);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(lampX - 4, lampY - 5, 4, 12);

  // Reflection of the dock shimmering below.
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.fillStyle = '#2c2015';
  for (let i = 0; i < 22; i++) {
    const y = WATERLINE + 12 + i * 7;
    const wob = Math.sin(world.time * 1.8 + i * 1.4) * 7;
    ctx.fillRect(6 + wob, y, DOCK_EDGE - 20 - i * 7, 3.4);
  }
  ctx.restore();
}

function drawAnglerAndRod(ctx, world, fishing, pal) {
  const feetY = DECK_Y;
  const hipX = 212, hipY = feetY - 52;
  const shoulderX = 218, shoulderY = feetY - 102;
  const bob = Math.sin(world.time * 1.6) * 1.4;
  ctx.save();
  ctx.lineCap = 'round';

  // Legs and boots.
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(hipX - 4, hipY); ctx.lineTo(hipX - 12, feetY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 6, hipY); ctx.lineTo(hipX + 16, feetY - 4); ctx.stroke();
  ctx.fillStyle = '#22303e';
  ctx.fillRect(hipX - 22, feetY - 7, 20, 7);
  ctx.fillRect(hipX + 8, feetY - 7, 20, 7);

  // Coat: a warm rust silhouette against the sky.
  const coat = ctx.createLinearGradient(0, shoulderY, 0, hipY + 16);
  coat.addColorStop(0, '#c65f3d');
  coat.addColorStop(1, '#9c4527');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY + bob);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY + 2 + bob, shoulderX + 15, hipY + 14);
  ctx.lineTo(hipX - 18, hipY + 16);
  ctx.quadraticCurveTo(shoulderX - 22, shoulderY + 34 + bob, shoulderX - 17, shoulderY + bob);
  ctx.fill();
  ctx.fillStyle = '#e8b04b';
  ctx.fillRect(shoulderX - 18, hipY + 8, 36, 5);   // belt

  // Head, scarf and wide-brim hat.
  const headY = shoulderY - 16 + bob;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(shoulderX + 3, headY, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.arc(shoulderX - 3, headY + 2, 11, Math.PI * 0.5, Math.PI * 1.45); ctx.fill();
  ctx.fillStyle = '#2e6f6a';
  ctx.fillRect(shoulderX - 9, shoulderY - 6 + bob, 26, 8);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.ellipse(shoulderX + 3, headY - 9, 26, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(shoulderX - 13, headY - 10);
  ctx.quadraticCurveTo(shoulderX + 3, headY - 30, shoulderX + 19, headY - 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b34a24';
  ctx.fillRect(shoulderX - 13, headY - 13, 32, 5);

  // Arms reaching to the rod grip; the rod bends with the load.
  const gripX = 246, gripY = shoulderY + 26 + bob;
  ctx.strokeStyle = '#b35434';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(shoulderX + 8, shoulderY + 10 + bob); ctx.lineTo(gripX, gripY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shoulderX + 2, shoulderY + 16 + bob); ctx.lineTo(gripX - 12, gripY + 12); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();

  const bend = fishing.rodBend;
  const tipX = ROD_TIP.x + bend * 26;
  const tipY = ROD_TIP.y + bend * 44;
  fishing.tipX = tipX;
  fishing.tipY = tipY;
  ctx.strokeStyle = '#6e4a2f';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 14);
  ctx.quadraticCurveTo(gripX + 44, gripY - 34 - bend * 6, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(gripX + 30, gripY - 26);
  ctx.quadraticCurveTo(gripX + 58, gripY - 44 - bend * 8, tipX, tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#3d4a58';
  ctx.beginPath(); ctx.arc(gripX + 2, gripY + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4de';
  ctx.beginPath(); ctx.arc(gripX + 2, gripY + 13, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLineAndBobber(ctx, world, fishing) {
  const tipX = fishing.tipX ?? ROD_TIP.x;
  const tipY = fishing.tipY ?? ROD_TIP.y;
  const state = fishing.state;
  ctx.save();
  if (state === 'fight' && fishing.fish) {
    // Taut line to the fish, coloured by tension.
    const t = Math.min(1, fishing.tension);
    ctx.strokeStyle = t < 0.55 ? 'rgba(240,248,255,0.85)' : t < 0.8 ? 'rgba(255,196,86,0.95)' : 'rgba(255,92,72,0.98)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    const midX = (tipX + fishing.fish.x) / 2;
    const midY = Math.min(tipY, fishing.fish.y) - 8 + t * 14;
    ctx.quadraticCurveTo(midX, midY, fishing.fish.x + 18, fishing.fish.y - 4);
    ctx.stroke();
  } else if (state !== 'card') {
    // Slack line drooping to the bobber.
    ctx.strokeStyle = 'rgba(240,248,255,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    const sag = state === 'cast' ? 6 : 42;
    ctx.quadraticCurveTo((tipX + fishing.bobber.x) / 2, Math.max(tipY, fishing.bobber.y) + sag,
      fishing.bobber.x, fishing.bobber.y - 4);
    ctx.stroke();
    drawBobber(ctx, fishing.bobber.x, fishing.bobber.y, state === 'bite');
  }
  ctx.restore();
}

function drawBobber(ctx, x, y, biting) {
  ctx.save();
  ctx.translate(x, y);
  if (biting) {
    ctx.strokeStyle = 'rgba(255,120,80,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -6, 17, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.arc(0, 0, 7.5, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7f2e8';
  ctx.fillRect(-1.6, -17, 3.2, 11);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(0, -18, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHookedFish(ctx, world, fishing) {
  if (fishing.state !== 'fight' || !fishing.fish) return;
  const fish = fishing.fish;
  const len = 74 + Math.min(120, fish.weightKg * 26);
  ctx.save();
  ctx.translate(fish.x, fish.y);
  // It faces away from the dock, pulling for deep water.
  ctx.rotate(fish.jump > 0 ? -0.5 * Math.sin(fish.jump * Math.PI) : Math.sin(fish.phase * 0.5) * 0.08);
  drawFish(ctx, fish.species, len, fish.phase * 1.6);
  ctx.restore();
  // Wake and foam around the fight.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(fish.x, WATERLINE + 8, 34 + i * 22 + Math.sin(world.time * 6 + i) * 5, 7 + i * 3.4, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.5 - i * 0.14;
    ctx.stroke();
  }
  ctx.restore();
}

function drawAimMarker(ctx, world, fishing) {
  if (fishing.state !== 'aim' && fishing.state !== 'charge') return;
  const x = fishing.aimX;
  const pulse = 1 + Math.sin(world.time * 4) * 0.12;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(x, WATERLINE + 10, 30 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.beginPath();
  ctx.ellipse(x, WATERLINE + 10, 48 * pulse, 12 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([4, 7]);
  ctx.strokeStyle = 'rgba(255,240,210,0.45)';
  ctx.beginPath();
  ctx.moveTo(fishing.tipX ?? ROD_TIP.x, fishing.tipY ?? ROD_TIP.y);
  ctx.quadraticCurveTo((x + ROD_TIP.x) / 2, WATERLINE - 190, x, WATERLINE + 6);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  for (const p of world.particles) {
    const fade = 1 - p.life / p.maxLife;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(220,242,255,${0.85 * fade})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.25, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.colour || '#ffd98a';
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function drawVignette(ctx, hour) {
  const grad = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  grad.addColorStop(0, 'rgba(10,14,26,0)');
  grad.addColorStop(1, `rgba(10,14,26,${hour > 18.5 ? 0.42 : 0.26})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
}

// ---- colour helpers ---------------------------------------------------

export function hexA(hex, alpha) {
  if (hex.startsWith('rgb')) {
    const parts = hex.match(/\d+/g);
    return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`;
  }
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function shade(colour, amount) {
  const parts = colour.startsWith('rgb')
    ? colour.match(/\d+/g).map(Number)
    : [parseInt(colour.slice(1, 3), 16), parseInt(colour.slice(3, 5), 16), parseInt(colour.slice(5, 7), 16)];
  const [r, g, b] = parts.map((v) => Math.max(0, Math.min(255, v + amount)));
  return `rgb(${r},${g},${b})`;
}
