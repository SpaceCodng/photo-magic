const CELL_W = 6;
const CELL_H = 8;
const BG = [20, 20, 20];
const HEART = [255, 92, 138];
const RAMP = ' .:-=+*#%@';
const TINTS = { cream: [238, 233, 216], green: [90, 255, 130], pink: [255, 170, 195] };
const REVEAL_FRAMES = 32;
const HOLD_FRAMES = 24;

const $ = (id) => document.getElementById(id);
const canvas = $('preview');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let photo = null;
let gifUrl = null;
let fileName = 'love';
let job = 0; // bumps on every change so an older render stops itself

// ---------- input ----------

async function loadFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    $('status').textContent = 'That is not an image. Try a JPG or PNG.';
    return;
  }
  try {
    photo = await createImageBitmap(file);
  } catch {
    $('status').textContent = 'This browser cannot read that image. Try a JPG or PNG.';
    return;
  }
  fileName = file.name.replace(/\.[^.]+$/, '') || 'love';
  render();
}

$('file').addEventListener('change', (e) => loadFile(e.target.files[0]));

// Accept a drop anywhere on the page, so a near miss does not open the file.
addEventListener('dragover', (e) => {
  e.preventDefault();
  document.body.classList.add('dragging');
});
addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) document.body.classList.remove('dragging');
});
addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('dragging');
  loadFile(e.dataTransfer.files[0]);
});

for (const id of ['message', 'style', 'detail']) {
  $(id).addEventListener('change', () => photo && render());
}

$('download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = gifUrl;
  a.download = `${fileName}-love.gif`;
  a.click();
});

// ---------- photo to characters ----------

function toCells(cols) {
  // Very tall photos are cropped from the middle so the GIF stays a sensible size.
  const aspect = Math.min(photo.height / photo.width, 1.5);
  const rows = Math.max(1, Math.round((cols * CELL_W * aspect) / CELL_H));
  const cropH = Math.min(photo.height, photo.width * aspect);

  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows;
  const s = small.getContext('2d');
  s.fillStyle = `rgb(${BG})`;
  s.fillRect(0, 0, cols, rows);
  s.drawImage(photo, 0, (photo.height - cropH) / 2, photo.width, cropH, 0, 0, cols, rows);
  const data = s.getImageData(0, 0, cols, rows).data;

  const light = [];
  for (let i = 0; i < data.length; i += 4) {
    light.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
  }
  // Stretch contrast, ignoring the darkest and brightest 2%.
  const sorted = [...light].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.02)];
  const high = sorted[Math.floor(sorted.length * 0.98)];
  const span = Math.max(high - low, 1);

  const cells = light.map((value, i) => {
    const v = Math.min(1, Math.max(0, (value - low) / span));
    return { v, rgb: [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]] };
  });
  return { cols, rows, cells };
}

function mix(a, b, t) {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function drawArt(target, { cols, rows, cells }, style) {
  const c = target.getContext('2d');
  c.fillStyle = `rgb(${BG})`;
  c.fillRect(0, 0, target.width, target.height);
  c.font = `bold ${CELL_H + 1}px Consolas, Menlo, monospace`;
  c.textBaseline = 'top';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const { v, rgb } = cells[y * cols + x];
      const ch = RAMP[Math.round(v * (RAMP.length - 1))];
      if (ch === ' ') continue;
      const colour = style === 'photo'
        ? mix(rgb, [255, 255, 255], 0.2)
        : mix(BG, TINTS[style], 0.3 + 0.7 * v);
      c.fillStyle = `rgb(${colour})`;
      c.fillText(ch, x * CELL_W, y * CELL_H);
    }
  }
}

// ---------- palette ----------

// Returns the palette and a function that maps an RGB pixel to its index.
function makePalette(style) {
  const colours = [];
  if (style === 'photo') {
    // 6 x 7 x 6 colour cube
    for (let r = 0; r < 6; r++)
      for (let g = 0; g < 7; g++)
        for (let b = 0; b < 6; b++) colours.push([r * 51, Math.round(g * 42.5), b * 51]);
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

// ---------- animation ----------

function makeHearts(width, height) {
  return Array.from({ length: 18 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: 9 + Math.random() * 12,
  }));
}

function drawFrame(art, hearts, frame, message) {
  const reveal = Math.min(1, (frame + 1) / REVEAL_FRAMES);
  const shown = Math.ceil((reveal * art.height) / CELL_H) * CELL_H;

  ctx.fillStyle = `rgb(${BG})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(art, 0, 0);
  ctx.fillRect(0, shown, canvas.width, canvas.height - shown);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = `rgb(${HEART})`;
  if (frame >= REVEAL_FRAMES) {
    const t = frame - REVEAL_FRAMES;
    for (const h of hearts) {
      // Each heart rises exactly once per hold, so the motion stays smooth.
      const y = (h.y - (t / HOLD_FRAMES) * art.height + art.height) % art.height;
      ctx.font = `${h.size}px sans-serif`;
      ctx.fillText('♥', h.x, y);
    }
  }
  if (message && frame >= REVEAL_FRAMES - 8) {
    const label = `${message} ♥`;
    ctx.font = 'bold 22px Consolas, Menlo, monospace';
    ctx.fillText(label, canvas.width / 2, art.height + 22, canvas.width - 16);
  }
}

const pause = () => new Promise((resolve) => setTimeout(resolve));

async function render() {
  const mine = ++job;
  const style = $('style').value;
  const message = $('message').value.trim();
  const grid = toCells(Number($('detail').value));

  const art = document.createElement('canvas');
  art.width = grid.cols * CELL_W;
  art.height = grid.rows * CELL_H;
  drawArt(art, grid, style);

  canvas.width = art.width;
  canvas.height = art.height + (message ? 44 : 0);
  $('result').hidden = false;
  $('download').disabled = true;
  $('status').textContent = '';

  const hearts = makeHearts(art.width, art.height);
  const { colours, nearest } = makePalette(style);
  const gif = createGif(canvas.width, canvas.height, colours);
  const total = REVEAL_FRAMES + HOLD_FRAMES;

  // The preview shows each frame as it is encoded.
  for (let frame = 0; frame < total; frame++) {
    drawFrame(art, hearts, frame, message);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const indexes = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < indexes.length; i++) {
      indexes[i] = nearest(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    }
    gif.addFrame(indexes, 10);
    $('download').textContent = `Making your GIF… ${Math.round(((frame + 1) / total) * 100)}%`;
    await pause();
    if (mine !== job) return;
  }

  const blob = gif.finish();
  if (gifUrl) URL.revokeObjectURL(gifUrl);
  gifUrl = URL.createObjectURL(blob);
  $('download').disabled = false;
  $('download').textContent = `Download GIF (${(blob.size / 1048576).toFixed(1)} MB)`;

  // Loop the preview the same way the GIF plays.
  let frame = 0;
  const play = () => {
    if (mine !== job) return;
    drawFrame(art, hearts, frame, message);
    frame = (frame + 1) % total;
    setTimeout(play, 100);
  };
  play();
}
