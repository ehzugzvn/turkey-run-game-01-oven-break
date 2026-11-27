// render.js — all drawing: the farmyard, the barn, the kitchen, the
// three-lane track, the turkey, the farmer, every hazard, the HUD and
// the title / caught / escaped screens. All art is drawn in canvas code
// (no images); the palette is burnt orange, brown, gold and deep green.
import { CONFIG } from './config.js';

const P = CONFIG.PALETTE;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px Trebuchet MS, Verdana, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawBackground(ctx, stageIdx, distanceM, time) {
  const W = CONFIG.VIEW_W;
  const H = CONFIG.VIEW_H;
  const stage = CONFIG.STAGES[stageIdx];

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 420);
  sky.addColorStop(0, P.skyTop);
  sky.addColorStop(1, stage.sky);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 430);

  // Sun and slow clouds.
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 1120, 90, 46, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 430 + time * 12) % (W + 260)) - 130;
    const cy = 70 + i * 46;
    ellipse(ctx, cx, cy, 62, 20);
    ellipse(ctx, cx + 40, cy + 6, 46, 16);
  }

  // Distant hills.
  ctx.fillStyle = stageIdx === 2 ? '#8a6a44' : P.grassDark;
  ctx.beginPath();
  ctx.moveTo(0, 430);
  for (let x = 0; x <= W; x += 80) {
    ctx.lineTo(x, 400 + Math.sin((x + distanceM * 8) * 0.004) * 18);
  }
  ctx.lineTo(W, 430);
  ctx.closePath();
  ctx.fill();

  if (stageIdx === 0) drawFarmyardBackdrop(ctx, distanceM);
  else if (stageIdx === 1) drawBarnBackdrop(ctx, distanceM);
  else drawKitchenBackdrop(ctx, distanceM);

  // Ground: grass strip, then the dirt track holding the three lanes.
  ctx.fillStyle = P.grass;
  ctx.fillRect(0, 430, W, 40);
  ctx.fillStyle = P.grassDark;
  ctx.fillRect(0, 466, W, 6);
  const dirt = ctx.createLinearGradient(0, 472, 0, H);
  dirt.addColorStop(0, P.dirt);
  dirt.addColorStop(1, P.dirtDark);
  ctx.fillStyle = dirt;
  ctx.fillRect(0, 472, W, H - 472);
}

function drawFarmyardBackdrop(ctx, distanceM) {
  const W = CONFIG.VIEW_W;
  // Red barn that scrolls past, fence posts, hay bales.
  const barnX = W - ((distanceM * 30) % (W + 500)) + 80;
  ctx.fillStyle = '#a83c22';
  ctx.fillRect(barnX, 250, 220, 180);
  ctx.fillStyle = '#7e2c18';
  ctx.beginPath();
  ctx.moveTo(barnX - 16, 252);
  ctx.lineTo(barnX + 110, 180);
  ctx.lineTo(barnX + 236, 252);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2d8a0';
  ctx.fillRect(barnX + 85, 330, 50, 100);
  ctx.strokeStyle = '#7e2c18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(barnX + 85, 330);
  ctx.lineTo(barnX + 135, 430);
  ctx.moveTo(barnX + 135, 330);
  ctx.lineTo(barnX + 85, 430);
  ctx.stroke();
  // Fence line.
  ctx.fillStyle = P.wood;
  for (let x = 0; x < W; x += 90) {
    const fx = x - ((distanceM * 50) % 90);
    ctx.fillRect(fx, 400, 10, 34);
  }
  ctx.fillRect(0, 408, W, 6);
  // Hay bales.
  ctx.fillStyle = '#e8c25a';
  ellipse(ctx, 180, 428, 46, 22);
  ellipse(ctx, 980, 432, 52, 20);
}

