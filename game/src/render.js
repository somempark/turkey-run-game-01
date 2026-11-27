// Rendering for Turkey Run: everything drawn on the canvas, one job.
// No game logic lives here — it only reads the world and paints it:
// sky and parallax scenery per stage, the turkey, the farmer, obstacles,
// pickups, the HUD and the title / end screens.

import { VIEW_W, VIEW_H, GROUND_Y, TURKEY_X, TURKEY_W, TURKEY_H, STAGES, ESCAPE_M, OBSTACLES, MAX_HEARTS } from './config.js';
import { stageAt } from './world.js';

// --- small canvas helpers ---------------------------------------------------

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

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// --- the turkey ---------------------------------------------------------------

function drawTurkey(ctx, x, feetY, opts) {
  const { runPhase = 0, sliding = false, hiding = false, blink = false } = opts;
  ctx.save();
  ctx.translate(x, feetY);
  if (sliding) ctx.scale(1.25, 0.72);
  if (hiding) ctx.globalAlpha = 0.0; // hidden: the haystack covers it

  const legSwing = Math.sin(runPhase * 2) * 7;
  const bob = Math.abs(Math.sin(runPhase * 2)) * -3;

  // Tail feathers: a fan of autumn colours.
  const featherCols = ['#c0392b', '#e67e22', '#f1c40f', '#8e5b2f', '#d35400'];
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI / 2 + (i - 2) * 0.42;
    ctx.save();
    ctx.translate(-16, -26 + bob);
    ctx.rotate(ang);
    ctx.fillStyle = featherCols[i];
    ellipse(ctx, 0, -26, 7, 26);
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e67e22';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-4 + legSwing, 0);
  ctx.moveTo(6, -8);
  ctx.lineTo(6 - legSwing, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#8e5b2f';
  ellipse(ctx, 0, -26 + bob, 24, 22);
  ctx.fillStyle = '#a9713d';
  ellipse(ctx, 2, -30 + bob, 17, 15);
  // Wing.
  ctx.fillStyle = '#6e4520';
  ctx.save();
  ctx.translate(-2, -26 + bob);
  ctx.rotate(Math.sin(runPhase * 2) * 0.35 - 0.2);
  ellipse(ctx, 0, 0, 15, 9);
  ctx.restore();
  // Head and neck.
  ctx.fillStyle = '#8e5b2f';
  ctx.fillRect(14, -52 + bob, 9, 26);
  ctx.fillStyle = '#a9713d';
  ellipse(ctx, 20, -56 + bob, 11, 11);
  // Beak, wattle, eye.
  ctx.fillStyle = '#f39c12';
  ctx.beginPath();
  ctx.moveTo(29, -58 + bob);
  ctx.lineTo(40, -54 + bob);
  ctx.lineTo(29, -51 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ellipse(ctx, 26, -46 + bob, 3.5, 6);
  ctx.fillStyle = '#222';
  if (!blink) ellipse(ctx, 23, -59 + bob, 2.2, 2.8);
  else {
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, -59 + bob);
    ctx.lineTo(26, -59 + bob);
    ctx.stroke();
  }
  // A tiny red headband: this turkey means business.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(11, -66 + bob, 19, 4);
  ctx.restore();
}

// --- the farmer -----------------------------------------------------------------

function drawFarmer(ctx, x, feetY, runPhase, angry) {
  ctx.save();
  ctx.translate(x, feetY);
  const legSwing = Math.sin(runPhase * 2.4) * 8;
  const bob = Math.abs(Math.sin(runPhase * 2.4)) * -3;
  // Legs (overalls).
  ctx.strokeStyle = '#2c4a7c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -34 + bob);
  ctx.lineTo(-3 + legSwing, 0);
  ctx.moveTo(5, -34 + bob);
  ctx.lineTo(5 - legSwing, 0);
  ctx.stroke();
  // Body: checked shirt + overalls.
  ctx.fillStyle = angry ? '#b03a2e' : '#c0392b';
  roundRect(ctx, -14, -66 + bob, 30, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#2c4a7c';
  ctx.fillRect(-14, -44 + bob, 30, 12);
  // Arms pumping.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-12, -58 + bob);
  ctx.lineTo(-22, -40 + bob - legSwing * 0.5);
  ctx.moveTo(14, -58 + bob);
  ctx.lineTo(24, -40 + bob + legSwing * 0.5);
  ctx.stroke();
  // Head, moustache, straw hat.
  ctx.fillStyle = '#f1c27d';
  ellipse(ctx, 2, -76 + bob, 11, 12);
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(-6, -70 + bob, 16, 4); // moustache
  ctx.fillStyle = '#d9a441';
  ellipse(ctx, 2, -84 + bob, 17, 5); // hat brim
  ctx.fillRect(-9, -96 + bob, 22, 12); // hat top
  // Eyes: angry slits when close.
  ctx.fillStyle = '#222';
  if (angry) {
    ctx.fillRect(-4, -80 + bob, 5, 2);
    ctx.fillRect(5, -80 + bob, 5, 2);
  } else {
    ellipse(ctx, -2, -79 + bob, 1.8, 2.4);
    ellipse(ctx, 7, -79 + bob, 1.8, 2.4);
  }
  ctx.restore();
}

// --- scenery ----------------------------------------------------------------------

function drawSky(ctx, stage, scroll, time) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.sky[0]);
  g.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
  // Sun.
  ctx.fillStyle = '#fff3b0';
  ellipse(ctx, 830, 74, 34, 34);
  ctx.fillStyle = '#ffe27a';
  ellipse(ctx, 830, 74, 26, 26);
  // Drifting clouds (parallax 0.15).
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = (((i * 260 + 80 - scroll * 0.15) % 1100) + 1100) % 1100 - 70;
    const cy = 56 + (i % 3) * 42 + Math.sin(time * 0.4 + i) * 4;
    ellipse(ctx, cx, cy, 44, 15);
    ellipse(ctx, cx + 30, cy + 5, 30, 12);
    ellipse(ctx, cx - 32, cy + 6, 26, 10);
  }
  // Falling leaves: a few amber specks drifting down.
  ctx.fillStyle = 'rgba(214,120,40,0.8)';
  for (let i = 0; i < 10; i++) {
    const lx = ((i * 173 + 40 - scroll * 0.5 - time * 22) % 1000 + 1000) % 1000 - 20;
    const ly = ((i * 97 + time * 34) % 420) + 10;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(time * 2 + i) * 0.8);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}

