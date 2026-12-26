// Drawing helpers shared by every effect. Each file in effects/ adds itself to EFFECTS.
const EFFECTS = {};

const CELL_W = 6;
const CELL_H = 8;
const BG = [20, 20, 20];
const HEART = [255, 92, 138];
const RAMP = ' .:-=+*#%@';
const TINTS = { cream: [238, 233, 216], green: [90, 255, 130], pink: [255, 170, 195], gold: [255, 214, 150] };
const MESSAGE_HEIGHT = 44;

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// Reads a canvas with one pixel per character into brightness and colour.
// range is [darkest, brightest]; pass the same one to keep frames consistent.
function readCells(small, range) {
  const { width: cols, height: rows } = small;
  const data = small.getContext('2d').getImageData(0, 0, cols, rows).data;
  const light = [];
  for (let i = 0; i < data.length; i += 4) {
    light.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  }
  if (!range) {
    // Stretch contrast, ignoring the darkest and brightest 2%.
    const sorted = [...light].sort((a, b) => a - b);
    range = [sorted[Math.floor(sorted.length * 0.02)], sorted[Math.floor(sorted.length * 0.98)]];
  }
  const span = Math.max(range[1] - range[0], 1);
  const cells = light.map((value, i) => ({
    v: Math.min(1, Math.max(0, (value - range[0]) / span)),
    rgb: [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]],
  }));
  return { cols, rows, cells, range };
}

// solid fills each cell behind its character, for a denser mosaic look.
function drawArt({ cols, rows, cells }, style, solid = false) {
  const art = makeCanvas(cols * CELL_W, rows * CELL_H);
  const c = art.getContext('2d');
  c.fillStyle = `rgb(${BG})`;
  c.fillRect(0, 0, art.width, art.height);
  c.font = `bold ${CELL_H + 1}px Consolas, Menlo, monospace`;
  c.textBaseline = 'top';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const { v, rgb } = cells[y * cols + x];
      const colour = style === 'photo'
        ? mix(rgb, [255, 255, 255], 0.2)
        : mix(BG, TINTS[style], 0.3 + 0.7 * v);
      if (solid) {
        c.fillStyle = `rgb(${mix(colour, BG, 0.45)})`;
        c.fillRect(x * CELL_W, y * CELL_H, CELL_W, CELL_H);
      }
      const ch = RAMP[Math.round(v * (RAMP.length - 1))];
      if (ch === ' ') continue;
      c.fillStyle = `rgb(${colour})`;
      c.fillText(ch, x * CELL_W, y * CELL_H);
    }
  }
  return art;
}

function drawMessage(ctx, message, top) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgb(${HEART})`;
  ctx.font = 'bold 22px Consolas, Menlo, monospace';
  ctx.fillText(`${message} ♥`, ctx.canvas.width / 2, top + 22, ctx.canvas.width - 16);
}

// The most common colours in some sample frames, so photo colours stay true.
function commonColours(samples, limit) {
  const buckets = new Map();
  for (const data of samples) {
    for (let i = 0; i < data.length; i += 4) {
      const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
      let bucket = buckets.get(key);
      if (!bucket) buckets.set(key, (bucket = [0, 0, 0, 0]));
      bucket[0] += data[i];
      bucket[1] += data[i + 1];
      bucket[2] += data[i + 2];
      bucket[3]++;
    }
  }
  return [...buckets.values()]
    .sort((a, b) => b[3] - a[3])
    .slice(0, limit)
    .map(([r, g, b, n]) => [Math.round(r / n), Math.round(g / n), Math.round(b / n)]);
}

// Returns the palette and a function that maps an RGB pixel to its index.
function makePalette(style, samples) {
  const colours = [];
  if (style === 'photo') {
    colours.push(BG, ...commonColours(samples, 251));
  } else {
    for (let i = 0; i < 40; i++) colours.push(mix(BG, TINTS[style], i / 39));
  }
  for (let i = 0; i <= 2; i++) colours.push(mix(BG, HEART, i / 2));

  const cache = new Map();
  const nearest = (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    let best = cache.get(key);
    if (best !== undefined) return best;
    let distance = Infinity;
    colours.forEach(([pr, pg, pb], i) => {
      const d = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    cache.set(key, best);
    return best;
  };
  return { colours, nearest };
}