function drawBarnBackdrop(ctx, distanceM) {
  const W = CONFIG.VIEW_W;
  // Wooden plank wall with beams and a hayloft window.
  ctx.fillStyle = P.wood;
  ctx.fillRect(0, 150, W, 282);
  ctx.fillStyle = P.woodDark;
  for (let x = 0; x < W; x += 110) ctx.fillRect(x, 150, 8, 282);
  ctx.fillRect(0, 150, W, 14);
  ctx.fillRect(0, 300, W, 12);
  // Hayloft window with warm light.
  const wx = 880 - ((distanceM * 20) % (W + 300));
  ctx.fillStyle = '#2c1c10';
  ctx.fillRect(wx, 200, 120, 90);
  ctx.fillStyle = '#ffd977';
  ctx.fillRect(wx + 10, 210, 100, 70);
  ctx.fillStyle = '#2c1c10';
  ctx.fillRect(wx + 56, 210, 8, 70);
  ctx.fillRect(wx + 10, 240, 100, 8);
  // Hanging lanterns.
  for (let i = 0; i < 3; i++) {
    const lx = 200 + i * 420;
    ctx.strokeStyle = '#2c1c10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 162);
    ctx.lineTo(lx, 196);
    ctx.stroke();
    ctx.fillStyle = '#ffb52e';
    ellipse(ctx, lx, 210, 14, 18);
  }
}

function drawKitchenBackdrop(ctx, distanceM) {
  const W = CONFIG.VIEW_W;
  // Tiled wall, a long wooden table, hanging pots and a window.
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(0, 120, W, 312);
  ctx.strokeStyle = '#c9b892';
  ctx.lineWidth = 2;
  for (let y = 150; y < 432; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  for (let x = 0; x < W; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 120);
    ctx.lineTo(x, 432);
    ctx.stroke();
  }
  // Window with evening light and the forest gate beyond.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(150, 170, 180, 150);
  ctx.fillStyle = '#7ec850';
  ctx.fillRect(162, 182, 156, 126);
  ctx.fillStyle = '#2c5c1e';
  ctx.beginPath();
  ctx.moveTo(162, 308);
  ctx.lineTo(240, 210);
  ctx.lineTo(318, 308);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'FOREST GATE →', 240, 200, 20, '#fff8e0', 'center', 'bold');
  // Hanging copper pots.
  for (let i = 0; i < 4; i++) {
    const px = 560 + i * 150 - ((distanceM * 8) % 60);
    ctx.fillStyle = '#b56a2e';
    ctx.beginPath();
    ctx.arc(px, 190, 26, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(px - 26, 188, 52, 10);
  }
  // Table edge.
  ctx.fillStyle = P.wood;
  ctx.fillRect(0, 420, W, 14);
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(0, 432, W, 6);
}

// ---- Track, turkey, farmer, hazards ----

