const $ = (id) => document.getElementById(id);
const canvas = $('preview');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let effectId = 'portrait';
let photo = null;
let eyes = null;
let nextEye = 0;
let gifUrl = null;
let fileName = 'love';
let job = 0; // bumps on every change so an older render stops itself

// ---------- choosing an effect ----------

for (const [id, effect] of Object.entries(EFFECTS)) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.effect = id;
  button.append(effect.name, document.createElement('small'));
  button.setAttribute('aria-pressed', id === effectId);
  button.addEventListener('click', () => {
    effectId = id;
    for (const other of $('effects').children) {
      other.setAttribute('aria-pressed', other === button);
    }
    $('style').value = effect.style;
    update();
  });
  $('effects').append(button);
}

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
  // A starting guess for a face in the middle; the visitor can correct it.
  eyes = [{ x: 0.38, y: 0.42 }, { x: 0.62, y: 0.42 }];
  nextEye = 0;
  update();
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

// ---------- marking the eyes ----------

function drawPicker() {
  const picker = $('picker');
  picker.width = Math.min(photo.width, 720);
  picker.height = Math.round((picker.width * photo.height) / photo.width);
  const p = picker.getContext('2d');
  p.drawImage(photo, 0, 0, picker.width, picker.height);
  p.strokeStyle = `rgb(${HEART})`;
  p.lineWidth = Math.max(3, picker.width / 150);
  for (const eye of eyes) {
    p.beginPath();
    p.arc(eye.x * picker.width, eye.y * picker.height, picker.width / 30, 0, Math.PI * 2);
    p.stroke();
  }
}

$('picker').addEventListener('click', (e) => {
  const box = e.target.getBoundingClientRect();
  eyes[nextEye] = {
    x: (e.clientX - box.left) / box.width,
    y: (e.clientY - box.top) / box.height,
  };
  nextEye = 1 - nextEye;
  update();
});

function update() {
  if (!photo) return;
  const needsEyes = Boolean(EFFECTS[effectId].needsEyes);
  $('eyes').hidden = !needsEyes;
  if (needsEyes) drawPicker();
  render();
}

// ---------- animation and GIF ----------

$('download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = gifUrl;
  a.download = `${fileName}-love.gif`;
  a.click();
});

const pause = () => new Promise((resolve) => setTimeout(resolve));

async function render() {
  const mine = ++job;
  const id = effectId;
  const style = $('style').value;
  const animation = EFFECTS[id].build({
    photo,
    eyes,
    style,
    message: $('message').value.trim(),
    detail: Number($('detail').value),
  });

  canvas.width = animation.width;
  canvas.height = animation.height;
  $('result').hidden = false;
  $('download').disabled = true;
  $('status').textContent = '';

  const samples = [0.35, 0.7, 1].map((part) => {
    animation.draw(ctx, Math.ceil(animation.frames * part) - 1);
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  });
  const { colours, nearest } = makePalette(style, samples);
  const gif = createGif(canvas.width, canvas.height, colours);

  // The preview shows each frame as it is encoded.
  for (let frame = 0; frame < animation.frames; frame++) {
    animation.draw(ctx, frame);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const indexes = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < indexes.length; i++) {
      indexes[i] = nearest(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
    }
    gif.addFrame(indexes, 10);
    const percent = Math.round(((frame + 1) / animation.frames) * 100);
    $('download').textContent = `Making your GIF… ${percent}%`;
    await pause();
    if (mine !== job) return;
  }

  const blob = gif.finish();
  if (gifUrl) URL.revokeObjectURL(gifUrl);
  gifUrl = URL.createObjectURL(blob);
  $('download').disabled = false;
  $('download').textContent = `Download GIF (${(blob.size / 1048576).toFixed(1)} MB)`;
  stats.used(id);

  // Loop the preview the same way the GIF plays.
  let frame = 0;
  const play = () => {
    if (mine !== job) return;
    animation.draw(ctx, frame);
    frame = (frame + 1) % animation.frames;
    setTimeout(play, 100);
  };
  play();
}

stats.start();
