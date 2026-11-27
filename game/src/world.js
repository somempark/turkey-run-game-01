// The world of Turkey Run: level generation, the farmer's chase, pickups
// and collisions. Pure logic — no DOM, no canvas — so Node can import it
// and autopilot a whole run. The renderer only reads this state.
//
// Coordinates: x is world px (scrolls left as the turkey runs), y is screen
// px with GROUND_Y as the ground line. The turkey stays at TURKEY_X on
// screen; its world x is scroll + TURKEY_X.

import {
  VIEW_W, VIEW_H, GROUND_Y, TURKEY_X, TURKEY_W, TURKEY_H, GRAVITY, JUMP_V, SLIDE_TIME, HIDE_TIME,
  FARMER_START_GAP, FARMER_CATCH_GAP, STUMBLE_PUSH, CORN_PUSHBACK,
  HIDE_PUSHBACK, PX_PER_M, BASE_SPEED, SPEED_PER_M, MAX_SPEED,
  STAGES, ESCAPE_M, SCORE_PER_M, CORN_SCORE, FEATHER_SCORE, MAX_HEARTS,
  OBSTACLES, GEN_AHEAD, CORN_ARC_CHANCE, FEATHER_EVERY_M,
} from './config.js';
import { makeRng, range, pickOne, chance } from './random.js';

export function stageAt(metres) {
  for (const s of STAGES) {
    if (metres < s.toM) return s;
  }
  return STAGES[STAGES.length - 1];
}

export function makeWorld(seed = 7) {
  const rng = makeRng(seed);
  const world = {
    seed,
    time: 0,
    scroll: 0, // world px scrolled past the left edge
    distanceM: 0,
    speed: BASE_SPEED,
    score: 0,
    corn: 0,
    feathers: 0,
    hearts: MAX_HEARTS,
    farmerGap: FARMER_START_GAP, // px behind the turkey
    state: 'title', // title | playing | caught | escaped
    turkey: {
      y: 0, // height above ground (0 = on the ground)
      vy: 0,
      sliding: 0, // seconds of slide left
      hiding: 0, // seconds of hide left
      invuln: 0, // seconds of post-stumble invulnerability
      grounded: true,
      runPhase: 0,
    },
    obstacles: [], // {x, type, passed, hit}
    pickups: [], // {x, y, kind: 'corn' | 'feather', taken}
    haystacks: [], // {x} — hiding spots, drawn as hay piles
    nextGenX: 700,
    nextFeatherM: FEATHER_EVERY_M,
    spotted: false, // farmer dangerously close
    message: '', // floating banner text, e.g. "SPOTTED!"
    messageT: 0,
    shake: 0,
  };
  return world;
}

// --- generation ------------------------------------------------------------

function spawnObstacle(world, x) {
  const stage = stageAt(x / PX_PER_M);
  const type = pickOne(world.rng, stage.obstacles);
  world.obstacles.push({ x, type, passed: false, hit: false });
  // Corn arc over jumpable obstacles, so a good jump pays.
  const def = OBSTACLES[type];
  if ((def.kind === 'j' || def.kind === 'b') && chance(world.rng, CORN_ARC_CHANCE)) {
    for (let i = -1; i <= 1; i++) {
      world.pickups.push({
        x: x + def.w / 2 + i * 34,
        y: 120 - Math.abs(i) * 22,
        kind: 'corn',
        taken: false,
      });
    }
  }
}

function spawnHaystack(world, x) {
  world.haystacks.push({ x });
}

function generate(world) {
  const ahead = world.scroll + 960 + GEN_AHEAD;
  while (world.nextGenX < ahead) {
    const x = world.nextGenX;
    const stage = stageAt(x / PX_PER_M);
    const kind = world.rng();
    if (kind < 0.16) {
      // A haystack: a hiding spot, sometimes with corn behind it.
      spawnHaystack(world, x);
      if (chance(world.rng, 0.5)) {
        world.pickups.push({ x: x + 90, y: 40, kind: 'corn', taken: false });
      }
      world.nextGenX = x + range(world.rng, 200, 300);
    } else if (kind < 0.24) {
      // A flat corn row: free points for staying on the ground.
      for (let i = 0; i < 4; i++) {
        world.pickups.push({ x: x + i * 36, y: 44, kind: 'corn', taken: false });
      }
      world.nextGenX = x + range(world.rng, 260, 340);
    } else {
      spawnObstacle(world, x);
      world.nextGenX = x + range(world.rng, stage.gapMin, stage.gapMax);
    }
    // A rare golden feather, roughly once per FEATHER_EVERY_M.
    const m = x / PX_PER_M;
    if (m >= world.nextFeatherM) {
      world.pickups.push({ x: x + 40, y: 150, kind: 'feather', taken: false });
      world.nextFeatherM += FEATHER_EVERY_M;
    }
  }
}

