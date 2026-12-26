// The camera pulls back to show a photo made of "I love you" in many languages.
const LOVE_WORDS = [
  ['I love you', 'English'],
  ['Te amo', 'Spanish'],
  ['Je t’aime', 'French'],
  ['Ich liebe dich', 'German'],
  ['Ti amo', 'Italian'],
  ['Eu te amo', 'Portuguese'],
  ['Ik hou van jou', 'Dutch'],
  ['Jag älskar dig', 'Swedish'],
  ['Jeg elsker dig', 'Danish'],
  ['Rakastan sinua', 'Finnish'],
  ['Ég elska þig', 'Icelandic'],
  ['Kocham cię', 'Polish'],
  ['Miluji tě', 'Czech'],
  ['Szeretlek', 'Hungarian'],
  ['Te iubesc', 'Romanian'],
  ['Volim te', 'Croatian'],
  ['Seni seviyorum', 'Turkish'],
  ['Я тебя люблю', 'Russian'],
  ['Обичам те', 'Bulgarian'],
  ['Σ’ αγαπώ', 'Greek'],
  ['Mahal kita', 'Filipino'],
  ['Aku cinta kamu', 'Indonesian'],
  ['Anh yêu em', 'Vietnamese'],
  ['Nakupenda', 'Swahili'],
  ['Ek is lief vir jou', 'Afrikaans'],
  ['我爱你', 'Chinese'],
  ['愛してる', 'Japanese'],
  ['사랑해', 'Korean'],
  ['ฉันรักคุณ', 'Thai'],
  ['أحبك', 'Arabic'],
  ['אני אוהב אותך', 'Hebrew'],
  ['मैं तुमसे प्यार करता हूँ', 'Hindi'],
  ['నేను నిన్ను ప్రేమిస్తున్నాను', 'Telugu'],
  ['நான் உன்னை காதலிக்கிறேன்', 'Tamil'],
  ['ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', 'Kannada'],
  ['ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', 'Malayalam'],
  ['আমি তোমাকে ভালোবাসি', 'Bengali'],
  ['હું તને પ્રેમ કરું છું', 'Gujarati'],
  ['ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', 'Punjabi'],
];

EFFECTS.words = {
  name: 'Love in many languages',
  style: 'gold',
  build({ photo, style, message, detail }) {
    const ZOOM = 30;
    const SHINE = 8;
    const width = 420;
    const height = Math.round(width * Math.min(photo.height / photo.width, 1.5));

    // Drawn three times larger than the GIF so the words stay sharp when zoomed in.
    const big = makeCanvas(width * 3, height * 3);
    const cropH = Math.min(photo.height, (photo.width * big.height) / big.width);
    const drawPhoto = (c) => c.drawImage(photo, 0, (photo.height - cropH) / 2, photo.width, cropH,
      0, 0, big.width, big.height);

    // The photo in the chosen colour.
    const coloured = makeCanvas(big.width, big.height);
    const p = coloured.getContext('2d');
    p.fillStyle = `rgb(${BG})`;
    p.fillRect(0, 0, big.width, big.height);
    p.filter = style === 'photo' ? 'brightness(1.25)' : 'grayscale(1) contrast(1.25) brightness(1.15)';
    drawPhoto(p);
    p.filter = 'none';
    if (style !== 'photo') {
      p.globalCompositeOperation = 'multiply';
      p.fillStyle = `rgb(${TINTS[style]})`;
      p.fillRect(0, 0, big.width, big.height);
    }

    // Rows of words, then the photo shows through the letters only.
    const words = makeCanvas(big.width, big.height);
    const w = words.getContext('2d');
    const size = Math.round(1700 / detail);
    w.font = `bold ${size}px Georgia, serif`;
    w.textBaseline = 'top';
    w.fillStyle = '#fff';
    let next = 0;
    const placed = []; // where each phrase sits, for hovering
    for (let y = 0; y < big.height; y += size) {
      let x = -((y / size) % 5) * size * 2; // stagger the rows
      while (x < big.width) {
        const [word, language] = LOVE_WORDS[next++ % LOVE_WORDS.length];
        const length = w.measureText(word).width;
        w.fillText(word, x, y);
        placed.push({ x, y, length, word, language });
        x += length + size * 0.35;
      }
    }
    w.globalCompositeOperation = 'source-in';
    w.drawImage(coloured, 0, 0);

    const art = makeCanvas(big.width, big.height);
    const a = art.getContext('2d');
    a.fillStyle = `rgb(${BG})`;
    a.fillRect(0, 0, big.width, big.height);
    a.globalAlpha = 0.3; // a faint copy behind the words keeps faces readable
    a.drawImage(coloured, 0, 0);
    a.globalAlpha = 1;
    a.drawImage(words, 0, 0);

    const glow = style === 'photo' ? [255, 224, 178] : TINTS[style];

    // The part of the big picture shown in a frame: from 7x zoom out to all of it.
    function view(frame) {
      const t = Math.min(1, frame / (ZOOM - 1));
      const zoom = 7 ** (1 - t * t * (3 - 2 * t));
      const sw = big.width / zoom;
      const sh = big.height / zoom;
      // Aim a little high, where faces usually are.
      return { sx: (big.width - sw) / 2, sy: (big.height - sh) * 0.38, sw, sh };
    }

    return {
      width,
      height: height + (message ? MESSAGE_HEIGHT : 0),
      frames: ZOOM + SHINE + 1,
      // hundredths of a second
      delay: (frame) => (frame === ZOOM + SHINE ? 250 : 10),
      hint: 'Hover or tap a word to see its language.',
      // The phrase under a point of the preview, or null.
      wordAt(px, py, frame) {
        if (px < 0 || py < 0 || px >= width || py >= height) return null;
        const { sx, sy, sw, sh } = view(frame);
        const x = sx + (px / width) * sw;
        const y = sy + (py / height) * sh;
        return placed.find((p) => x >= p.x && x < p.x + p.length && y >= p.y && y < p.y + size) || null;
      },
      draw(ctx, frame) {
        ctx.fillStyle = `rgb(${BG})`;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        const { sx, sy, sw, sh } = view(frame);
        ctx.drawImage(art, sx, sy, sw, sh, 0, 0, width, height);

        // A soft band of light sweeps down once the whole picture is visible.
        const shine = frame - ZOOM;
        if (shine >= 0 && shine < SHINE) {
          const y = ((shine + 0.5) / SHINE) * height;
          const light = ctx.createLinearGradient(0, y - 60, 0, y + 60);
          light.addColorStop(0, `rgba(${glow}, 0)`);
          light.addColorStop(0.5, `rgba(${glow}, 0.3)`);
          light.addColorStop(1, `rgba(${glow}, 0)`);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = light;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }

        if (message && frame >= ZOOM) drawMessage(ctx, message, height);
      },
    };
  },
};
