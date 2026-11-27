// Screenshot poses for Turkey Run: one job — put the world into a
// photogenic state for each ?shot= value, deterministically from the seed,
// so the four screenshots show the title, a live run, the caught screen
// and the escaped screen. The shipped game never imports this in play;
// main.js calls it only when the URL carries ?shot=.

import { startRun, update, createWorld } from './world.js';
import { ESCAPE_M, PX_PER_M } from './config.js';

function stubInput(jump, slide = false) {
  return {
    jumpPressed: () => jump,
    slideHeld: () => slide,
    hidePressed: () => false,
    hideHeld: () => false,
  };
}

// A tiny autopilot: jump when the next obstacle is near enough that the
// jump lands past it, slide under washing lines.
function autopilot(world) {
  const ahead = world.obstacles
    .filter((o) => o.x > world.scroll + 150 && o.x < world.scroll + 420)
    .sort((a, b) => a.x - b.x)[0];
  if (!ahead) return stubInput(false);
  const def = { fence: 26, bale: 58, puddle: 84, pumpkin: 46, line: 70, crate: 52, oven: 74, knife: 22 }[ahead.type];
  const dist = ahead.x - (world.scroll + 185);
  if (ahead.type === 'line') return stubInput(false, dist < 150 && dist > -110);
  const airTravel = world.speed * (2 * 950 / 2400);
  const jump = dist < airTravel - def - 60 && dist > 0 && world.turkey.grounded;
  return stubInput(jump);
}

function simulate(world, seconds) {
  const dt = 1 / 60;
  const steps = Math.floor(seconds / dt);
  for (let i = 0; i < steps; i++) {
    update(world, dt, autopilot(world));
    if (world.state !== 'playing') break;
  }
}

export function shotName() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || '';
}

export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 7;
}

// Build the world for one screenshot. Returns the world, already posed.
export function poseShot(shot, seed) {
  const world = createWorld(seed);
  if (shot === 'title') {
    // Title over a quiet farmyard morning.
    world.scroll = 300;
    world.time = 3.2;
    world.state = 'title';
    return world;
  }
  if (shot === 'play') {
    // A live run deep in the barn: farmer closing in, corn ahead.
    startRun(world);
    simulate(world, 7.5);
    world.state = 'playing';
    world.farmerGap = 150;
    world.hearts = 2;
    world.corn = 12;
    world.time = 7.5;
    return world;
  }
  if (shot === 'caught') {
    // The end of a run: no hearts left, the farmer on the turkey.
    startRun(world);
    simulate(world, 4);
    world.state = 'caught';
    world.hearts = 0;
    world.farmerGap = 60;
    world.time = 4;
    return world;
  }
  if (shot === 'escaped') {
    // The forest gate: the turkey has made it out.
    startRun(world);
    world.scroll = ESCAPE_M * PX_PER_M - 500;
    world.distanceM = world.scroll / PX_PER_M;
    world.score = 21450;
    world.corn = 31;
    world.state = 'escaped';
    world.time = 12;
    // Build the gate scenery into view.
    update(world, 0, stubInput(false));
    return world;
  }
  return world;
}
