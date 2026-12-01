// The screenshot scenes behind ?shot=start|play|harvest|autumn. Each one plays the
// real rules forward from a fresh world (or sets plots through the world's own
// state), so the frame is what a real game looks like — beds with crops at
// several stages of growth, a watering can in hand, the seed and harvest
// inventory, and the season calendar on screen. The same seed always stages
// the same frame.

import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Put one plot into a chosen state, through the world's own plot objects. */
function setPlot(world, index, cropKey, stage, growth, watered = false, weed = false, pest = false) {
  const plot = world.state.plots[index];
  plot.crop = cropKey;
  plot.stage = stage;
  plot.growth = growth;
  plot.watered = watered;
  plot.weed = weed;
  plot.pest = pest;
}

/** A garden with crops at every stage, for the title and play scenes. */
function mixedGarden(world) {
  const plan = [
    ['carrot', 3, 2, true], ['lettuce', 1, 1, true], ['tomato', 2, 2, false], ['sunflower', 3, 4, true],
    ['lettuce', 2, 1, true], ['carrot', 0, 0, false], ['pumpkin', 2, 3, true], ['tomato', 3, 3, false],
    ['sunflower', 1, 1, false], ['pumpkin', 3, 5, true], ['tomato', 1, 1, true], ['lettuce', 3, 2, true],
    ['carrot', 2, 1, false], ['lettuce', 0, 0, false], ['sunflower', 2, 2, true], ['pumpkin', 1, 2, false],
  ];
  plan.forEach(([crop, stage, growth, watered], i) => setPlot(world, i, crop, stage, growth, watered));
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Any other name stages the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;

  if (name === 'play') {
    state.day = 12;
    state.weather = 'sunny';
    state.coins = 128;
    state.earned = 96;
    state.harvested = 9;
    state.seeds = { carrot: 3, lettuce: 2, tomato: 4, sunflower: 1, pumpkin: 2 };
    state.harvest = { carrot: 4, lettuce: 3, tomato: 2, sunflower: 0, pumpkin: 0 };
    state.tool = 'water';
    state.selectedSeed = 'tomato';
    mixedGarden(world);
    // The can hovers over a dry tomato bed, mid-watering.
    state.mouse = { x: 620, y: 250, inside: true };
    state.hoverPlot = 2;
    state.message = 'Watering can ready — click a dry bed to water it.';
    return { screen: SCREEN_PLAY, best: 210 };
  }

  if (name === 'harvest') {
    state.day = 18;
    state.weather = 'sunny';
    state.coins = 286;
    state.earned = 254;
    state.harvested = 21;
    state.seeds = { carrot: 2, lettuce: 3, tomato: 2, sunflower: 2, pumpkin: 1 };
    state.harvest = { carrot: 8, lettuce: 6, tomato: 5, sunflower: 2, pumpkin: 0 };
    state.tool = 'hand';
    state.selectedSeed = 'pumpkin';
    // A ripe garden: most beds ready to pick.
    const plan = [
      ['tomato', 3, 3, true], ['carrot', 3, 2, true], ['lettuce', 3, 2, true], ['sunflower', 3, 4, true],
      ['pumpkin', 3, 5, true], ['tomato', 3, 3, false], ['carrot', 3, 2, true], ['lettuce', 2, 1, true],
      ['sunflower', 3, 4, true], ['pumpkin', 2, 4, true], ['tomato', 3, 3, true], ['carrot', 3, 2, false],
      ['lettuce', 3, 2, true], ['sunflower', 2, 3, true], ['pumpkin', 3, 5, true], ['tomato', 2, 2, false],
    ];
    plan.forEach(([crop, stage, growth, watered], i) => setPlot(world, i, crop, stage, growth, watered));
    state.mouse = { x: 300, y: 300, inside: true };
    state.hoverPlot = 4;
    state.message = 'Hand ready — click ripe crops to harvest!';
    return { screen: SCREEN_PLAY, best: 310 };
  }

  if (name === 'autumn') {
    state.day = 24;
    state.weather = 'rain';
    state.coins = 412;
    state.earned = 380;
    state.harvested = 29;
    state.seeds = { carrot: 1, lettuce: 1, tomato: 2, sunflower: 1, pumpkin: 3 };
    state.harvest = { carrot: 10, lettuce: 8, tomato: 6, sunflower: 3, pumpkin: 2 };
    state.tool = 'trowel';
    state.selectedSeed = 'pumpkin';
    // Autumn: big pumpkins everywhere, rain watering every bed.
    const plan = [
      ['pumpkin', 3, 5, true], ['pumpkin', 2, 4, true], ['carrot', 3, 2, true], ['sunflower', 3, 4, true],
      ['pumpkin', 3, 5, true], ['tomato', 3, 3, true], ['lettuce', 3, 2, true], ['pumpkin', 1, 2, true],
      ['carrot', 2, 1, true], ['pumpkin', 3, 5, true], ['sunflower', 3, 4, true], ['tomato', 2, 2, true],
      ['lettuce', 2, 1, true], ['pumpkin', 2, 3, true], ['carrot', 3, 2, true], ['pumpkin', 3, 5, true],
    ];
    plan.forEach(([crop, stage, growth, watered], i) => setPlot(world, i, crop, stage, growth, watered));
    state.mouse = { x: 500, y: 420, inside: true };
    state.hoverPlot = 8;
    state.message = '🌧 Rain overnight — every bed is watered!';
    return { screen: SCREEN_PLAY, best: 430 };
  }

  // Start: the title screen over a lively spring garden.
  state.day = 1;
  state.weather = 'sunny';
  state.tool = 'trowel';
  state.selectedSeed = 'carrot';
  mixedGarden(world);
  state.mouse = { x: -100, y: -100, inside: false };
  state.hoverPlot = -1;
  return { screen: SCREEN_TITLE, best: 0 };
}
