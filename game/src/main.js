// Turkey Run: Great Escape — the entry point the page loads.
// One job: wire input, audio, world and renderer into a game loop, plus
// the title / playing / caught / escaped state machine and the ?shot=
// screenshot mode (one frozen frame, no loop).

import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, startRun, update, drainEvents } from './world.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { render } from './render.js';
import { shotName, seedFromUrl, poseShot } from './shots.js';

const BEST_KEY = 'turkey-run-best-score';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(score)));
  } catch {
    // Storage may be unavailable (private mode, sandbox): the game
    // plays on without a saved best score.
  }
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = makeAudio();
const input = makeInput(canvas);
let best = loadBest();

const shot = shotName();
if (shot) {
  // Screenshot mode: pose once, paint once, stop. Deterministic.
  const world = poseShot(shot, seedFromUrl());
  render(ctx, world, best);
  window.__shotDone = true;
} else {
  const world = createWorld(seedFromUrl());
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    audio.unlock();
    if (input.mutePressed()) {
      const muted = audio.toggleMute();
      world.message = muted ? 'SOUND OFF' : 'SOUND ON';
      world.messageT = 0.8;
    }

    if (world.state === 'title') {
      world.time += dt;
      world.scroll += 24 * dt; // slow drift behind the title card
      if (input.jumpPressed() || input.anyPressed()) {
        audio.gobble();
        audio.startMusic();
        startRun(world);
      }
    } else if (world.state === 'playing') {
      update(world, dt, input);
      for (const ev of drainEvents(world)) {
        if (ev === 'jump') audio.jump();
        else if (ev === 'land') audio.land();
        else if (ev === 'corn') audio.corn();
        else if (ev === 'feather') audio.feather();
        else if (ev === 'stumble') audio.stumble();
        else if (ev === 'spotted') audio.spotted();
        else if (ev === 'hide') audio.gobble();
        else if (ev === 'caught') {
          audio.stopMusic();
          audio.caught();
          saveBest(Math.max(best, world.score));
          best = Math.max(best, world.score);
        } else if (ev === 'escaped') {
          audio.stopMusic();
          audio.win();
          audio.gobble();
          saveBest(Math.max(best, world.score));
          best = Math.max(best, world.score);
        }
      }
    } else if (input.restartPressed() || input.jumpPressed()) {
      // Caught or escaped: any jump/restart key runs again.
      audio.gobble();
      audio.startMusic();
      startRun(world);
    }

    render(ctx, world, best);
    input.endFrame();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
