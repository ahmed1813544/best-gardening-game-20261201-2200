// Sunnypatch Garden's renderer: one canvas, painted every frame. It draws the
// sky and garden, the top HUD with the season calendar, the beds with their
// crops, the sidebar (tools, seed shop, harvest basket) and the screens
// (title, pause, win, season over). It also owns the hit-testing geometry,
// so main.js asks it where a click landed.

import {
  BEDS, CROPS, CROP_ORDER, DAYS_PER_SEASON, FIELD, GARDEN, GOAL_COINS, PALETTE,
  PLOT, PLOTS_PER_BED, SEASONS, TOOLS, TOOL_ORDER, TOTAL_DAYS, WEATHER,
} from './config.js';
import { drawCrop, drawDrops, drawPest, drawWateringCan, drawWeed } from './plants.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

// ---- geometry (logical 1280x800) ----
const HUD = { x: 16, y: 10, w: 1248, h: 44 };
const CAL = { x: 26, y: 62, w: 1228, h: 54 };
const SIDEBAR = { x: 940, y: 132, w: 316, h: 480 };
const BOTTOM = { y: 640 };
const END_DAY = { x: 1064, y: 700, w: 192, h: 56 };
const PAUSE_BTN = { x: 940, y: 700, w: 112, h: 56 };
const SOUND_BTN = { x: 816, y: 700, w: 112, h: 56 };

function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  return {
    x: GARDEN.x + col * (PLOT.width + PLOT.gapX),
    y: GARDEN.y + bed * (PLOT.height + PLOT.gapY),
    w: PLOT.width,
    h: PLOT.height,
  };
}

function toolRect(i) {
  return { x: SIDEBAR.x + 12 + i * 102, y: SIDEBAR.y + 34, w: 92, h: 64 };
}

function seedRowRect(i) {
  return { x: SIDEBAR.x + 12, y: SIDEBAR.y + 152 + i * 44, w: SIDEBAR.w - 24, h: 40 };
}

function seedBuyRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 44, y: row.y + 5, w: 36, h: 30 };
}