export function drawTrack(ctx, distanceM) {
  const W = CONFIG.VIEW_W;
  // Lane divider dashes scrolling with the world.
  ctx.strokeStyle = 'rgba(255,240,200,0.55)';
  ctx.lineWidth = 5;
  ctx.setLineDash([34, 30]);
  ctx.lineDashOffset = -(distanceM * CONFIG.PX_PER_METRE) % 64;
  for (const y of [442, 542]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Scattered leaves and pebbles for speed feel.
  ctx.fillStyle = 'rgba(90,50,20,0.5)';
  for (let i = 0; i < 14; i++) {
    const lx = ((i * 173 + 40 - distanceM * 50) % (W + 60) + W + 60) % (W + 60) - 30;
    const ly = 480 + ((i * 97) % 220);
    ellipse(ctx, lx, ly, 7, 4);
  }
}

export function drawTurkey(ctx, turkey, time) {
  const s = turkey.state;
  const x = CONFIG.TURKEY_X;
  const groundY = s.y;
  const topY = groundY - s.jumpY;
  const ducking = s.ducking;
  const wiggle = s.wiggleTimer > 0 ? Math.sin(time * 14) * 0.12 : 0;
  const bob = s.jumpY === 0 && !ducking ? Math.sin(s.stepPhase * 2) * 3 : 0;
  const hurtFlash = s.hurtTimer > 0 && Math.floor(time * 16) % 2 === 0;

  ctx.save();
  ctx.translate(x, topY + bob);
  ctx.rotate(wiggle);
  if (hurtFlash) ctx.globalAlpha = 0.45;

  const bodyRx = ducking ? 40 : 34;
  const bodyRy = ducking ? 20 : 30;
  // Tail feathers: a fan of autumn colours.
  const tailColors = ['#c96a2e', '#e8a020', '#8a4a1a', '#d98a3d', '#b5541e'];
  for (let i = 0; i < 5; i++) {
    const ang = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(-26, -6);
    ctx.rotate(ang - Math.PI / 2 + 0.5);
    ctx.fillStyle = tailColors[i];
    ellipse(ctx, 0, -20, 9, 22);
    ctx.restore();
  }
  // Legs (two, stepping).
  ctx.strokeStyle = '#e8a020';
  ctx.lineWidth = 5;
  const step = Math.sin(s.stepPhase * 2) * 8;
  ctx.beginPath();
  ctx.moveTo(-8, 22);
  ctx.lineTo(-8 + step, 34);
  ctx.moveTo(8, 22);
  ctx.lineTo(8 - step, 34);
  ctx.stroke();
  // Body.
  ctx.fillStyle = P.turkeyBody;
  ellipse(ctx, 0, 0, bodyRx, bodyRy);
  ctx.fillStyle = P.turkeyBelly;
  ellipse(ctx, 6, 8, bodyRx - 12, bodyRy - 10);
  // Wing.
  ctx.fillStyle = '#6e4520';
  ctx.save();
  ctx.translate(-4, -2);
  ctx.rotate(ducking ? 0.5 : -0.3 + Math.sin(s.stepPhase * 2) * 0.12);
  ellipse(ctx, 0, 0, 18, 10);
  ctx.restore();
  // Neck and head.
  ctx.fillStyle = P.turkeyBody;
  ctx.fillRect(16, -42, 12, 30);
  ctx.fillStyle = P.turkeyHead;
  ellipse(ctx, 24, -46, 13, 12);
  // Beak + wattle.
  ctx.fillStyle = P.beak;
  ctx.beginPath();
  ctx.moveTo(34, -48);
  ctx.lineTo(48, -43);
  ctx.lineTo(34, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = P.wattle;
  ellipse(ctx, 30, -34, 4, 8);
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 27, -49, 3, 3);
  ctx.fillStyle = '#fff';
  ellipse(ctx, 28, -50, 1.2, 1.2);
  // A little red head crest.
  ctx.fillStyle = '#c22f2f';
  ellipse(ctx, 22, -58, 6, 4);
  ctx.restore();
}

export function drawFarmer(ctx, farmer) {
  const s = farmer.state;
  const x = s.x;
  const y = s.y;
  const step = Math.sin(s.stepPhase * 2) * 7;
  const bonking = farmer.isBonking();

  ctx.save();
  ctx.translate(x, y);
  if (bonking) ctx.rotate(Math.sin(Date.now() / 60) * 0.06);
  // Legs: blue overalls, running.
  ctx.strokeStyle = '#2e4a6e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.lineTo(-6 + step, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(6 - step, 0);
  ctx.stroke();
  // Body: checked shirt + overalls.
  ctx.fillStyle = P.farmerShirt;
  roundRect(ctx, -20, -78, 40, 48, 8);
  ctx.fill();
  ctx.fillStyle = '#2e4a6e';
  ctx.fillRect(-20, -52, 40, 22);
  // Throwing arm: raised high while winding up.
  const armUp = s.armRaise;
  ctx.strokeStyle = P.farmerShirt;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -66);
  ctx.lineTo(14 + 26 - armUp * 10, -66 - armUp * 34);
  ctx.stroke();
  if (farmer.isWindingUp()) {
    // The pot glints in his hand: the telegraph.
    ctx.fillStyle = '#7a7a88';
    ellipse(ctx, 14 + 26 - armUp * 10, -66 - armUp * 34 - 8, 11, 9);
    ctx.fillStyle = '#ffd977';
    ellipse(ctx, 14 + 26 - armUp * 10, -66 - armUp * 34 - 8, 4, 4);
  }
  // Head + straw hat.
  ctx.fillStyle = '#e8b88a';
  ellipse(ctx, 0, -90, 13, 13);
  ctx.fillStyle = P.farmerHat;
  ellipse(ctx, 0, -100, 24, 6);
  ctx.fillRect(-12, -116, 24, 16);
  // Moustache.
  ctx.fillStyle = '#6e4520';
  ctx.fillRect(-9, -84, 18, 4);
  // Bonk stars when the pot hits his head.
  if (bonking) {
    ctx.fillStyle = '#ffd977';
    for (let i = 0; i < 3; i++) {
      const ang = (i * 2.1 + Date.now() / 300) % (Math.PI * 2);
      const sx = Math.cos(ang) * 30;
      const sy = -108 + Math.sin(ang) * 14;
      drawStar(ctx, sx, sy, 7);
    }
    text(ctx, 'BONK!', 0, -140, 26, '#c22f2f', 'center', 'bold');
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// ---- Hazards, pots, HUD, screens ----

export function drawHazards(ctx, field, helpers, time) {
  for (const hz of field.hazards) {
    if (hz.kind === 'fence') drawFence(ctx, hz);
    else if (hz.kind === 'crate') drawCrate(ctx, hz);
    else if (hz.kind === 'oven') drawOven(ctx, hz, helpers, time);
    else if (hz.kind === 'knife') drawKnife(ctx, hz, helpers, time);
    else if (hz.kind === 'corn') drawCorn(ctx, hz, time);
  }
}

function drawFence(ctx, hz) {
  const x = hz.x;
  const y = hz.y;
  ctx.fillStyle = P.wood;
  ctx.fillRect(x, y - 56, 8, 56);
  ctx.fillRect(x + 38, y - 56, 8, 56);
  ctx.fillStyle = '#a86a3a';
  ctx.fillRect(x - 4, y - 50, 54, 9);
  ctx.fillRect(x - 4, y - 30, 54, 9);
  // A warning pumpkin on the post.
  ctx.fillStyle = '#e8721a';
  ellipse(ctx, x + 4, y - 62, 9, 8);
  ctx.fillStyle = '#3a5c28';
  ctx.fillRect(x + 2, y - 72, 4, 8);
}

function drawCrate(ctx, hz) {
  const x = hz.x;
  const y = hz.y;
  ctx.fillStyle = '#b07a3e';
  ctx.fillRect(x, y - 148, 62, 148);
  ctx.strokeStyle = '#7a4a26';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, y - 146, 58, 144);
  ctx.beginPath();
  ctx.moveTo(x + 2, y - 146);
  ctx.lineTo(x + 60, y - 2);
  ctx.moveTo(x + 60, y - 146);
  ctx.lineTo(x + 2, y - 2);
  ctx.stroke();
  text(ctx, 'HAY', x + 31, y - 78, 20, '#7a4a26', 'center', 'bold');
}

function drawOven(ctx, hz, helpers, time) {
  const x = hz.x;
  const open = helpers.ovenDoorOpen(hz);
  const phase = helpers.ovenDoorPhase(hz);
  const topY = CONFIG.LANE_Y[0] - 150;
  // Iron body across all three lanes.
  ctx.fillStyle = P.ovenIron;
  roundRect(ctx, x - 6, topY, 122, 330, 10);
  ctx.fill();
  ctx.fillStyle = '#33333a';
  ctx.fillRect(x - 6, topY, 122, 26);
  // Flames licking out of the top vents.
  ctx.fillStyle = P.ovenFire;
  for (let i = 0; i < 4; i++) {
    const fx = x + 14 + i * 28;
    const fh = 18 + Math.sin(time * 9 + i * 2) * 7;
    ctx.beginPath();
    ctx.moveTo(fx - 10, topY + 26);
    ctx.quadraticCurveTo(fx, topY - fh, fx + 10, topY + 26);
    ctx.closePath();
    ctx.fill();
  }
  // The door: a gap at jump height when open, a glowing grate when shut.
  const gapTop = CONFIG.LANE_Y[1] - 150;
  const gapBottom = CONFIG.LANE_Y[1] - 45;
  if (open) {
    ctx.fillStyle = '#ffb52e';
    ctx.fillRect(x + 8, gapTop, 94, gapBottom - gapTop);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(x + 20, gapTop + 12, 70, 26);
    text(ctx, 'JUMP THROUGH!', x + 55, gapTop - 22, 18, '#ffd977', 'center', 'bold');
  } else {
    ctx.fillStyle = '#ff7a1a';
    ctx.fillRect(x + 8, gapTop, 94, gapBottom - gapTop);
    ctx.fillStyle = '#5d3620';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 20 + i * 22, gapTop + 6, 6, gapBottom - gapTop - 12);
    // Door countdown: the door lifts again soon.
    const untilOpen = Math.ceil((1 - phase) * CONFIG.OVEN_DOOR_PERIOD_S * 10) / 10;
    text(ctx, `DOOR LIFTS IN ${untilOpen.toFixed(1)}s`, x + 55, gapTop - 22, 16, '#ffd977', 'center', 'bold');
  }
  // Warning sign.
  ctx.fillStyle = '#f2d8a0';
  roundRect(ctx, x + 22, CONFIG.LANE_Y[2] + 8, 66, 26, 6);
  ctx.fill();
  text(ctx, 'HOT!', x + 55, CONFIG.LANE_Y[2] + 21, 16, '#a83c22', 'center', 'bold');
}

