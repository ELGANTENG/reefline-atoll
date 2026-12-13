// Reefline Atoll entry point: read ?seed= and ?shot=, build the world,
// wire input, and run the frame loop with a fixed-step update so the
// fishing rules behave the same on every display.

import { VIEW } from './config.js';
import { createWorld, updateWorld } from './world.js';
import { renderWorld } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const canvas = document.getElementById('reefline-canvas');
const status = document.getElementById('reefline-status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.style.left = `${Math.floor((innerWidth - VIEW.width * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((innerHeight - VIEW.height * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

const world = createWorld(seed);
applyShot(world, params.get('shot'));
attachInput(canvas, world, (msg) => { status.textContent = msg; });

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!world.paused && !world.frozen) {
    accumulator += dt;
    while (accumulator >= STEP) { updateWorld(world, STEP); accumulator -= STEP; }
  } else if (world.frozen) {
    world.time += dt; // screenshot scenes still breathe: waves, tails, clouds
  }
  renderWorld(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for play-testing in the console; harmless in production.
window.reefline = { world };
