// Reefline Atoll input: mouse aim / hold-release cast / click-to-hook /
// hold-to-reel, plus the full keyboard set. Panels register click zones
// while they draw; a click here resolves against the freshest zones.

import { VIEW, clamp } from './config.js';
import { MODE, buyUpgrade, nextDay, releaseCast, startCharge, tryHook } from './world.js';
import { ensureAudio, toggleMute } from './audio.js';

export function attachInput(canvas, world, announce) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * VIEW.width,
      y: (event.clientY - rect.top) / rect.height * VIEW.height,
    };
  };
  const panelModes = [MODE.TITLE, MODE.HELP, MODE.CATCH, MODE.JOURNAL, MODE.SHOP, MODE.DAYEND];

  function press(x, y) {
    ensureAudio();
    if (world.paused) return;
    // Panel buttons first: start, buy, close, next day, journal/shop/help.
    for (const z of [...world.clickZones].reverse()) {
      if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
        handleAction(z.action);
        return;
      }
    }
    if (panelModes.includes(world.mode)) {
      if (world.mode === MODE.SHOP || world.mode === MODE.JOURNAL || world.mode === MODE.HELP) closePanel();
      else if (world.mode === MODE.CATCH) world.mode = MODE.AIM;
      return;
    }
    if (world.mode === MODE.AIM) startCharge(world);
    else if (world.mode === MODE.BITE || world.mode === MODE.WAITING) tryHook(world);
    else if (world.mode === MODE.FIGHT) world.reelHeld = true;
  }
  function release() {
    if (world.mode === MODE.CHARGE) releaseCast(world);
    world.reelHeld = false;
  }
  function openPanel(mode) {
    if (panelModes.includes(world.mode)) return;
    world.returnMode = world.mode === MODE.FIGHT ? MODE.AIM : world.mode;
    world.mode = mode;
  }
  function closePanel() { world.mode = world.returnMode || MODE.AIM; }
  function handleAction(action) {
    if (action === 'start') { world.mode = MODE.AIM; announce('Day one on the atoll. Aim and hold to cast.'); }
    else if (action === 'journal') world.mode === MODE.JOURNAL ? closePanel() : openPanel(MODE.JOURNAL);
    else if (action === 'shop') world.mode === MODE.SHOP ? closePanel() : openPanel(MODE.SHOP);
    else if (action === 'help') world.mode === MODE.HELP ? closePanel() : openPanel(MODE.HELP);
    else if (action === 'close') {
      if (world.mode === MODE.CATCH) world.mode = MODE.AIM;
      else closePanel();
    } else if (action === 'nextday') nextDay(world);
    else if (action.startsWith('buy:')) buyUpgrade(world, action.slice(4));
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    world.aimX = clamp(p.x, 560, 1210);
  });
  canvas.addEventListener('pointerdown', (event) => { const p = toGame(event); press(p.x, p.y); });
  window.addEventListener('pointerup', release);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'tab') event.preventDefault();
    if (event.repeat && key !== ' ') return;
    ensureAudio();
    if (key === 'm') { announce(toggleMute() ? 'Sound off' : 'Sound on'); return; }
    if (key === 'p') { world.paused = !world.paused; return; }
    if (world.paused) return;
    if (key === 'h') handleAction('help');
    else if (key === 'tab' || key === 'j') handleAction('journal');
    else if (key === 'b') handleAction('shop');
    else if (key === 'r') { world.dayTime = 0; nextDay(world); world.day -= 1; }
    else if (key === 'arrowleft' || key === 'a') world.aimX = clamp(world.aimX - 36, 560, 1210);
    else if (key === 'arrowright' || key === 'd') world.aimX = clamp(world.aimX + 36, 560, 1210);
    else if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (world.mode === MODE.TITLE) handleAction('start');
      else if (world.mode === MODE.CATCH) world.mode = MODE.AIM;
      else if (world.mode === MODE.DAYEND) nextDay(world);
      else if (world.mode === MODE.AIM) startCharge(world);
      else if (world.mode === MODE.BITE || world.mode === MODE.WAITING) tryHook(world);
      else if (world.mode === MODE.FIGHT) world.reelHeld = true;
    } else if (key === 'escape' && panelModes.includes(world.mode)) closePanel();
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') release();
  });
  return { press, release, handleAction };
}
