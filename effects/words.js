// "I love you" glows, then the camera pulls back to show a photo made of it in many languages.
const LOVE_WORDS = [
  'I love you', 'Te amo', 'Je t’aime', 'Ich liebe dich', 'Ti amo', 'Eu te amo',
  'Ik hou van jou', 'Jag älskar dig', 'Jeg elsker dig', 'Rakastan sinua', 'Ég elska þig',
  'Kocham cię', 'Miluji tě', 'Szeretlek', 'Te iubesc', 'Volim te', 'Seni seviyorum',
  'Я тебя люблю', 'Обичам те', 'Σ’ αγαπώ', 'Mahal kita', 'Aku cinta kamu', 'Anh yêu em',
  'Nakupenda', 'Ek is lief vir jou', '我爱你', '愛してる', '사랑해', 'ฉันรักคุณ', 'أحبك',
  'אני אוהב אותך', 'मैं तुमसे प्यार करता हूँ', 'నేను నిన్ను ప్రేమిస్తున్నాను',
  'நான் உன்னை காதலிக்கிறேன்', 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു',
  'আমি তোমাকে ভালোবাসি', 'હું તને પ્રેમ કરું છું', 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ',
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
    for (let y = 0; y < big.height; y += size) {
      let x = -((y / size) % 5) * size * 2; // stagger the rows
      while (x < big.width) {
        const word = LOVE_WORDS[next++ % LOVE_WORDS.length];
        w.fillText(word, x, y);
        x += w.measureText(word).width + size * 0.35;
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

    return {
      width,
      height: height + (message ? MESSAGE_HEIGHT : 0),
      frames: 1 + ZOOM + SHINE + 1,
      // hundredths of a second
      delay: (frame) => (frame === 0 ? 120 : frame === ZOOM + SHINE + 1 ? 250 : 10),
      draw(ctx, frame) {
        ctx.fillStyle = `rgb(${BG})`;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

        if (frame === 0) {
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = 'bold 64px Georgia, serif';
          ctx.shadowColor = `rgb(${glow})`;
          ctx.shadowBlur = 24;
          ctx.fillStyle = `rgb(${glow})`;
          ctx.fillText('I love you', width / 2, height / 2, width - 40);
          ctx.restore();
          return;
        }

        // Pull back from 7x to the whole picture, easing in and out.
        const t = Math.min(1, (frame - 1) / (ZOOM - 1));
        const zoom = 7 ** (1 - t * t * (3 - 2 * t));
        const sw = big.width / zoom;
        const sh = big.height / zoom;
        const sx = (big.width - sw) / 2;
        const sy = (big.height - sh) * 0.38; // aim a little high, where faces usually are
        ctx.drawImage(art, sx, sy, sw, sh, 0, 0, width, height);

        // A soft band of light sweeps down once the whole picture is visible.
        const shine = frame - ZOOM - 1;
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

        if (message && frame > ZOOM) drawMessage(ctx, message, height);
      },
    };
  },
};
