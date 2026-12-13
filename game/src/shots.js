// Screenshot scenes behind ?shot=cast|fight|catch|shop. Each one sets up a
// real, rich moment of the game — a charged cast over visible shadows, a
// sailfish fight in the yellow, a catch card over the journal, and the
// dockside shop — then freezes the rules so the frame is reproducible.

import { SURFACE_Y } from './config.js';
import { MODE } from './world.js';
import { speciesById } from './species.js';

function seedProgress(world) {
  // A believable mid-day: six catches banked, five species in the journal.
  world.coins = 186; world.catches = 6; world.dayEarned = 214;
  world.journal = {
    clownfish: { count: 2, bestKg: 0.36 }, bluetang: { count: 1, bestKg: 0.72 },
    parrotfish: { count: 2, bestKg: 1.9 }, mahi: { count: 1, bestKg: 6.4 },
    angelfish: { count: 1, bestKg: 0.8 },
  };
  world.ledger = [
    { name: 'Mahi-Mahi', kg: 6.4, value: 74, stars: 3 },
    { name: 'Parrotfish', kg: 1.9, value: 24, stars: 2 },
    { name: 'Blue Tang', kg: 0.7, value: 16, stars: 2 },
    { name: 'Clownfish', kg: 0.4, value: 6, stars: 1 },
  ];
  world.bestCatch = { name: 'Mahi-Mahi', kg: 6.4, value: 74 };
  world.quest = { species: speciesById('parrotfish'), need: 3, got: 2, bonus: 88, done: false };
  world.upgrades = { rod: 1, line: 1, bait: 0 };
}

export function applyShot(world, shot) {
  if (!shot) return false;
  seedProgress(world);
  world.dayTime = 240 * 0.34; // late morning, sun high, lagoon bright
  world.time = 12.5;
  world.frozen = true;
  world.message = ''; world.messageTimer = 0;

  if (shot === 'cast') {
    world.mode = MODE.WAITING;
    world.bobber = { x: 852, y: SURFACE_Y + 2, dip: 0 };
    world.message = 'Right beside a shadow… wait for the dip!';
    world.messageTimer = 9;
    // Park a fat mahi shadow right under the bobber.
    const s = world.shadows[0];
    s.species = speciesById('mahi'); s.x = 868; s.y = SURFACE_Y + 92; s.len = 118; s.dir = -1;
    const s2 = world.shadows[1];
    s2.species = speciesById('parrotfish'); s2.x = 720; s2.y = SURFACE_Y + 150; s2.len = 84; s2.dir = 1;
  } else if (shot === 'fight') {
    const sp = speciesById('sailfish');
    world.mode = MODE.FIGHT;
    world.tension = 74; world.reelHeld = true;
    world.hooked = {
      species: sp, kg: 17.5, value: 196, distance: 430, stamina: 0.58,
      x: 512 + 430, y: SURFACE_Y + 44, shadow: world.shadows[0],
    };
    world.bobber = { x: 942, y: SURFACE_Y + 2, dip: 10 };
    world.message = 'Sailfish surging — ease off before the red!';
    world.messageTimer = 9;
    for (let i = 0; i < 22; i++) {
      const spread = Math.sin(i * 47.3) * 74, lift = Math.abs(Math.cos(i * 31.7)) * 58;
      world.particles.push({
        x: 942 + spread, y: SURFACE_Y - 4 - lift,
        vx: spread * 0.7, vy: -70 - lift,
        life: 0.7, maxLife: 0.8, size: 2.6 + (i % 3), colour: '#eafcff',
      });
    }
    world.ripples.push({ x: 942, y: SURFACE_Y + 4, r: 58, life: 0.9 });
  } else if (shot === 'catch') {
    world.mode = MODE.CATCH;
    world.catches = 7; world.dayEarned = 288; world.coins = 260;
    world.journal.sunscale = { count: 1, bestKg: 2.3 };
    world.lastCatch = { species: speciesById('sunscale'), kg: 2.31, value: 400, isNew: true, record: false };
  } else if (shot === 'shop') {
    world.mode = MODE.SHOP;
    world.coins = 342; world.catches = 9; world.dayEarned = 386;
    world.upgrades = { rod: 2, line: 1, bait: 1 };
  } else if (shot === 'journal') {
    world.mode = MODE.JOURNAL;
  } else {
    return false;
  }
  return true;
}
