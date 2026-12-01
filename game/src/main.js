// Sunnypatch Garden's boot and one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The
// game moves between five screens: title, play, paused, season over and win.
//
// ?seed=N fixes the weather and weed rolls. ?shot=start|play|harvest|autumn
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
// window.__garden exposes the live world for play-testing in a browser console.

import { BEST_KEY, CROP_ORDER, FIELD, STEP, TOOL_ORDER } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DAY, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas, FIELD.width, FIELD.height);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** The view the renderer paints: world state plus the derived bits it needs. */
function viewFor(screen) {
  return {
    ...world.state,
    seasonName: world.season().name,
    starCrop: world.starCrop(),
    screen,
    muted: audio.isMuted(),
  };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(viewFor(scene.screen), scene.screen, scene.best, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    audio.unlock();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest by day 30.');
  }

  function finishSeason(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    if (won) audio.win();
    else audio.lose();
    announce(won ? `You won! ${world.state.coins} coins.` : `Season over. ${world.state.coins} coins.`);
  }

  function endDay() {
    const event = world.endDay();
    audio.day();
    if (event & EVENT_WIN) finishSeason(true);
    else if (event & EVENT_OVER) finishSeason(false);
  }

  /** Route one click: sidebar buttons first, then the beds. */
  function handleClick(x, y) {
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER || screen === SCREEN_WIN) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    const hit = renderer.hitTest(x, y);
    if (hit.kind === 'plot') {
      const index = hit.index;
      if (world.state.tool === 'trowel') {
        if (world.plant(index)) audio.plant();
        else audio.error();
      } else if (world.state.tool === 'water') {
        if (world.water(index)) audio.water();
        else audio.error();
      } else if (world.state.tool === 'hand') {
        const result = world.hand(index);
        if (result === 'harvest') {
          audio.harvest();
          audio.coin();
        } else if (result === 'weed') audio.weed();
        else if (result === 'pest') audio.pest();
        else audio.error();
      }
      return;
    }
    if (hit.kind === 'tool') {
      world.state.tool = TOOL_ORDER[hit.index];
      audio.click();
      return;
    }
    if (hit.kind === 'seed') {
      world.state.selectedSeed = CROP_ORDER[hit.index];
      world.state.tool = 'trowel';
      audio.click();
      return;
    }
    if (hit.kind === 'buy') {
      if (world.buySeed(CROP_ORDER[hit.index])) audio.coin();
      else audio.error();
      return;
    }
    if (hit.kind === 'endDay') {
      endDay();
      return;
    }
    if (hit.kind === 'pause') {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (hit.kind === 'sound') {
      audio.toggleMute();
      audio.click();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) audio.toggleMute();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) endDay();
    const toolKey = input.takeToolKey();
    if (toolKey && screen === SCREEN_PLAY) {
      world.state.tool = toolKey;
      audio.click();
    }
    const seedKey = input.takeSeedKey();
    if (seedKey !== null && seedKey < CROP_ORDER.length && screen === SCREEN_PLAY) {
      world.state.selectedSeed = CROP_ORDER[seedKey];
      world.state.tool = 'trowel';
      audio.click();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions();
    for (const click of input.takeClicks()) handleClick(click.x, click.y);
    // Hover tracking for the highlight and the watering can.
    const pointer = input.pointer;
    world.state.mouse.x = pointer.x;
    world.state.mouse.y = pointer.y;
    world.state.mouse.inside = pointer.inside;
    world.state.hoverPlot = pointer.inside ? renderer.plotAt(pointer.x, pointer.y) : -1;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      accumulator += dt;
      while (accumulator >= STEP) {
        world.step(STEP);
        accumulator -= STEP;
      }
    }
    renderer.draw(viewFor(screen), screen, best, now);
  }

  // Leaving the tab pauses a running game rather than letting a day sit unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunnypatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

// A hook for play-testing: the live world, the renderer and the audio, in the page.
window.__garden = { world, renderer, audio, input };

if (shot) runShot(shot);
else runGame();