function inRect(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function panel(x, y, w, h, fill = PALETTE.panel, edge = PALETTE.panelEdge) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
  }

  function text(str, x, y, size, color = PALETTE.text, weight = '600', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawSky(state, t) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    if (state.weather === 'rain') {
      grad.addColorStop(0, '#a8bdd0');
      grad.addColorStop(1, '#cfdfe8');
    } else {
      grad.addColorStop(0, PALETTE.skyTop);
      grad.addColorStop(1, PALETTE.skyBottom);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun (hidden behind rain clouds).
    if (state.weather !== 'rain') {
      ctx.fillStyle = state.weather === 'cloudy' ? 'rgba(255, 236, 150, 0.75)' : '#ffdf5e';
      ctx.beginPath();
      ctx.arc(1210, 30, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((t * 6 + i * 340) % 1500) - 120;
      const cy = 30 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 5, 38, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 112, FIELD.width, FIELD.height - 112);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 60; i += 1) {
      const gx = (i * 97) % FIELD.width;
      const gy = 130 + ((i * 53) % 620);
      ctx.beginPath();
      ctx.ellipse(gx, gy, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Picket fence along the back of the garden.
    ctx.fillStyle = '#f5ead2';
    ctx.fillRect(40, 108, 900, 8);
    for (let x = 48; x < 930; x += 34) {
      ctx.beginPath();
      ctx.roundRect(x, 84, 16, 30, 4);
      ctx.fill();
    }
    // Rain streaks.
    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(120,160,200,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 50; i += 1) {
        const rx = (i * 61 + t * 320) % FIELD.width;
        const ry = (i * 97 + t * 620) % FIELD.height;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 20);
        ctx.stroke();
      }
    }
  }

  function drawHud(state, best) {
    panel(HUD.x, HUD.y, HUD.w, HUD.h);
    text('☀️ Sunnypatch Garden', HUD.x + 16, HUD.y + 23, 22, PALETTE.text, '800');
    const season = state.seasonName;
    text(`Day ${state.day} of ${TOTAL_DAYS}  •  ${season}`, 380, HUD.y + 23, 19, PALETTE.text, '700', 'left');
    const weather = WEATHER[state.weather];
    text(`${weather.icon} ${weather.label}`, 640, HUD.y + 23, 19, PALETTE.text, '700');
    // Coins and the goal bar.
    text(`🪙 ${state.coins}`, 900, HUD.y + 23, 21, '#8a6a00', '800');
    const barX = 1000;
    const barW = 160;
    ctx.fillStyle = '#e8ddc0';
    ctx.beginPath();
    ctx.roundRect(barX, HUD.y + 12, barW, 20, 10);
    ctx.fill();
    const fillW = Math.min(1, state.coins / GOAL_COINS) * barW;
    ctx.fillStyle = state.coins >= GOAL_COINS ? PALETTE.green : PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(barX, HUD.y + 12, Math.max(20, fillW), 20, 10);
    ctx.fill();
    text(`Goal ${GOAL_COINS}🪙`, barX + barW + 10, HUD.y + 23, 15, PALETTE.muted, '700');
  }

  function drawCalendar(state) {
    panel(CAL.x, CAL.y, CAL.w, CAL.h, 'rgba(255,253,245,0.92)');
    text('Season', CAL.x + 10, CAL.y + 19, 14, PALETTE.muted, '700');
    const cellW = 34;
    const gap = 3;
    const startX = CAL.x + 66;
    for (let d = 1; d <= TOTAL_DAYS; d += 1) {
      const seasonIdx = Math.min(SEASONS.length - 1, Math.floor((d - 1) / DAYS_PER_SEASON));
      const x = startX + (d - 1) * (cellW + gap);
      const y = CAL.y + 7;
      ctx.fillStyle = d < state.day ? SEASONS[seasonIdx].color : SEASONS[seasonIdx].light;
      ctx.beginPath();
      ctx.roundRect(x, y, cellW, 24, 5);
      ctx.fill();
      if (d === state.day) {
        ctx.strokeStyle = '#8a6a00';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x - 1, y - 1, cellW + 2, 26, 6);
        ctx.stroke();
      }
      text(String(d), x + cellW / 2, y + 12.5, 13, d < state.day ? '#fff' : PALETTE.text, d === state.day ? '800' : '600', 'center');
    }
    // Season labels under the day bands.
    text('🌱 Spring', startX + 5 * (cellW + gap) - cellW / 2, CAL.y + 45, 11, SEASONS[0].color, '800', 'center');
    text('☀️ Summer', startX + 15 * (cellW + gap) - cellW / 2, CAL.y + 45, 11, SEASONS[1].color, '800', 'center');
    text('🍂 Autumn', startX + 25 * (cellW + gap) - cellW / 2, CAL.y + 45, 11, SEASONS[2].color, '800', 'center');
  }

  function drawBeds(state, t) {
    for (let i = 0; i < state.plots.length; i += 1) {
      const rect = plotRect(i);
      const plot = state.plots[i];
      // Bed edge, then soil.
      ctx.fillStyle = PALETTE.bedEdge;
      ctx.beginPath();
      ctx.roundRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 12);
      ctx.fill();
      ctx.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soil;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 9);
      ctx.fill();
      // Soil furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 3;
      for (let f = 1; f <= 3; f += 1) {
        const fy = rect.y + (f * rect.h) / 4;
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, fy);
        ctx.lineTo(rect.x + rect.w - 10, fy);
        ctx.stroke();
      }
      const cx = rect.x + rect.w / 2;
      const soilY = rect.y + rect.h - 14;
      if (plot.watered) {
        // Water sheen: blue droplets on the soil.
        ctx.fillStyle = 'rgba(79,168,224,0.85)';
        for (const [dx, dy] of [[-70, -70], [60, -60], [-30, -30], [70, -20], [-60, 10]]) {
          ctx.beginPath();
          ctx.ellipse(cx + dx, rect.y + rect.h / 2 + dy * 0.4, 4, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (plot.crop) drawCrop(ctx, plot.crop, plot.stage, cx, soilY, 64, t);
      if (plot.weed) drawWeed(ctx, cx - 40, soilY, 64, t);
      if (plot.pest && plot.crop) drawPest(ctx, cx + 30, soilY, 64, t);
      // Growth dots: how far along this crop is.
      if (plot.crop && plot.stage < 3) {
        const crop = CROPS[plot.crop];
        const dots = crop.days;
        for (let d = 0; d < dots; d += 1) {
          ctx.fillStyle = d < plot.growth ? PALETTE.green : 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.arc(rect.x + 16 + d * 14, rect.y + 12, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!plot.watered) text('💧', rect.x + rect.w - 22, rect.y + 13, 14, '#fff', '700', 'center');
      }
      if (plot.crop && plot.stage >= 3) {
        text('READY!', rect.x + rect.w / 2, rect.y + 12, 13, '#ffe9a8', '800', 'center');
      }
      // Hover highlight.
      if (state.hoverPlot === i) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 11);
        ctx.stroke();
      }
    }
  }

  function drawSidebar(state) {
    panel(SIDEBAR.x, SIDEBAR.y, SIDEBAR.w, SIDEBAR.h);
    text('Tools  (T / W / H)', SIDEBAR.x + 14, SIDEBAR.y + 20, 16, PALETTE.text, '800');
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      const key = TOOL_ORDER[i];
      const rect = toolRect(i);
      const active = state.tool === key;
      ctx.fillStyle = active ? '#ffe9a8' : '#f3ecd7';
      ctx.strokeStyle = active ? PALETTE.gold : PALETTE.panelEdge;
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 9);
      ctx.fill();
      ctx.stroke();
      text(TOOLS[key].icon, rect.x + rect.w / 2, rect.y + 22, 26, PALETTE.text, '700', 'center');
      text(TOOLS[key].name, rect.x + rect.w / 2, rect.y + 50, 12, PALETTE.text, '700', 'center');
    }
    // The watering can, big, in hand.
    text('🚿 In hand: ' + TOOLS[state.tool].name, SIDEBAR.x + 14, SIDEBAR.y + 116, 14, PALETTE.muted, '700');

    // Seed shop.
    text('🌱 Seed shop — click + to buy', SIDEBAR.x + 14, SIDEBAR.y + 138, 15, PALETTE.text, '800');
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const key = CROP_ORDER[i];
      const crop = CROPS[key];
      const row = seedRowRect(i);
      const selected = state.selectedSeed === key;
      ctx.fillStyle = selected ? '#e3f2d5' : '#faf6ea';
      ctx.strokeStyle = selected ? PALETTE.green : '#e5dcc0';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(row.x, row.y, row.w, row.h, 8);
      ctx.fill();
      ctx.stroke();
      text(crop.emoji, row.x + 20, row.y + 21, 20, PALETTE.text, '700', 'center');
      text(crop.name, row.x + 38, row.y + 14, 15, PALETTE.text, '700');
      text(`${crop.cost}🪙 · ${crop.days}d · sells ${crop.sell}🪙${key === state.starCrop ? ' ★2×' : ''}`, row.x + 38, row.y + 29, 11, PALETTE.muted, '600');
      text(`×${state.seeds[key]}`, row.x + row.w - 56, row.y + 21, 16, state.seeds[key] > 0 ? PALETTE.text : PALETTE.red, '800', 'center');
      const buy = seedBuyRect(i);
      ctx.fillStyle = state.coins >= crop.cost ? PALETTE.green : '#c9bda0';
      ctx.beginPath();
      ctx.roundRect(buy.x, buy.y, buy.w, buy.h, 7);
      ctx.fill();
      text('+', buy.x + buy.w / 2, buy.y + 16, 20, '#fff', '800', 'center');
    }

    // Harvest basket.
    const hy = SIDEBAR.y + 388;
    text('🧺 Harvest basket', SIDEBAR.x + 14, hy, 15, PALETTE.text, '800');
    const parts = [];
    for (const key of CROP_ORDER) {
      if (state.harvest[key] > 0) parts.push(`${CROPS[key].emoji}×${state.harvest[key]}`);
    }
    text(parts.length > 0 ? parts.join('  ') : 'Nothing harvested yet.', SIDEBAR.x + 14, hy + 24, 15, parts.length > 0 ? PALETTE.text : PALETTE.muted, '700');
    text(`Total harvested: ${state.harvested}  •  Earned: ${state.earned}🪙`, SIDEBAR.x + 14, hy + 48, 13, PALETTE.muted, '600');
    const star = CROPS[state.starCrop];
    text(`⭐ ${state.seasonName} star: ${star.name} pays ${star.sell * 2}🪙!`, SIDEBAR.x + 14, hy + 72, 14, '#8a6a00', '800');
  }

  function drawBottom(state) {
    // Message banner.
    panel(16, BOTTOM.y, 1248, 44, 'rgba(255,253,245,0.95)');
    const msg = state.message || hintFor(state);
    text(msg, 640, BOTTOM.y + 23, 16, PALETTE.text, '700', 'center');
    // Hint line.
    text(hintFor(state), 24, BOTTOM.y + 78, 14, '#5c4a2a', '600');
    text('1–5 seeds · T/W/H tools · N end day · P pause · M sound', 24, BOTTOM.y + 102, 13, PALETTE.muted, '600');
    // Buttons.
    button(SOUND_BTN, state.muted ? '🔇 Muted' : '🔊 Sound', 16);
    button(PAUSE_BTN, '⏸ Pause', 16);
    button(END_DAY, '⏭ End Day (N)', 19, true);
  }

  function button(rect, label, size, primary = false) {
    ctx.fillStyle = primary ? PALETTE.green : '#f3ecd7';
    ctx.strokeStyle = primary ? '#2f7d32' : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fill();
    ctx.stroke();
    text(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, size, primary ? '#fff' : PALETTE.text, '800', 'center');
  }

  function hintFor(state) {
    if (state.tool === 'water') return 'Watering can ready — click a dry bed to water it.';
    if (state.tool === 'hand') return 'Hand ready — click ripe crops to harvest, weeds to pull, pests to squash.';
    const crop = CROPS[state.selectedSeed];
    return `Trowel ready — planting ${crop.name} ${crop.emoji} (click a free bed).`;
  }

  function drawCanAtMouse(state, t) {
    if (!state.mouse.inside || state.screen !== SCREEN_PLAY) return;
    const { x, y } = state.mouse;
    if (state.tool === 'water') {
      drawWateringCan(ctx, x - 8, y - 26, true);
      drawDrops(ctx, x - 8, y - 26, t);
    } else if (state.tool === 'trowel') {
      text('🪏', x, y - 18, 26, PALETTE.text, '700', 'center');
    }
  }

  function drawFloaters(state) {
    for (const f of state.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      const rect = plotRect(f.x * PLOTS_PER_BED + f.y);
      text(f.text, rect.x + rect.w / 2, rect.y + 20 - (1.4 - f.life) * 30, 22, f.color, '800', 'center');
      ctx.globalAlpha = 1;
    }
  }

  function dim() {
    ctx.fillStyle = 'rgba(30,45,25,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawTitle(state, best) {
    dim();
    panel(340, 150, 600, 470);
    text('☀️ Sunnypatch Garden', 640, 210, 44, PALETTE.text, '800', 'center');
    text('Grow a garden, beat the season!', 640, 258, 20, PALETTE.muted, '700', 'center');
    const lines = [
      '🪏 Plant seeds in the beds — 5 crops, each on its own schedule.',
      '🚿 Water every bed, every day — watered crops grow overnight.',
      '🌧 Rain waters for free. Weeds and aphids need a quick hand.',
      '🧺 Harvest ripe crops for coins. Reach 500🪙 by Day 30 to win!',
      '⭐ Each season has a star crop that pays double.',
    ];
    lines.forEach((line, i) => text(line, 640, 310 + i * 34, 17, PALETTE.text, '600', 'center'));
    text('Press Space or click to start', 640, 520, 22, PALETTE.green, '800', 'center');
    if (best > 0) text(`Best season: ${best}🪙 earned`, 640, 556, 15, PALETTE.muted, '700', 'center');
    text('1–5 pick seeds · T trowel · W water · H hand · N end day', 640, 590, 14, PALETTE.muted, '600', 'center');
  }

  function drawPaused() {
    dim();
    panel(440, 300, 400, 150);
    text('⏸ Paused', 640, 350, 36, PALETTE.text, '800', 'center');
    text('Press P or click to keep gardening', 640, 398, 17, PALETTE.muted, '700', 'center');
  }

  function drawEnd(state, best, won) {
    dim();
    panel(340, 170, 600, 430);
    if (won) {
      text('🎉 Harvest Festival!', 640, 225, 40, PALETTE.green, '800', 'center');
      text('You grew a fortune — the season is yours!', 640, 272, 19, PALETTE.text, '700', 'center');
    } else {
      text('🍂 Season over', 640, 225, 40, PALETTE.text, '800', 'center');
      text(`The goal was ${GOAL_COINS}🪙 — you finished with ${state.coins}🪙.`, 640, 272, 19, PALETTE.text, '700', 'center');
    }
    text(`🪙 Coins: ${state.coins}   •   🧺 Harvested: ${state.harvested}   •   💰 Earned: ${state.earned}🪙`, 640, 330, 19, PALETTE.text, '700', 'center');
    const stars = CROP_ORDER.filter((k) => state.harvest[k] > 0).map((k) => `${CROPS[k].emoji}×${state.harvest[k]}`).join('  ');
    text(stars || 'No harvest this season — try again!', 640, 372, 18, PALETTE.muted, '700', 'center');
    if (state.earned > best) text('🏆 New best season!', 640, 414, 20, '#8a6a00', '800', 'center');
    text('Press Space to play again', 640, 470, 20, PALETTE.green, '800', 'center');
    text('Tip: plant pumpkins early — they pay double in Autumn.', 640, 540, 15, PALETTE.muted, '600', 'center');
  }

  function draw(state, screen, best, time) {
    fit();
    const t = time / 1000;
    drawSky(state, t);
    drawHud(state, best);
    drawCalendar(state);
    drawBeds(state, t);
    drawSidebar(state);
    drawBottom(state);
    drawFloaters(state);
    drawCanAtMouse(state, t);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawEnd(state, best, false);
    else if (screen === SCREEN_WIN) drawEnd(state, best, true);
  }

  // ---- hit-testing: where did a click land? ----
  function plotAt(x, y) {
    for (let i = 0; i < BEDS * PLOTS_PER_BED; i += 1) {
      if (inRect(plotRect(i), x, y)) return i;
    }
    return -1;
  }

  function hitTest(x, y) {
    const plot = plotAt(x, y);
    if (plot >= 0) return { kind: 'plot', index: plot };
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      if (inRect(toolRect(i), x, y)) return { kind: 'tool', index: i };
    }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (inRect(seedBuyRect(i), x, y)) return { kind: 'buy', index: i };
      if (inRect(seedRowRect(i), x, y)) return { kind: 'seed', index: i };
    }
    if (inRect(END_DAY, x, y)) return { kind: 'endDay' };
    if (inRect(PAUSE_BTN, x, y)) return { kind: 'pause' };
    if (inRect(SOUND_BTN, x, y)) return { kind: 'sound' };
    return { kind: 'none' };
  }

  return { draw, hitTest, plotAt, plotRect };
}