function drawMidground(ctx, stage, scroll) {
  if (stage.id === 'kitchen') {
    // Kitchen wall: tiles, a window, hanging pots.
    ctx.fillStyle = '#e8d5b5';
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
    ctx.strokeStyle = 'rgba(160,120,80,0.35)';
    ctx.lineWidth = 2;
    for (let y = 24; y < GROUND_Y; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
    for (let x = 0; x < VIEW_W; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GROUND_Y); ctx.stroke();
    }
    // Window with autumn light.
    ctx.fillStyle = '#7c4a2e';
    roundRect(ctx, 620, 60, 190, 130, 8); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(632, 72, 166, 106);
    ctx.fillStyle = '#8e5b2f';
    ctx.fillRect(710, 72, 8, 106);
    ctx.fillRect(632, 120, 166, 8);
    // Hanging pots.
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const px = 120 + i * 90;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, 46); ctx.stroke();
      ctx.fillStyle = '#3e2723';
      ellipse(ctx, px, 66, 26, 18);
    }
    return;
  }
  // Farmyard / barn: rolling hills, a distant barn, trees, fences.
  const hills = stage.id === 'barn' ? '#8a6a3f' : '#8fae5a';
  ctx.fillStyle = hills;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + scroll * 0.3;
    ctx.lineTo(x, GROUND_Y - 66 - Math.sin(wx * 0.006) * 26);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Distant barn (parallax 0.3).
  const bx = (((420 - scroll * 0.3) % 1400) + 1400) % 1400 - 200;
  ctx.fillStyle = stage.id === 'barn' ? '#7c3f22' : '#a03d2a';
  ctx.fillRect(bx, GROUND_Y - 150, 150, 84);
  ctx.beginPath();
  ctx.moveTo(bx - 12, GROUND_Y - 148);
  ctx.lineTo(bx + 75, GROUND_Y - 196);
  ctx.lineTo(bx + 162, GROUND_Y - 148);
  ctx.closePath();
  ctx.fillStyle = '#6e2f1d';
  ctx.fill();
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(bx + 58, GROUND_Y - 118, 34, 52);
  // Trees (parallax 0.5).
  for (let i = 0; i < 3; i++) {
    const tx = (((i * 420 + 140 - scroll * 0.5) % 1200) + 1200) % 1200 - 120;
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(tx - 5, GROUND_Y - 96, 10, 30);
    ctx.fillStyle = i % 2 ? '#c96f2e' : '#d98a2b';
    ellipse(ctx, tx, GROUND_Y - 116, 34, 30);
    ellipse(ctx, tx - 22, GROUND_Y - 96, 22, 18);
    ellipse(ctx, tx + 22, GROUND_Y - 96, 22, 18);
  }
}

