const $ = (id) => document.getElementById(id);
const canvas = $('preview');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

let effectId = null; // null while the cards are showing
let photo = null;
let gifUrl = null;
let fileName = 'love';
let job = 0; // bumps on every change so an older render stops itself
let playing = null; // the finished animation and the frame on screen
let hovering = false; // the preview pauses while the pointer is on it

// ---------- choosing an effect ----------

for (const [id, effect] of Object.entries(EFFECTS)) {
  const card = document.createElement('button');
  card.type = 'button';
  card.dataset.effect = id;
  const demo = document.createElement('canvas');
  demo.setAttribute('aria-hidden', 'true');
  const name = document.createElement('span');
  name.textContent = effect.name;
  card.append(demo, name, document.createElement('small'));
  card.addEventListener('click', () => {
    location.hash = id;
  });
  $('effects').append(card);
  playDemo(demo, effect);
}

// The address holds the chosen effect, so Back works and an effect can be linked to.
function openFromAddress() {
  const id = location.hash.slice(1);
  effectId = Object.hasOwn(EFFECTS, id) ? id : null;
  job++; // stop whatever was playing
  document.body.classList.toggle('editing', Boolean(effectId));
  $('workspace').hidden = !effectId;
  $('back').hidden = !effectId;
  $('status').textContent = '';
  for (const card of $('effects').children) {
    card.setAttribute('aria-pressed', card.dataset.effect === effectId);
  }
  if (!effectId) return;
  $('style').value = EFFECTS[effectId].style;
  scrollTo(0, 0);
  if (photo) render();
}
addEventListener('hashchange', openFromAddress);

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
  $('drop').classList.add('small');
  $('drop-title').textContent = 'Change photo';
  $('controls').hidden = false;
  if (effectId) render();
  else $('status').textContent = 'Photo added. Now pick an effect.';
}

$('file').addEventListener('change', (e) => {
  loadFile(e.target.files[0]);
  e.target.value = ''; // so choosing the same photo again still counts
});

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
    style,
    message: $('message').value.trim(),
    detail: Number($('detail').value),
  });

  playing = null;
  hideTip();
  $('hint').textContent = animation.hint || '';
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
    gif.addFrame(indexes, animation.delay?.(frame) ?? 10);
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
    if (hovering) {
      setTimeout(play, 100);
      return;
    }
    animation.draw(ctx, frame);
    playing = { animation, frame };
    const wait = (animation.delay?.(frame) ?? 10) * 10;
    frame = (frame + 1) % animation.frames;
    setTimeout(play, wait);
  };
  play();
}

// ---------- naming the word under the pointer ----------

function showTip(e) {
  hovering = true;
  const tip = $('tip');
  const box = canvas.getBoundingClientRect();
  const x = e.clientX - box.left;
  const y = e.clientY - box.top;
  const found = playing?.animation.wordAt?.(
    (x * canvas.width) / box.width,
    (y * canvas.height) / box.height,
    playing.frame,
  );
  tip.hidden = !found;
  if (!found) return;
  const phrase = document.createElement('strong');
  phrase.textContent = found.word;
  phrase.dir = 'auto';
  tip.replaceChildren(phrase, found.language);
  // Keep the label inside the picture.
  const left = Math.min(Math.max(x - tip.offsetWidth / 2, 0), box.width - tip.offsetWidth);
  const above = y - tip.offsetHeight - 14;
  tip.style.left = `${left}px`;
  tip.style.top = `${above < 0 ? y + 18 : above}px`;
}

canvas.addEventListener('pointermove', showTip);
canvas.addEventListener('pointerdown', showTip);
canvas.addEventListener('pointerleave', (e) => {
  // A finger lifting also "leaves"; keep the label up until a tap elsewhere.
  if (e.pointerType === 'mouse') hideTip();
});
addEventListener('pointerdown', (e) => e.target !== canvas && hideTip());

function hideTip() {
  hovering = false;
  $('tip').hidden = true;
}

openFromAddress();
stats.start();
