// Reefline Atoll rendering: a bright midday lagoon painted entirely in
// canvas code — gradient sky and sun, volcanic island with palms, layered
// parallax water with caustic sparkle, coral reef, the outrigger boat and
// fisher, fish shadows under the surface, line, bobber and splash particles.

import { BOAT_X, ROD_TIP, SURFACE_Y, VIEW, clamp, paletteAt } from './config.js';
import { MODE, dayProgress } from './world.js';
import { drawFish } from './species.js';
import { drawHud, drawPanels } from './panels.js';

export function roundedPanel(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
export function text(ctx, str, x, y, size, colour = '#ffffff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}
export function shadowText(ctx, str, x, y, size, colour, align = 'left', weight = 800) {
  ctx.save();
  ctx.shadowColor = 'rgba(4,40,60,0.55)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  text(ctx, str, x, y, size, colour, align, weight);
  ctx.restore();
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, pal.skyTop); grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.width, SURFACE_Y + 2);

  // Sun with a soft halo, travelling across the day.
  const halo = ctx.createRadialGradient(pal.sunX, pal.sunY, 10, pal.sunX, pal.sunY, 190);
  halo.addColorStop(0, pal.glow); halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo; ctx.fillRect(pal.sunX - 200, pal.sunY - 200, 400, 400);
  ctx.fillStyle = '#fff7cf';
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath(); ctx.arc(pal.sunX, pal.sunY, 36, 0, Math.PI * 2); ctx.fill();

  // Puffy trade-wind clouds drifting slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const clouds = [[150, 84, 1], [470, 58, 0.75], [820, 96, 1.15], [1120, 64, 0.85], [660, 140, 0.6]];
  for (const [cx, cy, s] of clouds) {
    const x = ((cx + world.time * 7 * s) % 1420) - 70;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
      ctx.beginPath(); ctx.arc(x + ox * s, cy + oy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillRect(x - 58 * s, cy + 2 * s, 116 * s, 18 * s);
  }
  // Distant birds.
  ctx.strokeStyle = 'rgba(20,60,90,0.7)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = 240 + i * 190 + Math.sin(world.time * 0.4 + i) * 18;
    const by = 120 + (i % 3) * 34 + Math.cos(world.time * 0.7 + i * 2) * 6;
    const flap = Math.sin(world.time * 6 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

function drawPalm(ctx, x, y, h, lean, t) {
  ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + lean * 0.4, y - h * 0.6, x + lean, y - h); ctx.stroke();
  const tx = x + lean, ty = y - h;
  ctx.strokeStyle = '#1e9e57'; ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.95 + i * 0.42 + Math.sin(t * 1.3 + i) * 0.04;
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * 42, ty + Math.sin(a) * 30 - 14,
      tx + Math.cos(a) * 72, ty + Math.sin(a) * 44 + 20);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a2b';
  for (const [ox, oy] of [[-7, 6], [7, 8], [0, 13]]) {
    ctx.beginPath(); ctx.arc(tx + ox, ty + oy, 6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawIsland(ctx, world) {
  // Far volcanic cone, hazy blue-green.
  ctx.fillStyle = 'rgba(96,160,168,0.42)';
  ctx.beginPath();
  ctx.moveTo(830, SURFACE_Y); ctx.quadraticCurveTo(985, 222, 1062, 244);
  ctx.quadraticCurveTo(1170, 268, 1280, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(1046, 238, 34, 10, -0.12, 0, Math.PI * 2); ctx.fill();
  // Near motu: sand spit, green crest, palms, a little dock hut.
  ctx.fillStyle = '#f7e3ac';
  ctx.beginPath(); ctx.ellipse(1120, SURFACE_Y + 4, 215, 26, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2fae62';
  ctx.beginPath(); ctx.ellipse(1120, SURFACE_Y - 8, 168, 34, 0, Math.PI, Math.PI * 2); ctx.fill();
  drawPalm(ctx, 1006, SURFACE_Y - 18, 96, -34, world.time);
  drawPalm(ctx, 1096, SURFACE_Y - 26, 122, 26, world.time + 2);
  drawPalm(ctx, 1216, SURFACE_Y - 16, 88, 40, world.time + 4);
  // Hut with thatch roof — the dockside shop lives here.
  ctx.fillStyle = '#a9743f'; ctx.fillRect(1136, SURFACE_Y - 62, 64, 44);
  ctx.fillStyle = '#6e4a26';
  ctx.beginPath(); ctx.moveTo(1126, SURFACE_Y - 60); ctx.lineTo(1168, SURFACE_Y - 96);
  ctx.lineTo(1210, SURFACE_Y - 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d2a16'; ctx.fillRect(1158, SURFACE_Y - 44, 20, 26);
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(1142, SURFACE_Y - 52, 12, 12);
  // Left headland with two palms frames the scene.
  ctx.fillStyle = '#f7e3ac';
  ctx.beginPath(); ctx.ellipse(24, SURFACE_Y + 6, 150, 24, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2fae62';
  ctx.beginPath(); ctx.ellipse(10, SURFACE_Y - 6, 118, 30, 0, Math.PI, Math.PI * 2); ctx.fill();
  drawPalm(ctx, 52, SURFACE_Y - 14, 104, 38, world.time + 1);
  drawPalm(ctx, 128, SURFACE_Y - 10, 76, -22, world.time + 3);
}

function drawSea(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.height);
  grad.addColorStop(0, pal.seaTop); grad.addColorStop(0.45, pal.seaDeep); grad.addColorStop(1, '#063a5e');
  ctx.fillStyle = grad; ctx.fillRect(0, SURFACE_Y, VIEW.width, VIEW.height - SURFACE_Y);

  // Sun glitter path on the surface.
  ctx.save();
  ctx.globalAlpha = 0.34; ctx.fillStyle = '#fff6c9';
  for (let i = 0; i < 46; i++) {
    const gx = pal.sunX + Math.sin(i * 37.7 + world.time * 2.2) * (24 + i * 4.6) + (i % 5) * 17;
    const gy = SURFACE_Y + 6 + (i % 9) * 7;
    ctx.fillRect(gx, gy, 9 + (i % 4) * 7, 2.2);
  }
  ctx.restore();

  // Caustic sparkle drifting through the shallows.
  ctx.save(); ctx.strokeStyle = 'rgba(190,255,250,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const cx = (i * 173 + world.time * 16) % 1320 - 20;
    const cy = SURFACE_Y + 44 + (i * 61) % 210;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 26 + (i % 4) * 9, 6, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.restore();

  // Sandy lagoon floor.
  ctx.fillStyle = '#eed9a0';
  ctx.beginPath();
  ctx.moveTo(0, 700);
  for (let x = 0; x <= VIEW.width; x += 80) ctx.lineTo(x, 694 + Math.sin(x * 0.012 + 2) * 12);
  ctx.lineTo(VIEW.width, VIEW.height); ctx.lineTo(0, VIEW.height); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,90,110,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 700);
  for (let x = 0; x <= VIEW.width; x += 80) ctx.lineTo(x, 694 + Math.sin(x * 0.012 + 2) * 12);
  ctx.lineTo(VIEW.width, VIEW.height); ctx.lineTo(0, VIEW.height); ctx.closePath(); ctx.fill();
}

function drawReef(ctx, world) {
  const corals = [
    [120, 692, '#ff6b9d', 1], [250, 706, '#ff9f43', 0.8], [470, 698, '#c56cf0', 1.1],
    [660, 708, '#ff6b6b', 0.9], [850, 696, '#ffa502', 1.15], [1030, 706, '#ff6b9d', 0.85],
    [1190, 694, '#7bed9f', 1], [560, 712, '#ff9f43', 0.7], [950, 714, '#c56cf0', 0.75],
  ];
  for (const [x, y, colour, s] of corals) {
    ctx.strokeStyle = colour; ctx.lineCap = 'round';
    for (let b = -2; b <= 2; b++) {
      ctx.lineWidth = 7 * s;
      const sway = Math.sin(world.time * 1.4 + x + b) * 3;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + b * 13 * s, y - 26 * s, x + b * 22 * s + sway, y - (44 - Math.abs(b) * 7) * s);
      ctx.stroke();
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.arc(x + b * 22 * s + sway, y - (44 - Math.abs(b) * 7) * s, 5.5 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Sea fans, anemones, starfish and shells on the sand.
  ctx.fillStyle = 'rgba(255,121,198,0.75)';
  for (const [x, y] of [[370, 700], [760, 704], [1120, 710]]) {
    ctx.beginPath(); ctx.ellipse(x, y - 16, 30, 22, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  for (const [x, y, c] of [[190, 706, '#ff8c42'], [600, 714, '#ff5e7a'], [990, 700, '#ffb142']]) {
    ctx.fillStyle = c;
    ctx.save(); ctx.translate(x, y); ctx.rotate(x);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 15, a = (i / 10) * Math.PI * 2;
      ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // Kelp ribbons swaying.
  ctx.strokeStyle = 'rgba(28,160,110,0.85)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (const x of [70, 420, 720, 1240]) {
    ctx.beginPath(); ctx.moveTo(x, 716);
    ctx.quadraticCurveTo(x + Math.sin(world.time * 1.6 + x) * 16, 660, x + Math.sin(world.time * 1.6 + x + 1) * 22, 606);
    ctx.stroke();
  }
}

function drawShadows(ctx, world) {
  for (const s of world.shadows) {
    if (world.hooked && world.hooked.shadow === s && world.mode === MODE.FIGHT) continue;
    drawFish(ctx, s.species, s.x, s.y, s.len, s.dir, world.time + s.phase, { silhouette: true });
    // A hint of colour so species read through the water.
    drawFish(ctx, s.species, s.x, s.y, s.len, s.dir, world.time + s.phase, { alpha: 0.62 });
  }
}

function drawBoatAndFisher(ctx, world) {
  const bob = Math.sin(world.time * 1.5) * 4;
  const tilt = Math.sin(world.time * 1.5 + 0.6) * 0.02;
  ctx.save();
  ctx.translate(BOAT_X, SURFACE_Y + bob);
  ctx.rotate(tilt);
  // Outrigger float and spars.
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-40, 6); ctx.lineTo(-150, 34); ctx.moveTo(70, 6); ctx.lineTo(-96, 36); ctx.stroke();
  ctx.fillStyle = '#c98d4b';
  ctx.beginPath(); ctx.ellipse(-132, 40, 74, 11, 0, 0, Math.PI * 2); ctx.fill();
  // Hull: warm wood with a painted teal stripe and white gunwale.
  ctx.fillStyle = '#a35b2a';
  ctx.beginPath();
  ctx.moveTo(-168, -16); ctx.quadraticCurveTo(-150, 44, -70, 56);
  ctx.lineTo(128, 56); ctx.quadraticCurveTo(178, 40, 196, -22);
  ctx.quadraticCurveTo(110, -2, 0, -2); ctx.quadraticCurveTo(-110, -2, -168, -16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0e7c86';
  ctx.beginPath();
  ctx.moveTo(-158, 16); ctx.quadraticCurveTo(0, 34, 182, 10);
  ctx.lineTo(172, 30); ctx.quadraticCurveTo(0, 52, -140, 38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4ead2'; ctx.fillRect(-166, -20, 360, 9);
  text(ctx, 'REEFLINE', 6, 26, 21, '#ffffff', 'center', 900);
  // Crates, a bucket and coiled rope.
  ctx.fillStyle = '#c98d4b'; ctx.fillRect(-148, -52, 52, 34);
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.strokeRect(-148, -52, 52, 34);
  ctx.beginPath(); ctx.moveTo(-148, -35); ctx.lineTo(-96, -35); ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.moveTo(96, -18); ctx.lineTo(132, -18); ctx.lineTo(126, 12); ctx.lineTo(102, 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e8d8ae'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(-52, -12, 24, 8, 0, 0, Math.PI * 2); ctx.stroke();

  // Fisher: sun hat, coral shirt, shorts — silhouette-bright against sky.
  const fx = 34, fy = -18;
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy - 44); ctx.lineTo(fx - 8, fy); ctx.moveTo(fx + 4, fy - 44); ctx.lineTo(fx + 20, fy); ctx.stroke();
  ctx.fillStyle = '#14666e'; ctx.fillRect(fx - 14, fy - 66, 36, 26);           // shorts
  ctx.fillStyle = '#ff6b4a';                                                   // shirt
  ctx.beginPath(); ctx.roundRect(fx - 16, fy - 118, 40, 56, 12); ctx.fill();
  ctx.strokeStyle = '#a06a42'; ctx.lineWidth = 11;
  const armReach = world.mode === MODE.FIGHT ? 52 : 44;
  ctx.beginPath(); ctx.moveTo(fx + 16, fy - 104); ctx.lineTo(fx + armReach, fy - 78); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 14, fy - 96); ctx.lineTo(fx + armReach - 8, fy - 62); ctx.stroke();
  ctx.fillStyle = '#b57a4e';
  ctx.beginPath(); ctx.arc(fx + 4, fy - 132, 17, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#f2d492';                                                   // straw hat
  ctx.beginPath(); ctx.ellipse(fx + 4, fy - 142, 34, 9, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(fx + 4, fy - 150, 19, 12, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0e7c86'; ctx.fillRect(fx - 15, fy - 146, 38, 6);
  ctx.restore();

  // Rod, bending with tension; grip in the fisher's hands.
  const grip = { x: BOAT_X + 84, y: SURFACE_Y - 96 + bob };
  const bend = world.mode === MODE.FIGHT ? world.tension / 100 : world.mode === MODE.CHARGE ? world.power / 220 : 0.06;
  const tip = { x: ROD_TIP.x - bend * 46, y: ROD_TIP.y + bend * 66 + bob };
  ctx.strokeStyle = '#5e4023'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(grip.x - 26, grip.y + 20);
  ctx.quadraticCurveTo(grip.x + 90, grip.y - 66, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(grip.x + 16, grip.y + 8, 11, 0, Math.PI * 2); ctx.stroke();
  return tip;
}

function drawLineAndBobber(ctx, world, tip) {
  const bobAmp = world.weather.bobAmp;
  let end = null;
  if (world.mode === MODE.FLYING && world.flight) {
    const f = world.flight, t = clamp(f.t, 0, 1);
    end = { x: f.fromX + (f.toX - f.fromX) * t, y: f.fromY + (f.toY - f.fromY) * t - Math.sin(t * Math.PI) * 150 };
  } else if (world.bobber && world.mode !== MODE.FIGHT) {
    end = { x: world.bobber.x, y: SURFACE_Y + 2 + Math.sin(world.time * 2.6) * bobAmp + (world.bobber.dip || 0) };
  } else if (world.mode === MODE.FIGHT && world.hooked) {
    end = { x: world.hooked.x, y: world.hooked.y - 8 };
  }
  if (world.mode === MODE.AIM || world.mode === MODE.CHARGE) {
    // Aim marker and dotted cast arc preview.
    const reach = world.mode === MODE.CHARGE ? 560 + 650 * (0.25 + 0.75 * world.power / 100) : world.aimX;
    const targetX = clamp(world.aimX, 560, Math.max(600, reach));
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.setLineDash([3, 9]);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = tip.x + (targetX - tip.x) * t;
      const y = tip.y + (SURFACE_Y - tip.y) * t - Math.sin(t * Math.PI) * 150;
      ctx[i ? 'lineTo' : 'moveTo'](x, y);
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(targetX, SURFACE_Y + 5, 30, 8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    end = { x: tip.x + 6, y: tip.y + 26 + Math.sin(world.time * 3) * 3 };
  }
  if (!end) return;
  // The line itself: slack curve when waiting, taut when fighting.
  const taut = world.mode === MODE.FIGHT;
  ctx.strokeStyle = taut ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.8)';
  ctx.lineWidth = taut ? 2.6 : 2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  const sag = taut ? 6 : 46;
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag - 30, end.x, end.y);
  ctx.stroke();

  if (world.mode === MODE.FIGHT && world.hooked) {
    const h = world.hooked;
    const len = 78 + h.species.stars * 22;
    drawFish(ctx, h.species, h.x, h.y, len, -1, world.time * 1.7);
    if (h.y < SURFACE_Y + 34) splashHint(ctx, world, h.x);
  } else if (end && world.mode !== MODE.AIM && world.mode !== MODE.CHARGE) {
    // Red-and-white bobber.
    ctx.save(); ctx.translate(end.x, end.y);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e63b2e'; ctx.beginPath(); ctx.arc(0, -2, 11, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-2, -24, 4, 14);
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(0, -26, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (world.mode === MODE.BITE) {
    const pulse = 1 + Math.sin(world.time * 14) * 0.08;
    ctx.save(); ctx.translate(end.x, end.y - 74); ctx.scale(pulse, pulse);
    roundedPanel(ctx, -86, -26, 172, 52, 14, '#e63b2e', '#ffffff');
    text(ctx, 'HOOK IT!  CLICK', 0, 1, 25, '#ffffff', 'center', 900);
    ctx.restore();
  }
}
function splashHint(ctx, world, x) {
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x, SURFACE_Y + 4, 34 + i * 20 + Math.sin(world.time * 8 + i) * 5, 8 + i * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSurfaceWaves(ctx, world) {
  ctx.save();
  for (const [amp, alpha, speed, yOff] of [[5, 0.85, 1.6, 0], [4, 0.4, 2.3, 14], [3, 0.25, 3.1, 30]]) {
    ctx.strokeStyle = `rgba(235,253,255,${alpha})`; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const y = SURFACE_Y + yOff + Math.sin(x * 0.022 + world.time * speed) * amp * (0.6 + world.weather.wind * 0.35);
      ctx[x ? 'lineTo' : 'moveTo'](x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * r.life})`; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function renderWorld(ctx, world) {
  const pal = paletteAt(dayProgress(world));
  drawSky(ctx, world, pal);
  drawIsland(ctx, world);
  drawSea(ctx, world, pal);
  drawReef(ctx, world);
  drawShadows(ctx, world);
  const tip = drawBoatAndFisher(ctx, world);
  drawLineAndBobber(ctx, world, tip);
  drawSurfaceWaves(ctx, world);
  drawHud(ctx, world, pal);
  drawPanels(ctx, world);
}
