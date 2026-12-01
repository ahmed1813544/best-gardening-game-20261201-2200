// Sunnypatch Garden's plant art: every crop drawn from canvas shapes at each of
// its four growth stages, plus weeds, pests and the watering can the player holds.
// No images: the garden is drawn fresh every frame.

import { CROPS } from './config.js';

/** A leaf: an ellipse rotated around its base. */
function leaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, wid / 2, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A little stem from (x, y) up by `h`. */
function stem(ctx, x, y, h, color, width = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 3, y - h * 0.6, x, y - h);
  ctx.stroke();
}

/** A round fruit/vegetable with a highlight dot. */
function fruit(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw one crop at growth stage 0..3, rooted at (x, y) — the soil line —
 * about `size` pixels tall. `t` is seconds, for a gentle sway.
 */
export function drawCrop(ctx, cropKey, stage, x, y, size, t) {
  const crop = CROPS[cropKey];
  const sway = Math.sin(t * 1.4 + x * 0.05) * 1.5;
  ctx.save();
  ctx.translate(sway, 0);

  if (stage === 0) {
    // Seeds: three little dots tucked in the soil.
    ctx.fillStyle = '#5d3a20';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(x + dx, y - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (stage === 1) {
    // Sprout: a short stem with two baby leaves.
    stem(ctx, x, y, size * 0.28, crop.leaf, 3);
    leaf(ctx, x, y - size * 0.26, size * 0.26, size * 0.14, -0.6, crop.leaf);
    leaf(ctx, x, y - size * 0.26, size * 0.26, size * 0.14, 0.6, crop.leaf);
    ctx.restore();
    return;
  }

  if (stage === 2) {
    // Growing: a taller plant with a full set of leaves, no fruit yet.
    stem(ctx, x, y, size * 0.5, crop.leaf, 4);
    leaf(ctx, x, y - size * 0.3, size * 0.34, size * 0.18, -0.9, crop.leaf);
    leaf(ctx, x, y - size * 0.3, size * 0.34, size * 0.18, 0.9, crop.leaf);
    leaf(ctx, x, y - size * 0.42, size * 0.3, size * 0.16, -0.25, crop.leaf);
    leaf(ctx, x, y - size * 0.42, size * 0.3, size * 0.16, 0.25, crop.leaf);
    if (cropKey === 'sunflower') {
      // A sunflower grows tall even before it blooms.
      stem(ctx, x, y, size * 0.62, crop.leaf, 4);
    }
    ctx.restore();
    return;
  }

  // Stage 3: mature — the crop itself, recognisable at a glance.
  if (cropKey === 'carrot') {
    leaf(ctx, x - 8, y - 6, size * 0.42, size * 0.2, -0.7, crop.leaf);
    leaf(ctx, x + 8, y - 6, size * 0.42, size * 0.2, 0.7, crop.leaf);
    leaf(ctx, x, y - 10, size * 0.46, size * 0.2, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 2);
    ctx.quadraticCurveTo(x - 16, y + 16, x, y + 22);
    ctx.quadraticCurveTo(x + 16, y + 16, x + 13, y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d95f0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 8);
    ctx.lineTo(x + 8, y + 8);
    ctx.moveTo(x - 6, y + 15);
    ctx.lineTo(x + 6, y + 15);
    ctx.stroke();
  } else if (cropKey === 'lettuce') {
    for (const [dx, dy, r] of [[-14, -12, 15], [14, -12, 15], [0, -20, 17], [-8, -4, 14], [8, -4, 14], [0, -10, 16]]) {
      fruit(ctx, x + dx, y + dy, r, dx === 0 && dy === -10 ? crop.fruit : crop.leaf);
    }
  } else if (cropKey === 'tomato') {
    stem(ctx, x, y, size * 0.5, crop.leaf, 4);
    leaf(ctx, x, y - size * 0.3, size * 0.36, size * 0.2, -0.9, crop.leaf);
    leaf(ctx, x, y - size * 0.3, size * 0.36, size * 0.2, 0.9, crop.leaf);
    leaf(ctx, x, y - size * 0.44, size * 0.3, size * 0.16, 0, crop.leaf);
    fruit(ctx, x - 16, y - size * 0.34, 10, crop.fruit);
    fruit(ctx, x + 15, y - size * 0.26, 10, crop.fruit);
    fruit(ctx, x + 2, y - size * 0.46, 11, crop.fruit);
  } else if (cropKey === 'sunflower') {
    stem(ctx, x, y, size * 0.78, crop.leaf, 5);
    leaf(ctx, x, y - size * 0.34, size * 0.34, size * 0.18, -0.8, crop.leaf);
    leaf(ctx, x, y - size * 0.34, size * 0.34, size * 0.18, 0.8, crop.leaf);
    const fy = y - size * 0.82;
    // Petals.
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 20, fy + Math.sin(a) * 20, 11, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    fruit(ctx, x, fy, 15, '#6b4a1f');
    ctx.fillStyle = '#8a6a2f';
    for (const [dx, dy] of [[-6, -4], [5, -5], [0, 4], [-4, 6], [6, 5]]) {
      ctx.beginPath();
      ctx.arc(x + dx, fy + dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropKey === 'pumpkin') {
    leaf(ctx, x - 26, y - 8, size * 0.4, size * 0.26, -1.1, crop.leaf);
    leaf(ctx, x + 26, y - 8, size * 0.4, size * 0.26, 1.1, crop.leaf);
    leaf(ctx, x, y - 16, size * 0.36, size * 0.22, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 30, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d95f0e';
    ctx.lineWidth = 2.5;
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * 0.4, y - 2, 9, 21, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    stem(ctx, x + 4, y - 22, 10, '#2e7d32', 4);
  }
  ctx.restore();
}

/** A weed: a spiky dark tuft with a red "!" bubble above it. */
export function drawWeed(ctx, x, y, size, t) {
  const wiggle = Math.sin(t * 2 + x) * 1.5;
  ctx.save();
  ctx.translate(wiggle, 0);
  ctx.fillStyle = '#1e5c1a';
  for (const [dx, h, lean] of [[-16, 26, -0.5], [-6, 34, -0.15], [4, 30, 0.2], [15, 24, 0.55]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y);
    ctx.quadraticCurveTo(x + dx + lean * 20, y - h * 0.6, x + dx + lean * 26, y - h);
    ctx.quadraticCurveTo(x + dx + 6, y - h * 0.5, x + dx + 8, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  drawAlert(ctx, x, y - size * 0.62);
}

/** Aphids: three little dots on the leaves, with a red "!" bubble. */
export function drawPest(ctx, x, y, size, t) {
  ctx.fillStyle = '#3a2c18';
  for (let i = 0; i < 3; i += 1) {
    const px = x - 14 + i * 14 + Math.sin(t * 3 + i * 2) * 2;
    const py = y - size * 0.3 - (i % 2) * 10;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3a2c18';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px - 4, py - 4);
    ctx.lineTo(px - 8, py - 8);
    ctx.moveTo(px + 4, py - 4);
    ctx.lineTo(px + 8, py - 8);
    ctx.stroke();
  }
  drawAlert(ctx, x, y - size * 0.62);
}

/** The red "!" bubble that marks trouble in a bed. */
function drawAlert(ctx, x, y) {
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', x, y + 0.5);
}

/** The watering can, drawn at the mouse when the can is the active tool. */
export function drawWateringCan(ctx, x, y, tilted) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilted ? -0.35 : -0.1);
  // Spout.
  ctx.strokeStyle = '#5a7d9a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.lineTo(-34, -18);
  ctx.stroke();
  // Rose (the sprinkler head).
  ctx.fillStyle = '#7ba7c4';
  ctx.beginPath();
  ctx.arc(-36, -19, 7, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = '#4f8fbf';
  ctx.beginPath();
  ctx.roundRect(-16, -16, 34, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#6fb1de';
  ctx.beginPath();
  ctx.roundRect(-16, -16, 34, 10, 6);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3d6f92';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(20, -1, 12, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();
}

/** Water droplets falling from the can's spout. */
export function drawDrops(ctx, x, y, t) {
  ctx.fillStyle = '#4fa8e0';
  for (let i = 0; i < 4; i += 1) {
    const fall = ((t * 90 + i * 22) % 44);
    const dx = -34 + i * 7 + Math.sin(t * 3 + i) * 2;
    ctx.beginPath();
    ctx.ellipse(x + dx, y - 8 + fall, 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
