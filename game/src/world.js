// Reefline Atoll game logic: the state of one fishing day and every rule
// that moves it — aiming and casting, bobber and bite, the tension fight,
// catches and coins, journal, shop upgrades, quests, weather and sunset.

import { CAST_MAX_X, CAST_MIN_X, DAY_SECONDS, ROD_TIP, SURFACE_Y, UPGRADES, WEATHERS, clamp } from './config.js';
import { SPECIES, spawnWeight, speciesById } from './species.js';
import { makeRng, rngRange, rngWeighted } from './random.js';
import { sfx } from './audio.js';

export const MODE = {
  TITLE: 'title', AIM: 'aim', CHARGE: 'charge', FLYING: 'flying',
  WAITING: 'waiting', BITE: 'bite', FIGHT: 'fight', CATCH: 'catch',
  JOURNAL: 'journal', SHOP: 'shop', HELP: 'help', DAYEND: 'dayend',
};

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed, rng, time: 0, day: 1, dayTime: DAY_SECONDS * 0.22, // start mid-morning
    mode: MODE.TITLE, returnMode: MODE.AIM, paused: false, frozen: false,
    aimX: 900, power: 0, powerDir: 1,
    bobber: null, flight: null, biteTimer: 0, biteWindow: 0, hooked: null,
    tension: 0, redTime: 0, slackTime: 0, surgeTimer: 0, surging: 0, reelHeld: false,
    coins: 40, catches: 0, dayEarned: 0, bestCatch: null, ledger: [],
    journal: {}, upgrades: { rod: 0, line: 0, bait: 0 },
    quest: null, questDoneFlash: 0,
    weather: WEATHERS[0], weatherTimer: 45,
    shadows: [], particles: [], ripples: [], message: '', messageTimer: 0,
    lastCatch: null, shopCursor: 0, clickZones: [],
  };
  stockLagoon(world);
  newQuest(world);
  return world;
}

/** Fill the lagoon with swimming fish shadows, each a real species. */
export function stockLagoon(world) {
  world.shadows = [];
  for (let i = 0; i < 11; i++) spawnShadow(world, rngRange(world.rng, 480, 1240));
}
function spawnShadow(world, x) {
  const species = rngWeighted(world.rng, SPECIES.map((s) => [s, spawnWeight(s, world.upgrades.bait)]));
  world.shadows.push({
    species, x, y: rngRange(world.rng, SURFACE_Y + 70, 640),
    dir: world.rng() < 0.5 ? -1 : 1, speed: rngRange(world.rng, 14, 42),
    len: 44 + species.stars * 13 + world.rng() * 26, phase: world.rng() * 9,
  });
}

export function newQuest(world) {
  const pool = SPECIES.filter((s) => s.stars <= 3);
  const species = pool[Math.floor(world.rng() * pool.length)];
  world.quest = { species, need: 3, got: 0, bonus: 40 + species.value * 2, done: false };
}

export function dayProgress(world) { return clamp(world.dayTime / DAY_SECONDS, 0, 1); }
export function castReach(world) { return CAST_MAX_X + world.upgrades.rod * 0; } // rod widens the sweet spot instead
export function tensionTolerance(world) { return 0.8 + world.upgrades.line * 0.55 + world.upgrades.rod * 0.2; }

function say(world, text, seconds = 2.6) { world.message = text; world.messageTimer = seconds; }

export function splashAt(world, x, y, count = 22, colour = '#eafcff') {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x, y, vx: rngRange(world.rng, -70, 70), vy: rngRange(world.rng, -190, -40),
      life: rngRange(world.rng, 0.35, 0.8), maxLife: 0.8, size: rngRange(world.rng, 2, 5), colour,
    });
  }
  world.ripples.push({ x, y: SURFACE_Y + 4, r: 6, life: 1 });
}

export function startCharge(world) {
  if (world.mode !== MODE.AIM) return;
  world.mode = MODE.CHARGE; world.power = 0; world.powerDir = 1;
}
export function releaseCast(world) {
  if (world.mode !== MODE.CHARGE) return;
  const reach = CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * (0.25 + 0.75 * world.power / 100);
  const targetX = clamp(world.aimX, CAST_MIN_X, Math.max(CAST_MIN_X + 40, reach));
  world.flight = { t: 0, dur: 0.75, fromX: ROD_TIP.x, fromY: ROD_TIP.y, toX: targetX, toY: SURFACE_Y + 2 };
  world.mode = MODE.FLYING;
  sfx.cast();
}

