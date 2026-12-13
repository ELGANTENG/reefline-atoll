// Reefline Atoll interface panels: the always-on HUD (coins, catch count,
// day clock, quest, weather), the tension meter and cast power bar, plus
// title, help, catch card, journal ledger, dockside shop and day summary.

import { KEYS_HELP, SURFACE_Y, UPGRADES, VIEW, clamp } from './config.js';
import { MODE, dayProgress } from './world.js';
import { SPECIES, drawFish, rarityLabel } from './species.js';
import { roundedPanel, shadowText, text } from './render.js';

const INK = '#07304a';
const PAPER = 'rgba(255,251,238,0.96)';
const TEAL = '#0e7c86';

function zone(world, x, y, w, h, action) { world.clickZones.push({ x, y, w, h, action }); }
function stars(ctx, n, x, y, size = 20, align = 'left') {
  text(ctx, '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n), x, y, size, '#f5a623', align, 900);
}

export function drawHud(ctx, world, pal) {
  world.clickZones = [];
  // Top-left: title chip + day clock.
  roundedPanel(ctx, 16, 14, 292, 74, 16, 'rgba(4,52,78,0.72)', 'rgba(255,255,255,0.35)');
  shadowText(ctx, 'REEFLINE ATOLL', 32, 40, 27, '#ffffff');
  text(ctx, `Day ${world.day} · ${pal.name} · ${world.weather.label}`, 32, 68, 17, '#bfeaff');
  // Sun-path clock.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(150, 86, 118, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  const a = Math.PI * (1.08 + dayProgress(world) * 0.84);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(150 + Math.cos(a) * 118, 86 + Math.sin(a) * 118, 8, 0, Math.PI * 2); ctx.fill();

  // Top-right: coins, catches, day earnings — the counted catch, always on.
  roundedPanel(ctx, 884, 14, 380, 74, 16, 'rgba(4,52,78,0.72)', 'rgba(255,255,255,0.35)');
  text(ctx, `🪙 ${world.coins}`, 906, 40, 30, '#ffd23e', 'left', 900);
  text(ctx, `🐟 ${world.catches} caught`, 1046, 40, 24, '#ffffff', 'left', 900);
  text(ctx, `Today's catch worth ${world.dayEarned} coins`, 906, 68, 18, '#bfeaff');

  // Quest ribbon under the counters (hidden while a panel covers that corner).
  const panelOpen = [MODE.JOURNAL, MODE.SHOP, MODE.HELP, MODE.DAYEND].includes(world.mode);
  if (world.quest && !panelOpen) {
    const q = world.quest;
    roundedPanel(ctx, 884, 96, 380, 44, 13, q.done ? 'rgba(24,140,80,0.88)' : 'rgba(255,251,238,0.92)', 'rgba(255,255,255,0.4)');
    text(ctx, q.done ? `✓ Quest done! +${q.bonus} coins` : `Quest: ${q.need} ${q.species.name}  ${q.got}/${q.need} → +${q.bonus}🪙`,
      906, 119, 19, q.done ? '#ffffff' : INK, 'left', 800);
  }

  // Buttons: journal, shop, help.
  const buttons = [['📖 Journal [Tab]', 'journal'], ['🛒 Shop [B]', 'shop'], ['? Help [H]', 'help']];
  buttons.forEach(([label, action], i) => {
    const x = 16 + i * 168, y = 662;
    roundedPanel(ctx, x, y, 156, 44, 13, 'rgba(4,52,78,0.78)', 'rgba(255,255,255,0.4)');
    text(ctx, label, x + 78, y + 23, 18, '#ffffff', 'center', 800);
    zone(world, x, y, 156, 44, action);
  });

  // Context prompt, bottom centre.
  const prompts = {
    [MODE.AIM]: 'Aim with the mouse — HOLD to charge your cast',
    [MODE.CHARGE]: 'Release to cast!',
    [MODE.WAITING]: 'Waiting… click the instant the bobber dips',
    [MODE.FIGHT]: world.reelHeld ? 'Reeling! Ease off before the red!' : 'Hold mouse / Space to reel',
  };
  if (prompts[world.mode]) {
    roundedPanel(ctx, 536, 656, 728, 50, 15, 'rgba(4,52,78,0.78)', 'rgba(255,255,255,0.35)');
    text(ctx, prompts[world.mode], 900, 682, 22, '#ffffff', 'center', 800);
  }
  if (world.messageTimer > 0 && world.message) {
    ctx.save();
    ctx.globalAlpha = clamp(world.messageTimer, 0, 1);
    roundedPanel(ctx, 292, 108, 572, 48, 15, 'rgba(255,251,238,0.95)', TEAL);
    text(ctx, world.message, 578, 133, 21, INK, 'center', 800);
    ctx.restore();
  }

  if (world.mode === MODE.CHARGE) drawPowerBar(ctx, world);
  if (world.mode === MODE.FIGHT && world.hooked) drawTensionMeter(ctx, world);
}

function drawPowerBar(ctx, world) {
  roundedPanel(ctx, 440, 596, 400, 44, 14, 'rgba(4,52,78,0.85)', '#ffffff');
  text(ctx, 'CAST POWER', 640, 582, 18, '#ffffff', 'center', 900);
  const grad = ctx.createLinearGradient(456, 0, 824, 0);
  grad.addColorStop(0, '#37c978'); grad.addColorStop(0.65, '#ffd23e'); grad.addColorStop(1, '#e63b2e');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.roundRect(456, 608, 368, 20, 10); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(456, 608, 368 * world.power / 100, 20, 10); ctx.fill();
}

function drawTensionMeter(ctx, world) {
  const h = world.hooked;
  roundedPanel(ctx, 390, 540, 500, 104, 18, 'rgba(4,52,78,0.88)', 'rgba(255,255,255,0.45)');
  text(ctx, `${h.species.name} on the line!`, 416, 566, 24, '#ffffff', 'left', 900);
  stars(ctx, h.species.stars, 862, 566, 22, 'right');
  // Tension bar: green / yellow / red zones with a needle.
  const x = 416, y = 590, w = 448;
  const zones = [[0, 0.55, '#37c978'], [0.55, 0.8, '#ffd23e'], [0.8, 1, '#e63b2e']];
  for (const [a, b, c] of zones) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.roundRect(x + w * a, y, w * (b - a) - 3, 22, 8); ctx.fill();
  }
  const nx = x + w * clamp(world.tension, 0, 100) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(nx, y - 8); ctx.lineTo(nx - 9, y - 22); ctx.lineTo(nx + 9, y - 22); ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2.5, y - 4, 5, 30);
  text(ctx, 'TENSION', x, y + 40, 15, '#bfeaff', 'left', 900);
  // Fish stamina + distance readouts.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.roundRect(560, y + 32, 170, 13, 7); ctx.fill();
  ctx.fillStyle = '#4dd0e1';
  ctx.beginPath(); ctx.roundRect(560, y + 32, 170 * clamp(h.stamina, 0, 1), 13, 7); ctx.fill();
  text(ctx, 'FISH STAMINA', 560, y + 40 - 22, 1, 'rgba(0,0,0,0)');
  text(ctx, `${Math.max(0, Math.round(h.distance / 9))} m out`, 862, y + 40, 17, '#ffffff', 'right', 800);
}

