// Autopilot play-test for Turkey Run (Node, no browser).
// Imports the same world.js the game runs and plays it with a simple
// policy: jump when an obstacle is near and low, slide under lines,
// eat corn when it is in reach. Asserts: no crash, distance grows,
// and a decent autopilot can reach the forest gate (escaped) on the
// default seeds. Run: node test-sim.mjs [seed ...]

import { createWorld, startRun, update, drainEvents } from './game/src/world.js';
import { OBSTACLES } from './game/src/config.js';

function autopilotInput(world) {
  const tx = world.scroll + 185;
  const near = world.obstacles
    .filter((o) => o.x + OBSTACLES[o.type].w > tx - 10 && o.x < tx + 430)
    .sort((a, b) => a.x - b.x)[0];
  let jump = false;
  let slide = false;
  if (near) {
    const def = OBSTACLES[near.type];
    const dist = near.x - tx;
    // Jump so the turkey lands past the obstacle: air time is
    // 2*JUMP_V/GRAVITY (~0.79 s), so it travels speed*airTime px per jump.
    const airTravel = world.speed * (2 * 950 / 2400);
    if (def.kind === 's') slide = dist < 150 && dist > -110;
    else if (def.kind === 'j' || def.kind === 'b') jump = dist < airTravel - def.w - 60 && dist > 0 && world.turkey.grounded;
  }
  return {
    jumpPressed: () => jump,
    slideHeld: () => slide,
    hidePressed: () => false,
    hideHeld: () => false,
  };
}

function play(seed, maxSeconds = 240) {
  const world = createWorld(seed);
  startRun(world);
  const dt = 1 / 60;
  let steps = 0;
  let stumbles = 0;
  let jumps = 0;
  const maxSteps = Math.floor(maxSeconds / dt);
  while (world.state === 'playing' && steps < maxSteps) {
    update(world, dt, autopilotInput(world));
    for (const ev of drainEvents(world)) {
      if (ev === 'stumble') stumbles++;
      if (ev === 'jump') jumps++;
    }
    steps++;
  }
  return {
    seed,
    state: world.state,
    distanceM: Math.floor(world.distanceM),
    score: Math.floor(world.score),
    corn: world.corn,
    hearts: world.hearts,
    seconds: +(steps * dt).toFixed(1),
    stumbles,
    jumps,
  };
}

const seeds = process.argv.slice(2).map(Number).filter((n) => Number.isFinite(n));
const runSeeds = seeds.length ? seeds : [7, 11, 42];
let failed = 0;
for (const seed of runSeeds) {
  const r = play(seed);
  console.log(JSON.stringify(r));
  if (r.state !== 'escaped') {
    console.log(`  !! seed ${seed}: autopilot did not escape (state=${r.state})`);
    failed++;
  }
  if (r.distanceM < 100) {
    console.log(`  !! seed ${seed}: distance too short`);
    failed++;
  }
}
if (failed) {
  console.log(`AUTOPILOT: ${failed} problem(s)`);
  process.exit(1);
}
console.log('AUTOPILOT: all seeds escaped, no crash');