function landBobber(world, x) {
  world.bobber = { x, y: SURFACE_Y + 2, dip: 0 };
  world.mode = MODE.WAITING;
  splashAt(world, x, SURFACE_Y);
  sfx.splash();
  // The nearest shadow decides how soon something bites — cast beside one!
  let nearest = 9999;
  for (const s of world.shadows) nearest = Math.min(nearest, Math.abs(s.x - x));
  world.biteTimer = clamp(nearest / 90, 1.2, 7) * rngRange(world.rng, 0.7, 1.4);
  say(world, nearest < 130 ? 'Right beside a shadow… wait for the dip!' : 'Bobber down. Watch for the dip…');
}

function startBite(world) {
  // Which fish bites: shadows near the bobber are likeliest, bait lifts rarity.
  const near = world.shadows.map((s) => [s, Math.max(4, 320 - Math.abs(s.x - world.bobber.x)) * (1 + world.upgrades.bait * 0.3 * (s.species.stars - 1))]);
  const shadow = rngWeighted(world.rng, near);
  const sp = shadow.species;
  const kg = rngRange(world.rng, sp.kg[0], sp.kg[1]);
  world.hooked = {
    species: sp, kg, value: Math.round(sp.value * (0.6 + 0.8 * (kg - sp.kg[0]) / Math.max(0.01, sp.kg[1] - sp.kg[0]))),
    distance: clamp(world.bobber.x - ROD_TIP.x, 180, 720), stamina: 1,
    x: world.bobber.x, y: SURFACE_Y + 46, shadow,
  };
  world.mode = MODE.BITE;
  world.biteWindow = 1.15;
  world.bobber.dip = 16;
  splashAt(world, world.bobber.x, SURFACE_Y, 12);
  sfx.bite();
}

export function tryHook(world) {
  if (world.mode === MODE.BITE) {
    world.mode = MODE.FIGHT;
    world.tension = 34; world.redTime = 0; world.slackTime = 0;
    world.surgeTimer = rngRange(world.rng, 1.2, 2.4); world.surging = 0;
    sfx.hook();
    say(world, `Hooked! Hold to reel — keep tension out of the red!`, 3);
  } else if (world.mode === MODE.WAITING) {
    say(world, 'Too soon! Wait for the bobber to dip.', 1.6);
    world.biteTimer += 1.2;
  }
}

function loseFish(world, reason) {
  if (reason === 'snap') { sfx.snap(); say(world, 'SNAP! The line broke in the red. Fish gone…', 3); }
  else { sfx.escape(); say(world, 'Too much slack — it shook the hook and escaped…', 3); }
  if (world.hooked) splashAt(world, world.hooked.x, SURFACE_Y, 26);
  world.hooked = null; world.bobber = null; world.mode = MODE.AIM; world.tension = 0;
}

function landCatch(world) {
  const h = world.hooked, sp = h.species;
  const isNew = !world.journal[sp.id];
  const prevBest = world.journal[sp.id]?.bestKg ?? 0;
  world.journal[sp.id] = { count: (world.journal[sp.id]?.count ?? 0) + 1, bestKg: Math.max(prevBest, h.kg) };
  world.coins += h.value; world.dayEarned += h.value; world.catches += 1;
  world.ledger.unshift({ name: sp.name, kg: h.kg, value: h.value, stars: sp.stars });
  if (!world.bestCatch || h.value > world.bestCatch.value) world.bestCatch = { name: sp.name, kg: h.kg, value: h.value };
  world.lastCatch = { species: sp, kg: h.kg, value: h.value, isNew, record: h.kg > prevBest && !isNew };
  if (world.quest && !world.quest.done && world.quest.species.id === sp.id) {
    world.quest.got += 1;
    if (world.quest.got >= world.quest.need) {
      world.quest.done = true; world.questDoneFlash = 4;
      world.coins += world.quest.bonus; world.dayEarned += world.quest.bonus;
      sfx.questDone();
    }
  }
  const idx = world.shadows.indexOf(h.shadow);
  if (idx >= 0) world.shadows.splice(idx, 1);
  spawnShadow(world, rngRange(world.rng, 700, 1240));
  splashAt(world, ROD_TIP.x + 60, SURFACE_Y, 30, '#fff3b0');
  sfx.catchJingle(sp.stars); sfx.coin();
  world.hooked = null; world.bobber = null; world.tension = 0;
  world.mode = MODE.CATCH;
}

export function buyUpgrade(world, id) {
  const def = UPGRADES.find((u) => u.id === id);
  const level = world.upgrades[id];
  if (level >= 3) { say(world, `${def.name} is already top quality.`); return false; }
  const cost = def.costs[level];
  if (world.coins < cost) { say(world, `Need ${cost} coins for ${def.name} Lv${level + 1}.`); return false; }
  world.coins -= cost; world.upgrades[id] += 1;
  sfx.coin();
  say(world, `${def.name} upgraded to Lv${level + 1}! ${def.blurb}.`, 3);
  return true;
}