export function drawPanels(ctx, world) {
  if (world.mode === MODE.TITLE) drawTitle(ctx, world);
  else if (world.mode === MODE.HELP) drawHelp(ctx, world);
  else if (world.mode === MODE.CATCH && world.lastCatch) drawCatchCard(ctx, world);
  else if (world.mode === MODE.JOURNAL) drawJournal(ctx, world);
  else if (world.mode === MODE.SHOP) drawShop(ctx, world);
  else if (world.mode === MODE.DAYEND) drawDayEnd(ctx, world);
  if (world.paused) {
    ctx.fillStyle = 'rgba(3,34,54,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    shadowText(ctx, 'PAUSED — press P to fish on', 640, 340, 44, '#ffffff', 'center', 900);
  }
}

function dim(ctx) { ctx.fillStyle = 'rgba(3,40,64,0.42)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }

function drawTitle(ctx, world) {
  roundedPanel(ctx, 330, 92, 620, 330, 28, PAPER, TEAL);
  text(ctx, 'REEFLINE ATOLL', 640, 152, 58, TEAL, 'center', 900);
  text(ctx, 'One bright day. One little boat. Fourteen reef fish.', 640, 196, 23, INK, 'center', 700);
  drawFish(ctx, SPECIES[3], 520, 252, 120, 1, world.time);
  drawFish(ctx, SPECIES[7], 700, 258, 150, 1, world.time + 2);
  drawFish(ctx, SPECIES[12], 820, 246, 96, -1, world.time + 4);
  text(ctx, 'Cast beside a shadow · hook the dip · mind the tension', 640, 322, 21, INK, 'center', 800);
  text(ctx, 'Fill the journal, finish quests, upgrade at the dock shop.', 640, 352, 20, '#3c5a6e', 'center', 700);
  roundedPanel(ctx, 490, 438, 300, 64, 18, '#ff6b4a', '#ffffff');
  text(ctx, '▶  START FISHING', 640, 471, 28, '#ffffff', 'center', 900);
  zone(world, 490, 438, 300, 64, 'start');
  text(ctx, 'Mouse + keyboard · H for help · M mute', 640, 540, 18, '#ffffff', 'center', 800);
}

function drawHelp(ctx, world) {
  dim(ctx);
  roundedPanel(ctx, 340, 96, 600, 500, 24, PAPER, TEAL);
  text(ctx, 'How to fish the atoll', 640, 140, 36, TEAL, 'center', 900);
  KEYS_HELP.forEach(([key, what], i) => {
    const y = 192 + i * 42;
    roundedPanel(ctx, 396, y - 17, 190, 34, 9, '#e3f2f4', null);
    text(ctx, key, 491, y + 1, 18, INK, 'center', 900);
    text(ctx, what, 606, y + 1, 19, INK, 'left', 700);
  });
  text(ctx, 'Press H or click to close', 640, 576, 18, '#3c5a6e', 'center', 800);
  zone(world, 340, 96, 600, 500, 'close');
}

function drawCatchCard(ctx, world) {
  const c = world.lastCatch, sp = c.species;
  dim(ctx);
  roundedPanel(ctx, 390, 118, 500, 452, 28, PAPER, '#f5a623');
  if (c.isNew) {
    roundedPanel(ctx, 520, 96, 240, 46, 14, '#e63b2e', '#ffffff');
    text(ctx, '★ NEW SPECIES! ★', 640, 120, 23, '#ffffff', 'center', 900);
  }
  text(ctx, 'CAUGHT!', 640, 176, 30, TEAL, 'center', 900);
  // Lagoon disc behind the fish portrait.
  const grad = ctx.createRadialGradient(640, 292, 20, 640, 292, 150);
  grad.addColorStop(0, '#8fe8e2'); grad.addColorStop(1, '#0e7c86');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.ellipse(640, 292, 196, 104, 0, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, sp, 640, 292, 250, 1, world.time);
  text(ctx, sp.name, 640, 434, 42, INK, 'center', 900);
  stars(ctx, sp.stars, 640, 468, 26, 'center');
  text(ctx, `${rarityLabel(sp.stars)} · ${c.kg.toFixed(2)} kg${c.record ? ' · NEW RECORD!' : ''}`, 640, 500, 22, '#3c5a6e', 'center', 800);
  roundedPanel(ctx, 500, 522, 280, 48, 14, '#fff3cf', '#f5a623');
  text(ctx, `🪙 +${c.value} coins`, 640, 547, 27, '#9a6a00', 'center', 900);
  text(ctx, `Catch #${world.catches} today · day worth ${world.dayEarned} coins — click to cast again`, 640, 606, 19, '#ffffff', 'center', 800);
  zone(world, 0, 0, VIEW.width, VIEW.height, 'close');
}

function drawJournal(ctx, world) {
  dim(ctx);
  roundedPanel(ctx, 150, 64, 980, 592, 26, PAPER, TEAL);
  const found = Object.keys(world.journal).length;
  text(ctx, '📖 Catch Journal', 196, 112, 38, TEAL, 'left', 900);
  text(ctx, `${found} / ${SPECIES.length} species discovered`, 1084, 112, 24, INK, 'right', 900);
  // Species grid: 7 x 2.
  SPECIES.forEach((sp, i) => {
    const gx = 196 + (i % 7) * 128, gy = 150 + Math.floor(i / 7) * 150;
    const entry = world.journal[sp.id];
    roundedPanel(ctx, gx, gy, 116, 136, 14, entry ? '#e8f7f5' : '#e9edf0', entry ? TEAL : '#c4ced4');
    if (entry) {
      drawFish(ctx, sp, gx + 58, gy + 44, 86, 1, world.time + i);
      text(ctx, sp.name, gx + 58, gy + 88, 15, INK, 'center', 900);
      text(ctx, `×${entry.count} · best ${entry.bestKg.toFixed(1)}kg`, gx + 58, gy + 112, 14, '#3c5a6e', 'center', 700);
    } else {
      drawFish(ctx, sp, gx + 58, gy + 44, 86, 1, world.time + i, { silhouette: true });
      text(ctx, '? ? ?', gx + 58, gy + 90, 20, '#8a99a4', 'center', 900);
      stars(ctx, sp.stars, gx + 58, gy + 114, 14, 'center');
    }
  });
  // Day ledger: what the day was worth, line by line.
  const ly = 470;
  text(ctx, `Day ${world.day} ledger — ${world.catches} catches · ${world.dayEarned} coins earned` +
    (world.bestCatch ? ` · best: ${world.bestCatch.name} (${world.bestCatch.value}🪙)` : ''), 196, ly, 22, INK, 'left', 900);
  if (world.ledger.length === 0) text(ctx, 'Nothing landed yet today — the reef is waiting.', 196, ly + 40, 19, '#3c5a6e');
  world.ledger.slice(0, 8).forEach((row, i) => {
    const x = 196 + (i % 4) * 228, y = ly + 42 + Math.floor(i / 4) * 40;
    text(ctx, `${row.name} ${row.kg.toFixed(1)}kg`, x, y, 18, INK, 'left', 700);
    text(ctx, `${row.value}🪙`, x + 208, y, 18, '#9a6a00', 'right', 900);
  });
  text(ctx, 'Tab / click to close', 640, 630, 17, '#3c5a6e', 'center', 800);
  zone(world, 150, 64, 980, 592, 'close');
}

function drawShop(ctx, world) {
  dim(ctx);
  roundedPanel(ctx, 240, 78, 800, 564, 26, PAPER, '#f5a623');
  text(ctx, '🛒 Dockside Shop', 292, 128, 40, TEAL, 'left', 900);
  text(ctx, `🪙 ${world.coins}`, 988, 128, 34, '#9a6a00', 'right', 900);
  text(ctx, 'Spend the day\'s catch on gear that really changes the fishing.', 292, 166, 20, '#3c5a6e');
  UPGRADES.forEach((def, i) => {
    const y = 196 + i * 128, level = world.upgrades[def.id];
    const maxed = level >= 3, cost = maxed ? null : def.costs[level];
    const afford = !maxed && world.coins >= cost;
    roundedPanel(ctx, 292, y, 696, 112, 18, '#e8f7f5', TEAL);
    text(ctx, def.icon, 348, y + 56, 46, INK, 'center');
    text(ctx, `${def.name}`, 404, y + 34, 28, INK, 'left', 900);
    text(ctx, def.blurb, 404, y + 68, 19, '#3c5a6e');
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#f5a623' : '#c4ced4';
      ctx.beginPath(); ctx.arc(412 + p * 30, y + 94, 10, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, `Lv ${level}/3`, 512, y + 95, 17, INK, 'left', 800);
    roundedPanel(ctx, 800, y + 26, 160, 60, 15, maxed ? '#8a99a4' : afford ? '#ff6b4a' : '#d8c9a8', '#ffffff');
    text(ctx, maxed ? 'MAX' : `BUY ${cost}🪙`, 880, y + 57, 25, '#ffffff', 'center', 900);
    if (!maxed) zone(world, 800, y + 26, 160, 60, `buy:${def.id}`);
  });
  text(ctx, `Today: ${world.catches} catches worth ${world.dayEarned} coins · B / click outside to close`, 640, 612, 19, INK, 'center', 800);
}

function drawDayEnd(ctx, world) {
  dim(ctx);
  roundedPanel(ctx, 330, 110, 620, 470, 28, PAPER, TEAL);
  text(ctx, '🌅 Sunset over the atoll', 640, 168, 40, TEAL, 'center', 900);
  text(ctx, `Day ${world.day} is done. Here's what it was worth:`, 640, 212, 22, INK, 'center', 700);
  const rows = [
    ['Fish caught', `${world.catches}`],
    ['Coins earned today', `${world.dayEarned} 🪙`],
    ['Best catch', world.bestCatch ? `${world.bestCatch.name} · ${world.bestCatch.kg.toFixed(1)} kg · ${world.bestCatch.value}🪙` : '—'],
    ['Species in journal', `${Object.keys(world.journal).length} / ${SPECIES.length}`],
    ['Quest', world.quest?.done ? `Done! +${world.quest.bonus}🪙` : `${world.quest?.got ?? 0}/${world.quest?.need ?? 3} ${world.quest?.species.name ?? ''}`],
    ['Coins in pocket', `${world.coins} 🪙`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 262 + i * 44;
    text(ctx, label, 420, y, 22, '#3c5a6e', 'left', 700);
    text(ctx, value, 860, y, 23, INK, 'right', 900);
  });
  roundedPanel(ctx, 480, 536, 320, 62, 17, '#ff6b4a', '#ffffff');
  text(ctx, `▶  FISH DAY ${world.day + 1}`, 640, 568, 27, '#ffffff', 'center', 900);
  zone(world, 480, 536, 320, 62, 'nextday');
}
export { SURFACE_Y };