// --- the run ---------------------------------------------------------------

export function startRun(world) {
  const fresh = makeWorld(world.seed);
  // Keep the same seed so a screenshot query replays identically.
  Object.assign(world, fresh, { rng: world.rng });
  world.state = 'playing';
  world.rng = makeRng(world.seed);
  // Re-seed the generator deterministically from the start.
  world.nextGenX = 700;
  world.obstacles = [];
  world.pickups = [];
  world.haystacks = [];
}

function turkeyBox(world) {
  const t = world.turkey;
  const h = t.sliding > 0 ? TURKEY_H * 0.55 : TURKEY_H;
  const w = t.sliding > 0 ? TURKEY_W + 14 : TURKEY_W;
  // Forgiving hitbox: a few px inside the drawn sprite, so a jump that
  // grazes an obstacle's corner still counts as a clear.
  return {
    x: TURKEY_X - w / 2 + 4,
    y: GROUND_Y - t.y - h + 4,
    w: w - 8,
    h: h - 4,
  };
}

// A hanging obstacle (the washing line) only occupies its sheet: its box
// is the sheet's strip, high enough that a sliding turkey passes under it
// but a standing one is caught by it.
function obstacleBox(ob) {
  const def = OBSTACLES[ob.type];
  if (def.box) return { x: ob.x + 5, y: GROUND_Y - def.box.top, w: def.w - 10, h: def.box.h };
  // Forgiving hitbox, like the turkey's: inset a few px from the drawing.
  return { x: ob.x + 5, y: GROUND_Y - def.h + 4, w: def.w - 10, h: def.h - 4 };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function update(world, dt, input) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);

  if (world.state !== 'playing') return;

  // Speed grows with distance, capped.
  world.speed = Math.min(MAX_SPEED, BASE_SPEED + world.distanceM * SPEED_PER_M);
  const step = world.speed * dt;
  world.scroll += step;
  world.distanceM = world.scroll / PX_PER_M;
  world.score += (step / PX_PER_M) * SCORE_PER_M;

  const t = world.turkey;
  t.runPhase += dt * (world.speed / 28);

  // Jump: only from the ground, and never while hiding.
  if (input.jumpPressed() && t.grounded && t.hiding <= 0) {
    t.vy = JUMP_V;
    t.grounded = false;
    t.sliding = 0;
    world.events.push('jump');
  }
  // Slide: hold Down on the ground; a fresh press starts it. While the key
  // is held the slide is refreshed before it can lapse, so there is never
  // a one-frame gap where the turkey stands up under a washing line.
  if (input.slideHeld() && t.grounded && t.hiding <= 0) {
    if (t.sliding < 0.12) t.sliding = SLIDE_TIME;
  }
  if (t.sliding > 0) t.sliding -= dt;

  // Hide: press H while overlapping a haystack (or hold H near one).
  if ((input.hidePressed() || input.hideHeld()) && t.grounded && t.hiding <= 0) {
    const near = world.haystacks.some(
      (h) => Math.abs(h.x - (world.scroll + TURKEY_X)) < 70,
    );
    if (near) {
      t.hiding = HIDE_TIME;
      world.farmerGap = Math.min(FARMER_START_GAP, world.farmerGap + HIDE_PUSHBACK);
      world.events.push('hide');
    }
  }
  if (t.hiding > 0) {
    t.hiding -= dt;
    // Hidden turkeys do not run: the world slows to a sneak.
    world.scroll -= step * 0.55;
    world.distanceM = world.scroll / PX_PER_M;
  }

  // Vertical motion.
  if (!t.grounded) {
    t.vy -= GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y <= 0) {
      t.y = 0;
      t.vy = 0;
      t.grounded = true;
      world.events.push('land');
    }
  }
  if (t.invuln > 0) t.invuln -= dt;

  // The farmer: he gains when the turkey stumbles or dawdles, and loses
  // ground when the turkey eats corn or hides. Standing still (hiding)
  // still lets him close a little — hiding is a breather, not safety.
  // His walk is slow on purpose: stumbles, not the clock, should catch you.
  const drift = t.hiding > 0 ? 26 : 2; // px/s he closes by walking
  world.farmerGap -= drift * dt;
  world.farmerGap = Math.max(0, world.farmerGap);
  const wasSpotted = world.spotted;
  world.spotted = world.farmerGap < 170;
  if (world.spotted && !wasSpotted) {
    world.events.push('spotted');
    world.message = "HE'S CLOSE! RUN!";
    world.messageT = 1.2;
  }

  generate(world);

  // Collisions with obstacles.
  const box = turkeyBox(world);
  const worldBox = { ...box, x: box.x + world.scroll };
  for (const ob of world.obstacles) {
    if (ob.hit || ob.x + OBSTACLES[ob.type].w < world.scroll - 120) continue;
    const obBox = obstacleBox(ob);
    // A puddle is only a stumble when the turkey runs through it on foot.
    if (ob.type === 'puddle' && (t.y > 4 || t.sliding > 0)) continue;
    if (overlaps(worldBox, obBox)) {
      if (t.invuln <= 0) {
        ob.hit = true;
        world.hearts -= 1;
        world.farmerGap = Math.max(0, world.farmerGap - STUMBLE_PUSH);
        t.invuln = 1.4;
        world.shake = 1;
        world.events.push('stumble');
        world.message = t.hearts > 0 ? 'OUCH! KEEP RUNNING!' : '';
        world.messageT = 1.0;
        if (world.hearts <= 0) {
          world.state = 'caught';
          world.events.push('caught');
          return;
        }
      }
    } else if (!ob.passed && ob.x + OBSTACLES[ob.type].w < world.scroll + TURKEY_X - TURKEY_W / 2) {
      ob.passed = true;
    }
  }

  // Pickups.
  for (const p of world.pickups) {
    if (p.taken) continue;
    const px = p.x - world.scroll;
    const py = GROUND_Y - p.y;
    if (Math.abs(px - TURKEY_X) < 42 && Math.abs(py - (GROUND_Y - t.y - 30)) < 52) {
      p.taken = true;
      if (p.kind === 'corn') {
        world.corn += 1;
        world.score += CORN_SCORE;
        world.farmerGap = Math.min(FARMER_START_GAP, world.farmerGap + CORN_PUSHBACK);
        world.events.push('corn');
      } else {
        world.feathers += 1;
        world.score += FEATHER_SCORE;
        world.hearts = Math.min(MAX_HEARTS, world.hearts + 1);
        world.events.push('feather');
      }
    }
  }

  // Caught by the farmer?
  if (world.farmerGap <= FARMER_CATCH_GAP) {
    world.state = 'caught';
    world.events.push('caught');
    return;
  }

  // Escaped: the forest gate at the end of the kitchen.
  if (world.distanceM >= ESCAPE_M) {
    world.state = 'escaped';
    world.events.push('escaped');
  }

  // Drop what's far behind to keep the arrays small.
  const cut = world.scroll - 200;
  world.obstacles = world.obstacles.filter((o) => o.x + OBSTACLES[o.type].w > cut);
  world.pickups = world.pickups.filter((p) => !p.taken && p.x > cut);
  world.haystacks = world.haystacks.filter((h) => h.x > cut);
}

// Events the loop drains each frame (jump, corn, stumble, ...). The world
// owns the list; main.js reads and clears it.
export function drainEvents(world) {
  const out = world.events.splice(0, world.events.length);
  return out;
}

// Build a fresh world with its event list attached.
export function createWorld(seed = 7) {
  const world = makeWorld(seed);
  world.rng = makeRng(seed);
  world.events = [];
  return world;
}