export function nextDay(world) {
  world.day += 1; world.dayTime = DAY_SECONDS * 0.04;
  world.catches = 0; world.dayEarned = 0; world.bestCatch = null; world.ledger = [];
  world.hooked = null; world.bobber = null; world.mode = MODE.AIM;
  stockLagoon(world); newQuest(world);
  say(world, `Day ${world.day} on the atoll — the lagoon is glassy and full.`, 3.4);
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;
  if (world.questDoneFlash > 0) world.questDoneFlash -= dt;

  for (const p of world.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt; }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const r of world.ripples) { r.r += 46 * dt; r.life -= dt * 0.7; }
  world.ripples = world.ripples.filter((r) => r.life > 0);

  for (const s of world.shadows) {
    s.x += s.dir * s.speed * dt;
    s.y += Math.sin(world.time * 0.9 + s.phase) * 6 * dt;
    if (s.x > 1260) s.dir = -1;
    if (s.x < 470) s.dir = 1;
    s.y = clamp(s.y, SURFACE_Y + 56, 648);
  }

  const fishing = [MODE.AIM, MODE.CHARGE, MODE.FLYING, MODE.WAITING, MODE.BITE, MODE.FIGHT].includes(world.mode);
  if (fishing) {
    world.dayTime += dt;
    world.weatherTimer -= dt;
    if (world.weatherTimer <= 0) {
      world.weatherTimer = rngRange(world.rng, 35, 60);
      world.weather = WEATHERS[Math.floor(world.rng() * WEATHERS.length)];
      say(world, `Sea state: ${world.weather.label}.`, 2.4);
    }
    if (world.dayTime >= DAY_SECONDS && world.mode !== MODE.FIGHT) {
      world.mode = MODE.DAYEND; world.bobber = null; world.hooked = null;
      return;
    }
  }

  if (world.mode === MODE.CHARGE) {
    world.power += world.powerDir * dt * 95;
    if (world.power >= 100) { world.power = 100; world.powerDir = -1; }
    if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
  } else if (world.mode === MODE.FLYING) {
    const f = world.flight; f.t += dt / f.dur;
    if (f.t >= 1) { landBobber(world, f.toX); world.flight = null; }
  } else if (world.mode === MODE.WAITING) {
    world.biteTimer -= dt;
    if (world.biteTimer <= 0) startBite(world);
  } else if (world.mode === MODE.BITE) {
    world.biteWindow -= dt;
    if (world.bobber) world.bobber.dip = 16 + Math.sin(world.time * 22) * 5;
    if (world.biteWindow <= 0) {
      world.hooked = null; world.mode = MODE.WAITING;
      world.biteTimer = rngRange(world.rng, 2.5, 5);
      if (world.bobber) world.bobber.dip = 0;
      say(world, 'It nibbled and slipped away… wait again.', 2.2);
    }
  } else if (world.mode === MODE.FIGHT) {
    updateFight(world, dt);
  }
}

function updateFight(world, dt) {
  const h = world.hooked, sp = h.species;
  world.surgeTimer -= dt;
  if (world.surgeTimer <= 0) {
    world.surging = rngRange(world.rng, 0.7, 1.4);
    world.surgeTimer = rngRange(world.rng, 1.6, 3.2) / sp.fight;
    splashAt(world, h.x, SURFACE_Y, 10);
  }
  if (world.surging > 0) world.surging -= dt;
  const surge = world.surging > 0 ? sp.fight * world.weather.surge : 0;

  if (world.reelHeld) {
    world.tension += (26 + surge * 34 - world.upgrades.rod * 4) * dt;
    h.distance -= (95 - sp.fight * 22) * dt * (world.tension > 82 ? 0.45 : 1);
    h.stamina -= dt * 0.055 * (1 + world.tension / 90);
    if (Math.random() < dt * 9) sfx.reelClick();
  } else {
    world.tension -= 46 * dt;
    h.distance += (14 + surge * 46) * dt;
    h.stamina = Math.min(1, h.stamina + dt * 0.03);
  }
  if (surge && !world.reelHeld) world.tension += surge * 10 * dt;
  world.tension = clamp(world.tension, 0, 100);
  h.distance = clamp(h.distance, 0, 760);
  h.x = ROD_TIP.x + h.distance;
  h.y = SURFACE_Y + 30 + Math.sin(world.time * 3.2) * 14 + (world.surging > 0 ? -22 : 0);

  if (world.tension >= 99) world.redTime += dt; else world.redTime = Math.max(0, world.redTime - dt * 2);
  if (world.tension <= 4 && h.distance > 240) world.slackTime += dt; else world.slackTime = Math.max(0, world.slackTime - dt * 2);
  if (world.redTime > tensionTolerance(world)) return loseFish(world, 'snap');
  if (world.slackTime > 2.6) return loseFish(world, 'escape');
  if (h.distance <= 46 || h.stamina <= 0) landCatch(world);
}

export { speciesById };
