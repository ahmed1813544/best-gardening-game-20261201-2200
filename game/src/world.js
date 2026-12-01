// Sunnypatch Garden's rules: beds, plots, seeds, water, growth, weeds, pests,
// weather, days and seasons. No drawing here; render.js paints this state.

import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, GOAL_COINS, PEST_CHANCE, PLOTS_PER_BED,
  SEASONS, START_COINS, START_SEEDS, TOTAL_DAYS, WEATHER, WEED_CHANCE,
} from './config.js';
import { rollWeather } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DAY = 1;
export const EVENT_WIN = 2;
export const EVENT_OVER = 4;

/** One plot of soil. crop: a CROPS key or null; stage 0..3; growth counts watered mornings. */
function emptyPlot() {
  return { crop: null, stage: 0, growth: 0, watered: false, weed: false, pest: false, justPlanted: false };
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    seeds: { ...START_SEEDS },
    harvest: {},
    plots: [],
    weather: 'sunny',
    tool: 'trowel',
    selectedSeed: 'carrot',
    message: '',
    messageUntil: 0,
    over: false,
    won: false,
    // Floating "+8" style popups, drawn by render.js: {x, y, text, color, life}.
    floaters: [],
    // Mouse position in logical coordinates, for the hover highlight and the can.
    mouse: { x: -100, y: -100, inside: false },
    // Which plot the mouse hovers, or -1.
    hoverPlot: -1,
  };
  for (const key of CROP_ORDER) state.harvest[key] = 0;

  function seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
  }

  function season() {
    return SEASONS[seasonIndex()];
  }

  function starCrop() {
    return season().star;
  }

  /** Coins a mature crop of this kind pays right now (season star pays double). */
  function sellPrice(cropKey) {
    const crop = CROPS[cropKey];
    return cropKey === starCrop() ? crop.sell * 2 : crop.sell;
  }

  function say(text, seconds = 3) {
    state.message = text;
    state.messageUntil = performance.now() / 1000 + seconds;
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.4 });
  }

  function plotRect(index) {
    const bed = Math.floor(index / PLOTS_PER_BED);
    const col = index % PLOTS_PER_BED;
    return { bed, col };
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.seeds = { ...START_SEEDS };
    for (const key of CROP_ORDER) state.harvest[key] = 0;
    state.plots = [];
    for (let i = 0; i < BEDS * PLOTS_PER_BED; i += 1) state.plots.push(emptyPlot());
    state.weather = rollWeather(random, weatherWeights());
    state.tool = 'trowel';
    state.selectedSeed = 'carrot';
    state.message = '';
    state.floaters = [];
    state.over = false;
    state.won = false;
    say('Welcome to Sunnypatch! Plant seeds, water them, harvest by Day 30.', 5);
  }

  function weatherWeights() {
    const weights = {};
    for (const [kind, def] of Object.entries(WEATHER)) weights[kind] = def.weight;
    return weights;
  }

  /** Plant the selected seed in a plot. Returns true when a seed went in. */
  function plant(index) {
    const plot = state.plots[index];
    if (!plot || plot.crop) return false;
    if (plot.weed) {
      say('Pull the weed first!');
      return false;
    }
    const key = state.selectedSeed;
    if (state.seeds[key] <= 0) {
      say(`No ${CROPS[key].name} seeds left — buy more in the seed shop!`);
      return false;
    }
    state.seeds[key] -= 1;
    plot.crop = key;
    plot.stage = 0;
    plot.growth = 0;
    plot.watered = false;
    plot.justPlanted = true;
    return true;
  }

  /** Water a plot. Returns true when the soil got wetter. */
  function water(index) {
    const plot = state.plots[index];
    if (!plot || plot.watered) return false;
    plot.watered = true;
    return true;
  }

  /** Pull a weed, squash a pest, or harvest a ripe crop. Returns a word for the sound. */
  function hand(index) {
    const plot = state.plots[index];
    if (!plot) return null;
    if (plot.weed) {
      plot.weed = false;
      say('Weed pulled. The bed can breathe again.');
      return 'weed';
    }
    if (plot.pest) {
      plot.pest = false;
      say('Pest squashed! The crop is safe.');
      return 'pest';
    }
    if (plot.crop && plot.stage >= 3) {
      const key = plot.crop;
      const price = sellPrice(key);
      state.coins += price;
      state.earned += price;
      state.harvested += 1;
      state.harvest[key] += 1;
      const { bed, col } = plotRect(index);
      floater(bed, col, `+${price}`, '#f2b13d');
      state.plots[index] = emptyPlot();
      return 'harvest';
    }
    if (plot.crop) {
      say(`${CROPS[plot.crop].name} is ${CROPS[plot.crop].stageNames[plot.stage].toLowerCase()} — not ripe yet.`);
      return null;
    }
    return null;
  }

  /** Buy one seed of a kind. Returns true when the coins covered it. */
  function buySeed(key) {
    const crop = CROPS[key];
    if (state.coins < crop.cost) {
      say(`Not enough coins for ${crop.name} seeds (${crop.cost}🪙).`);
      return false;
    }
    state.coins -= crop.cost;
    state.seeds[key] += 1;
    return true;
  }

  /** Advance one morning: crops grow, weeds and pests arrive, weather rolls. */
  function endDay() {
    if (state.over) return EVENT_NONE;
    let grew = 0;
    for (const plot of state.plots) {
      if (!plot.crop) continue;
      plot.justPlanted = false;
      if (plot.weed) continue; // a weedy bed grows nothing
      if (plot.pest && plot.stage > 0) {
        plot.stage -= 1; // pests nibble the crop back a stage
        plot.growth = Math.max(0, plot.growth - 1);
        continue;
      }
      if (plot.watered || state.weather === 'rain') {
        plot.growth += 1;
        const crop = CROPS[plot.crop];
        // Stage from watered mornings: 0 while unwatered, then 1..2, then 3 once fully grown.
        plot.stage = plot.growth >= crop.days ? 3 : Math.max(1, Math.round((plot.growth / crop.days) * 3));
        grew += 1;
      }
      plot.watered = false;
    }
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      return state.won ? EVENT_WIN : EVENT_OVER;
    }
    // A new morning: fresh weather, fresh weeds and pests.
    state.weather = rollWeather(random, weatherWeights());
    if (state.weather === 'rain') {
      for (const plot of state.plots) plot.watered = true;
      say('🌧 Rain overnight — every bed is watered!');
    } else if (grew > 0) {
      say(`Day ${state.day}: ${grew} crop${grew === 1 ? '' : 's'} grew overnight.`);
    } else {
      say(`Day ${state.day} — ${season().name}. Water your crops so they grow!`);
    }
    for (const plot of state.plots) {
      if (random.next() < WEED_CHANCE) plot.weed = true;
      if (plot.crop && !plot.pest && random.next() < PEST_CHANCE) plot.pest = true;
    }
    return EVENT_DAY;
  }

  /** Advance floaters and clear a stale message; called every frame. */
  function step(dt) {
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      state.floaters[i].life -= dt;
      if (state.floaters[i].life <= 0) state.floaters.splice(i, 1);
    }
    if (state.message && performance.now() / 1000 > state.messageUntil) state.message = '';
  }

  reset();

  return {
    state,
    reset,
    plant,
    water,
    hand,
    buySeed,
    endDay,
    step,
    season,
    seasonIndex,
    starCrop,
    sellPrice,
    say,
    floater,
  };
}