function drawGround(ctx, stage, scroll) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  // Grass tufts and pebbles scrolling with the world.
  for (let i = 0; i < 26; i++) {
    const gx = (((i * 211 + 30 - scroll) % 1100) + 1100) % 1100 - 70;
    ctx.strokeStyle = stage.grass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, GROUND_Y + 12);
    ctx.lineTo(gx - 3, GROUND_Y + 4);
    ctx.moveTo(gx + 4, GROUND_Y + 12);
    ctx.lineTo(gx + 7, GROUND_Y + 5);
    ctx.stroke();
  }
  // The forest gate at the end: two posts and a leafy arch.
  const gateX = ESCAPE_M * 14 - scroll;
  if (gateX > -200 && gateX < VIEW_W + 200) {
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(gateX - 70, GROUND_Y - 170, 16, 170);
    ctx.fillRect(gateX + 54, GROUND_Y - 170, 16, 170);
    ctx.fillStyle = '#2e7d32';
    ellipse(ctx, gateX, GROUND_Y - 168, 92, 30);
    ellipse(ctx, gateX - 60, GROUND_Y - 150, 40, 24);
    ellipse(ctx, gateX + 60, GROUND_Y - 150, 40, 24);
    text(ctx, 'FREEDOM', gateX, GROUND_Y - 196, 20, '#2e7d32', 'center');
  }
}

// --- obstacles, pickups, haystacks -------------------------------------------------