function drawKnife(ctx, hz, helpers, time) {
  const x = hz.x;
  const y = hz.y;
  const phase = helpers.knifePhase(hz);
  const shake = phase === 'telegraph' ? Math.sin(time * 40) * 4 : 0;
  const down = phase === 'sweep' ? 62 : 0;
  // Handle + chain from above.
  ctx.strokeStyle = '#3a3a42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 27, y - 210);
  ctx.lineTo(x + 27 + shake, y - 120 - down);
  ctx.stroke();
  // The blade.
  ctx.save();
  ctx.translate(x + 27 + shake, y - 60 - down);
  ctx.rotate(phase === 'telegraph' ? Math.sin(time * 30) * 0.08 : 0);
  ctx.fillStyle = P.knifeSteel;
  ctx.beginPath();
  ctx.moveTo(-26, -34);
  ctx.lineTo(26, -34);
  ctx.lineTo(26, 18);
  ctx.lineTo(0, 40);
  ctx.lineTo(-26, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a8f98';
  ctx.fillRect(-26, -34, 52, 8);
  ctx.restore();
  // Telegraph: red flash + warning while it winds up.
  if (phase === 'telegraph') {
    ctx.fillStyle = 'rgba(194,47,47,0.25)';
    ctx.fillRect(x - 10, y - 130, 74, 130);
    text(ctx, '!', x + 27, y - 150, 30, '#c22f2f', 'center', 'bold');
  }
  if (phase === 'sweep') {
    text(ctx, 'DUCK!', x + 27, y - 150, 18, '#ffd977', 'center', 'bold');
  }
}

function drawCorn(ctx, hz, time) {
  const x = hz.x + 17;
  const y = hz.y - 22 + Math.sin(time * 5 + hz.x * 0.01) * 3;
  ctx.fillStyle = '#3a5c28';
  ellipse(ctx, x - 12, y + 8, 10, 5);
  ctx.fillStyle = P.cornGold;
  ellipse(ctx, x, y, 13, 20);
  ctx.fillStyle = '#d9a41e';
  for (let i = -1; i <= 1; i++) {
    ctx.fillRect(x - 8 + i * 8, y - 14, 3, 28);
  }
}

export function drawPot(ctx, pot, time) {
  // Landing shadow: the telegraph the player reads.
  if (!pot.landed) {
    ctx.fillStyle = 'rgba(194,47,47,0.35)';
    ellipse(ctx, pot.targetX, pot.targetY, 34, 10);
    ctx.strokeStyle = '#c22f2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pot.targetX, pot.targetY, 34, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // The pot itself, spinning through the air: dark iron with a bright rim.
  ctx.save();
  ctx.translate(pot.x, pot.y);
  ctx.rotate(pot.landed ? 0 : time * 9);
  ctx.fillStyle = '#3a3a44';
  ctx.beginPath();
  ctx.arc(0, 0, CONFIG.POT_R + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd977';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, CONFIG.POT_R + 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#8a8a98';
  ctx.beginPath();
  ctx.arc(-4, -5, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (pot.landed) {
    // Shards + a puff of dust.
    ctx.fillStyle = '#7a7a88';
    for (let i = 0; i < 5; i++) {
      const a = (i * 1.3) % (Math.PI * 2);
      ellipse(ctx, pot.targetX + Math.cos(a) * 22, pot.targetY - 4 + Math.sin(a) * 6, 5, 3);
    }
    ctx.fillStyle = 'rgba(200,180,140,0.5)';
    ellipse(ctx, pot.targetX, pot.targetY - 6, 26, 10);
  }
}

// ---- HUD and screens ----

export function drawHUD(ctx, hud) {
  const W = CONFIG.VIEW_W;
  // Top bar.
  ctx.fillStyle = 'rgba(30,20,10,0.55)';
  roundRect(ctx, 16, 12, W - 32, 56, 12);
  ctx.fill();
  text(ctx, `SCORE ${hud.score}`, 40, 42, 26, '#ffd977', 'left', 'bold');
  text(ctx, `DISTANCE ${Math.floor(hud.distanceM)} m`, 330, 42, 24, '#fff8e0', 'left', 'bold');
  text(ctx, `STAGE ${hud.stageName}`, 640, 42, 24, '#fff8e0', 'left', 'bold');
  // Lives as little turkey heads.
  for (let i = 0; i < hud.livesMax; i++) {
    const lx = 980 + i * 44;
    ctx.fillStyle = i < hud.lives ? '#e8a020' : 'rgba(255,255,255,0.25)';
    ellipse(ctx, lx, 40, 14, 12);
    ctx.fillStyle = i < hud.lives ? '#c96a3b' : 'rgba(255,255,255,0.25)';
    ellipse(ctx, lx + 8, 30, 7, 6);
  }
  text(ctx, hud.muted ? 'MUTED (M)' : 'M: MUTE', 1230, 42, 16, '#fff8e0', 'right', 'bold');
  // Combo badge.
  if (hud.combo >= 2) {
    ctx.fillStyle = '#c22f2f';
    roundRect(ctx, 16, 80, 230, 40, 10);
    ctx.fill();
    text(ctx, `COMBO x${hud.combo}  ·  x${hud.multiplier.toFixed(2)}`, 131, 101, 20, '#fff8e0', 'center', 'bold');
  }
  // Floating score popups.
  ctx.textAlign = 'center';
  for (const pop of hud.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    text(ctx, pop.label, pop.x, pop.y, 22, '#ffd977', 'center', 'bold');
    ctx.globalAlpha = 1;
  }
  // Stage banner while it is showing.
  if (hud.banner) {
    ctx.globalAlpha = Math.min(1, hud.bannerLife * 2);
    ctx.fillStyle = 'rgba(30,20,10,0.6)';
    ctx.fillRect(0, 300, W, 90);
    text(ctx, hud.banner, W / 2, 330, 44, '#ffd977', 'center', 'bold');
    text(ctx, hud.bannerSub || '', W / 2, 368, 20, '#fff8e0', 'center', 'bold');
    ctx.globalAlpha = 1;
  }
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(20,12,6,0.62)';
  ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
}

function panel(ctx, y, h) {
  ctx.fillStyle = 'rgba(40,24,10,0.92)';
  roundRect(ctx, 240, y, 800, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8a020';
  ctx.lineWidth = 4;
  roundRect(ctx, 240, y, 800, h, 18);
  ctx.stroke();
}

function bigButton(ctx, label, y) {
  ctx.fillStyle = '#e8721a';
  roundRect(ctx, 490, y, 300, 58, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd977';
  ctx.lineWidth = 3;
  roundRect(ctx, 490, y, 300, 58, 12);
  ctx.stroke();
  text(ctx, label, 640, y + 30, 26, '#fff8e0', 'center', 'bold');
}

export function drawTitle(ctx, time) {
  const W = CONFIG.VIEW_W;
  // Big title with a dark outline so it reads against the bright sky.
  ctx.font = 'bold 84px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#5d2c10';
  ctx.strokeText('OVEN BREAK', W / 2, 150);
  ctx.fillStyle = '#fff3c4';
  ctx.fillText('OVEN BREAK', W / 2, 150);
  text(ctx, 'A TURKEY ESCAPE GAME', W / 2, 210, 28, '#7a3c10', 'center', 'bold');
  text(ctx, 'Thanksgiving is coming. The farmer wants dinner. RUN.', W / 2, 252, 22, '#5d2c10', 'center', 'bold');
  // Controls card.
  panel(ctx, 300, 190);
  text(ctx, 'HOW TO ESCAPE', 640, 332, 24, '#ffd977', 'center', 'bold');
  text(ctx, '← → or A / D — switch lanes      SPACE / ↑ — jump', 640, 372, 21, '#fff8e0', 'center', 'bold');
  text(ctx, '↓ — duck under the carving knife      CLICK a lane to run there', 640, 404, 21, '#fff8e0', 'center', 'bold');
  text(ctx, 'Jump the oven when its door is UP. Dodge the pots. Grab corn.', 640, 436, 21, '#fff8e0', 'center', 'bold');
  text(ctx, '3 lives. Reach the forest gate at 1400 m to ESCAPE.', 640, 468, 21, '#ffd977', 'center', 'bold');
  bigButton(ctx, '▶  START RUNNING', 530);
  text(ctx, 'or press ENTER', 640, 620, 18, '#fff8e0', 'center', 'bold');
  // A bobbing turkey mascot, standing clear of the panel on the right.
  const bob = Math.sin(time * 3) * 6;
  ctx.save();
  ctx.translate(1150, 640 + bob);
  ctx.scale(0.9, 0.9);
  ctx.fillStyle = P.turkeyBody;
  ellipse(ctx, 0, 0, 34, 28);
  ctx.fillStyle = P.turkeyHead;
  ellipse(ctx, 24, -40, 13, 12);
  ctx.fillStyle = P.beak;
  ctx.beginPath();
  ctx.moveTo(34, -42);
  ctx.lineTo(48, -37);
  ctx.lineTo(34, -34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCaught(ctx, hud) {
  dimScreen(ctx);
  panel(ctx, 150, 330);
  text(ctx, 'CAUGHT!', 640, 210, 64, '#ff8a5a', 'center', 'bold');
  text(ctx, 'The farmer has you. Dinner is served...', 640, 268, 24, '#fff8e0', 'center', 'bold');
  text(ctx, `You ran ${Math.floor(hud.distanceM)} m  ·  Score ${hud.score}  ·  Best combo x${hud.bestCombo}`, 640, 318, 22, '#ffd977', 'center', 'bold');
  text(ctx, 'The oven was SO close. Run again — the forest gate is waiting.', 640, 356, 20, '#fff8e0', 'center', 'bold');
  bigButton(ctx, '↻  RUN AGAIN', 400);
  text(ctx, 'or press ENTER', 640, 500, 18, '#fff8e0', 'center', 'bold');
}

export function drawEscaped(ctx, hud) {
  dimScreen(ctx);
  panel(ctx, 150, 330);
  text(ctx, 'ESCAPED!', 640, 210, 64, '#7ec850', 'center', 'bold');
  text(ctx, 'Through the back door and into the forest. Free at last!', 640, 268, 24, '#fff8e0', 'center', 'bold');
  text(ctx, `1400 m  ·  Score ${hud.score}  ·  Lives left ${hud.lives}  ·  Best combo x${hud.bestCombo}`, 640, 318, 22, '#ffd977', 'center', 'bold');
  text(ctx, 'The turkey does a victory wiggle. The farmer is still looking for his pots.', 640, 356, 20, '#fff8e0', 'center', 'bold');
  bigButton(ctx, '↻  RUN AGAIN', 400);
  text(ctx, 'or press ENTER', 640, 500, 18, '#fff8e0', 'center', 'bold');
}

export function drawPaused(ctx) {
  dimScreen(ctx);
  text(ctx, 'PAUSED', 640, 330, 56, '#fff8e0', 'center', 'bold');
  text(ctx, 'Press P to keep running', 640, 390, 22, '#ffd977', 'center', 'bold');
}
