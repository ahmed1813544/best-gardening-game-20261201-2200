// Sunnypatch Garden — every tuning number, crop and colour in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

/** The simulation's fixed step, in seconds. */
export const STEP = 1 / 60;

/** A season lasts this many days; three seasons make one game. */
export const DAYS_PER_SEASON = 10;
export const TOTAL_DAYS = 30;

/** Coins needed by the end of day 30 to win the season. */
export const GOAL_COINS = 500;

export const START_COINS = 40;

/** Beds: rows of plots the player plants in. */
export const BEDS = 4;
export const PLOTS_PER_BED = 4;
export const PLOT = { width: 200, height: 108, gapX: 20, gapY: 16 };
export const GARDEN = { x: 56, y: 132 };

/** Chances rolled each morning when a new day dawns. */
export const WEED_CHANCE = 0.14;
export const PEST_CHANCE = 0.12;

/** Weather rolled each morning: rain waters every bed for free. */
export const WEATHER = {
  sunny: { weight: 0.55, label: 'Sunny', icon: '☀' },
  cloudy: { weight: 0.28, label: 'Cloudy', icon: '⛅' },
  rain: { weight: 0.17, label: 'Rainy', icon: '🌧' },
};

export const SEASONS = [
  { name: 'Spring', color: '#7ec850', light: '#e8f7dd', star: 'lettuce' },
  { name: 'Summer', color: '#f2b13d', light: '#fdf3d7', star: 'tomato' },
  { name: 'Autumn', color: '#e07b39', light: '#fdeeda', star: 'pumpkin' },
];

/**
 * Crops, in seed-shop order. days: mornings of watering needed to reach maturity.
 * A crop only grows on a morning after a day it was watered (rain counts).
 * sell: coins a mature crop pays; the season's star crop pays double.
 * stageNames: what the plant looks like at growth 0..3.
 */
export const CROPS = {
  carrot: {
    name: 'Carrot', emoji: '🥕', days: 2, cost: 3, sell: 8,
    leaf: '#3f9e3a', fruit: '#ff7a1a',
    stageNames: ['Seeds', 'Sprout', 'Leafy tops', 'Ready!'],
    blurb: 'Quick and steady.',
  },
  lettuce: {
    name: 'Lettuce', emoji: '🥬', days: 2, cost: 4, sell: 10,
    leaf: '#69b84f', fruit: '#a8d94e',
    stageNames: ['Seeds', 'Sprout', 'Leafy head', 'Ready!'],
    blurb: 'Spring star crop.',
  },
  tomato: {
    name: 'Tomato', emoji: '🍅', days: 3, cost: 6, sell: 16,
    leaf: '#2f8f3a', fruit: '#e5382a',
    stageNames: ['Seeds', 'Sprout', 'Vine & buds', 'Ready!'],
    blurb: 'Summer star crop.',
  },
  sunflower: {
    name: 'Sunflower', emoji: '🌻', days: 4, cost: 8, sell: 22,
    leaf: '#3d8b37', fruit: '#ffc93c',
    stageNames: ['Seeds', 'Sprout', 'Tall stalk', 'Ready!'],
    blurb: 'Tall and cheerful.',
  },
  pumpkin: {
    name: 'Pumpkin', emoji: '🎃', days: 5, cost: 12, sell: 35,
    leaf: '#2e7d32', fruit: '#ff8c1a',
    stageNames: ['Seeds', 'Sprout', 'Big leaves', 'Ready!'],
    blurb: 'Slow, but worth a fortune in Autumn.',
  },
};

/** Seed-shop order (keys of CROPS). */
export const CROP_ORDER = ['carrot', 'lettuce', 'tomato', 'sunflower', 'pumpkin'];

/** How many seeds the player starts with. */
export const START_SEEDS = { carrot: 4, lettuce: 3, tomato: 2, sunflower: 2, pumpkin: 1 };

/** Tools, in sidebar order. */
export const TOOLS = {
  trowel: { name: 'Trowel', icon: '🪏', key: 'T', hint: 'Click a plot to plant the selected seed.' },
  water: { name: 'Watering can', icon: '🚿', key: 'W', hint: 'Click a plot to water it. Watered crops grow overnight.' },
  hand: { name: 'Hand', icon: '✋', key: 'H', hint: 'Click a ripe crop to harvest, a weed to pull, a pest to squash.' },
};
export const TOOL_ORDER = ['trowel', 'water', 'hand'];

export const PALETTE = {
  skyTop: '#bfe8ff',
  skyBottom: '#eafbe7',
  grass: '#8fd06a',
  grassDark: '#79bd58',
  soil: '#8a5a33',
  soilDark: '#6f4525',
  soilWet: '#5d3a20',
  bedEdge: '#a9713f',
  panel: '#fffdf5',
  panelEdge: '#d8c9a3',
  text: '#3a2c18',
  muted: '#8a7a5c',
  gold: '#f2b13d',
  green: '#3f9e3a',
  red: '#d94f3d',
  blue: '#3d8fd1',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'sunnypatch-garden.best';