function drawObstacle(ctx, ob, screenX) {
  const def = OBSTACLES[ob.type];
  const top = GROUND_Y - def.h;
  ctx.save();
  ctx.translate(screenX, top);
  if (ob.type === 'fence') {
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(0, 6, 5, def.h - 6);
    ctx.fillRect(21, 6, 5, def.h - 6);
    ctx.fillRect(-8, 10, 42, 7);
    ctx.fillRect(-8, 32, 42, 7);
  } else if (ob.type === 'bale') {
    ctx.fillStyle = '#d9a441';
    ellipse(ctx, 29, 30, 29, 22);
    ctx.strokeStyle = '#a87c1f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(29, 30, 20, 14, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(29, 30, 10, 7, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (ob.type === 'puddle') {
    ctx.fillStyle = '#6b4a2f';
    ellipse(ctx, 42, 6, 42, 6);
    ctx.fillStyle = '#8a6a4a';
    ellipse(ctx, 30, 5, 18, 3);
  } else if (ob.type === 'pumpkin') {
    ctx.fillStyle = '#e67e22';
    ellipse(ctx, 23, 24, 23, 18);
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(23, 24, 12, 18, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(20, 2, 6, 8);
  } else if (ob.type === 'line') {
    // Washing line: two poles and a sheet hanging high enough that a
    // sliding turkey (32 px tall) passes under it, but a standing one (58)
    // is caught. The collision box is the sheet's strip only.
    ctx.fillStyle = '#7c4a2e';
    ctx.fillRect(0, 0, 5, 56);
    ctx.fillRect(65, 0, 5, 56);
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, 4); ctx.quadraticCurveTo(35, 14, 68, 4); ctx.stroke();
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(22, 6, 26, 16);
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(22, 6, 26, 5);
  } else if (ob.type === 'crate') {
    ctx.fillStyle = '#b07a3e';
    ctx.fillRect(0, 0, 52, 50);
    ctx.strokeStyle = '#7c4a2e';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, 50, 48);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(52, 50);
    ctx.moveTo(52, 0); ctx.lineTo(0, 50);
    ctx.stroke();
  } else if (ob.type === 'oven') {
    ctx.fillStyle = '#3e2723';
    roundRect(ctx, 0, 0, 74, 78, 6); ctx.fill();
    ctx.fillStyle = '#e74c3c';
    roundRect(ctx, 8, 10, 58, 40, 4); ctx.fill();
    ctx.fillStyle = '#f39c12';
    for (let i = 0; i < 3; i++) ellipse(ctx, 20 + i * 17, 30, 7, 12);
    ctx.fillStyle = '#f5f0e6';
    ctx.fillRect(8, 58, 58, 6);
    // Heat shimmer marks.
    ctx.strokeStyle = '#f39c12';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(14, -12); ctx.moveTo(37, -4); ctx.lineTo(41, -12); ctx.moveTo(56, -4); ctx.lineTo(52, -12); ctx.stroke();
  } else if (ob.type === 'knife') {
    // A carving knife stuck in the ground, blade up.
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(6, 44, 10, 22);
    ctx.fillStyle = '#dfe6e9';
    ctx.beginPath();
    ctx.moveTo(6, 46); ctx.lineTo(16, 46); ctx.lineTo(11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b2bec3';
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(16, 46); ctx.lineTo(11, 46); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (ob.hit) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(screenX - 6, GROUND_Y - def.h - 8);
    ctx.lineTo(screenX + def.w + 6, GROUND_Y + 4);
    ctx.moveTo(screenX + def.w + 6, GROUND_Y - def.h - 8);
    ctx.lineTo(screenX - 6, GROUND_Y + 4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPickup(ctx, p, screenX, time) {
  const y = GROUND_Y - p.y + Math.sin(time * 3 + p.x * 0.05) * 3;
  if (p.kind === 'corn') {
    ctx.fillStyle = '#f1c40f';
    ellipse(ctx, screenX, y, 9, 13);
    ctx.strokeStyle = '#d4a017';
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(screenX + i * 4, y - 10); ctx.lineTo(screenX + i * 4, y + 10); ctx.stroke();
    }
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(screenX - 2, y + 12, 4, 6);
  } else {
    // Golden feather: bigger, glowing, worth a heart.
    ctx.save();
    ctx.shadowColor = '#f1c40f';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#f39c12';
    ctx.beginPath();
    ctx.ellipse(screenX, y, 8, 18, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff3b0';
    ellipse(ctx, screenX, y - 4, 3, 8);
  }
}

function drawHaystack(ctx, screenX, hiding) {
  ctx.fillStyle = hiding ? '#e8b64c' : '#d9a441';
  ctx.beginPath();
  ctx.moveTo(screenX - 46, GROUND_Y);
  ctx.quadraticCurveTo(screenX - 40, GROUND_Y - 66, screenX, GROUND_Y - 72);
  ctx.quadraticCurveTo(screenX + 40, GROUND_Y - 66, screenX + 46, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a87c1f';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(screenX + i * 14, GROUND_Y - 60 + Math.abs(i) * 8);
    ctx.lineTo(screenX + i * 14 - 6, GROUND_Y - 14);
    ctx.stroke();
  }
  if (hiding) {
    text(ctx, 'HIDDEN!', screenX, GROUND_Y - 84, 15, '#2e7d32', 'center');
  }
}

// --- HUD and screens ------------------------------------------------------------------

function drawHud(ctx, world) {
  const stage = stageAt(world.distanceM);
  // Top bar.
  ctx.fillStyle = 'rgba(43,29,18,0.82)';
  roundRect(ctx, 10, 10, VIEW_W - 20, 52, 10);
  ctx.fill();
  text(ctx, `SCORE ${Math.floor(world.score)}`, 26, 32, 20, '#ffe9b0');
  text(ctx, `${Math.floor(world.distanceM)} m`, 26, 54, 15, '#e8c98f');
  text(ctx, stage.name, VIEW_W / 2, 34, 18, '#ffd98a', 'center');
  text(ctx, `ESCAPE AT ${ESCAPE_M} m`, VIEW_W / 2, 54, 12, '#e8c98f', 'center');
  // Hearts.
  for (let i = 0; i < MAX_HEARTS; i++) {
    const hx = VIEW_W - 40 - i * 30;
    ctx.fillStyle = i < world.hearts ? '#e74c3c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(hx, 44);
    ctx.bezierCurveTo(hx - 10, 32, hx - 18, 40, hx, 52);
    ctx.bezierCurveTo(hx + 18, 40, hx + 10, 32, hx, 44);
    ctx.fill();
  }
  text(ctx, `🌽 ${world.corn}`, VIEW_W - 150, 34, 16, '#ffe9b0', 'right');
  // Farmer proximity bar (bottom left).
  const gapFrac = Math.max(0, Math.min(1, world.farmerGap / 320));
  ctx.fillStyle = 'rgba(43,29,18,0.82)';
  roundRect(ctx, 10, VIEW_H - 40, 260, 28, 8);
  ctx.fill();
  text(ctx, 'FARMER', 20, VIEW_H - 20, 13, '#e8c98f');
  ctx.fillStyle = gapFrac > 0.5 ? '#7fae4e' : gapFrac > 0.25 ? '#f39c12' : '#e74c3c';
  roundRect(ctx, 86, VIEW_H - 32, 170 * gapFrac, 12, 6);
  ctx.fill();
  // Floating message.
  if (world.messageT > 0 && world.message) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.messageT);
    text(ctx, world.message, VIEW_W / 2, 120, 26, '#c0392b', 'center');
    ctx.restore();
  }
  // Spotted vignette: red pulse at the edges when the farmer is close.
  if (world.spotted && world.state === 'playing') {
    const pulse = 0.22 + Math.sin(world.time * 8) * 0.1;
    const vg = ctx.createRadialGradient(
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42,
      VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75,
    );
    vg.addColorStop(0, 'rgba(192,57,43,0)');
    vg.addColorStop(1, `rgba(192,57,43,${pulse})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(43,29,18,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Title card.
  ctx.fillStyle = 'rgba(255,240,200,0.96)';
  roundRect(ctx, 130, 66, 700, 210, 18);
  ctx.fill();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 4;
  roundRect(ctx, 130, 66, 700, 210, 18);
  ctx.stroke();
  text(ctx, 'TURKEY RUN', VIEW_W / 2, 138, 58, '#c0392b', 'center');
  text(ctx, '★ GREAT ESCAPE ★', VIEW_W / 2, 178, 26, '#8e5b2f', 'center');
  text(ctx, 'Thanksgiving is coming. The farmer is coming faster.', VIEW_W / 2, 216, 17, '#5d4037', 'center');
  text(ctx, 'Outrun him from the farmyard to the forest gate!', VIEW_W / 2, 244, 17, '#5d4037', 'center');
  // The hero turkey and the farmer, standing on the ground flanking the
  // call to action — never on top of the card or the barn behind it.
  drawTurkey(ctx, 175, 448, { runPhase: world.time, sliding: false });
  drawFarmer(ctx, 795, 448, world.time, false);
  text(ctx, 'PRESS SPACE OR CLICK TO RUN', VIEW_W / 2, 340, 24, '#fff3b0', 'center');
  text(ctx, 'Jump fences · Slide under lines · Hide in hay · Eat corn to slow him down', VIEW_W / 2, 376, 16, '#ffe9b0', 'center');
  text(ctx, 'Space / W / ↑ jump      S / ↓ slide      H hide      M mute', VIEW_W / 2, 404, 15, '#e8c98f', 'center');
  if (best > 0) text(ctx, `Best score: ${best}`, VIEW_W / 2, 440, 16, '#ffe9b0', 'center');
  text(ctx, 'A free game for Thanksgiving — no turkeys were harmed', VIEW_W / 2, 508, 13, '#e8c98f', 'center');
}

function drawEnd(ctx, world, best) {
  const escaped = world.state === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(46,125,50,0.55)' : 'rgba(43,29,18,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,240,200,0.97)';
  roundRect(ctx, 180, 110, 600, 250, 18);
  ctx.fill();
  ctx.strokeStyle = escaped ? '#2e7d32' : '#c0392b';
  ctx.lineWidth = 4;
  roundRect(ctx, 180, 110, 600, 250, 18);
  ctx.stroke();
  if (escaped) {
    text(ctx, 'ESCAPED!', VIEW_W / 2, 178, 54, '#2e7d32', 'center');
    text(ctx, 'You made it to the forest. No dinner tonight!', VIEW_W / 2, 216, 18, '#5d4037', 'center');
  } else {
    text(ctx, 'CAUGHT!', VIEW_W / 2, 178, 54, '#c0392b', 'center');
    text(ctx, 'The farmer got you... better luck next Thanksgiving.', VIEW_W / 2, 216, 18, '#5d4037', 'center');
  }
  text(ctx, `Score ${Math.floor(world.score)}   ·   ${Math.floor(world.distanceM)} m   ·   🌽 ${world.corn}`, VIEW_W / 2, 258, 20, '#8e5b2f', 'center');
  text(ctx, `Best score: ${Math.max(best, Math.floor(world.score))}`, VIEW_W / 2, 292, 16, '#5d4037', 'center');
  text(ctx, 'PRESS R OR CLICK TO RUN AGAIN', VIEW_W / 2, 330, 20, '#c0392b', 'center');
  // No extra figures here: the world behind the card already shows the
  // turkey (escaped, at the gate) or the farmer standing over it (caught).
}

// --- the frame --------------------------------------------------------------------------

export function render(ctx, world, best) {
  const stage = stageAt(world.distanceM);
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 8 * world.shake, (Math.random() - 0.5) * 6 * world.shake);
  }
  drawSky(ctx, stage, world.scroll, world.time);
  drawMidground(ctx, stage, world.scroll);
  drawGround(ctx, stage, world.scroll);

  // Haystacks (behind the turkey when hiding).
  for (const h of world.haystacks) {
    const sx = h.x - world.scroll;
    if (sx < -80 || sx > VIEW_W + 80) continue;
    const hidingHere = world.turkey.hiding > 0 && Math.abs(h.x - (world.scroll + TURKEY_X)) < 70;
    drawHaystack(ctx, sx, hidingHere);
  }
  // Obstacles.
  for (const ob of world.obstacles) {
    const sx = ob.x - world.scroll;
    if (sx < -100 || sx > VIEW_W + 100) continue;
    drawObstacle(ctx, ob, sx);
  }
  // Pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    const sx = p.x - world.scroll;
    if (sx < -40 || sx > VIEW_W + 40) continue;
    drawPickup(ctx, p, sx, world.time);
  }

  // The farmer: screen x follows the gap behind the turkey.
  const farmerScreenX = TURKEY_X - world.farmerGap;
  if (farmerScreenX > -80) {
    drawFarmer(ctx, farmerScreenX, GROUND_Y, world.time * 1.2 + world.scroll * 0.02, world.spotted);
  }
  // The turkey (blink while invulnerable after a stumble).
  const t = world.turkey;
  const blink = t.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (!blink) {
    drawTurkey(ctx, TURKEY_X, GROUND_Y - t.y, {
      runPhase: t.runPhase,
      sliding: t.sliding > 0,
      hiding: t.hiding > 0,
      blink: Math.floor(world.time * 0.8) % 3 === 0,
    });
  }

  if (world.state === 'playing' || world.state === 'caught' || world.state === 'escaped') {
    drawHud(ctx, world);
  }
  if (world.state === 'title') drawTitle(ctx, world, best);
  if (world.state === 'caught' || world.state === 'escaped') drawEnd(ctx, world, best);
  ctx.restore();
}
