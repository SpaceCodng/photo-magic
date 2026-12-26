// Minimal animated GIF89a encoder. No dependencies.
// Frames are palette indexes. Index 255 is reserved for "same as previous frame",
// which keeps files small because most pixels do not change between frames.
const TRANSPARENT = 255;

function createGif(width, height, palette) {
  const bytes = [];
  const byte = (...b) => bytes.push(...b);
  const word = (n) => byte(n & 255, (n >> 8) & 255);
  const text = (s) => byte(...[...s].map((c) => c.charCodeAt(0)));
  let previous = null;

  text('GIF89a');
  word(width);
  word(height);
  byte(0xf7, 0, 0); // global colour table with 256 entries
  for (let i = 0; i < 256; i++) byte(...(palette[i] || [0, 0, 0]));
  byte(0x21, 0xff, 11);
  text('NETSCAPE2.0');
  byte(3, 1, 0, 0, 0); // loop forever

  function lzw(pixels) {
    const CLEAR = 256;
    const END = 257;
    let size = 9;
    let next = 258;
    let buffer = 0;
    let bits = 0;
    let block = [];
    const table = new Map();

    const flush = () => {
      byte(block.length, ...block);
      block = [];
    };
    const emit = (code) => {
      buffer |= code << bits;
      bits += size;
      while (bits >= 8) {
        block.push(buffer & 255);
        buffer >>= 8;
        bits -= 8;
        if (block.length === 255) flush();
      }
    };

    byte(8);
    emit(CLEAR);
    let current = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
      const k = pixels[i];
      const key = (current << 8) | k;
      const code = table.get(key);
      if (code !== undefined) {
        current = code;
        continue;
      }
      emit(current);
      if (next < 4096) {
        table.set(key, next++);
        if (next > 1 << size && size < 12) size++;
      } else {
        emit(CLEAR);
        table.clear();
        next = 258;
        size = 9;
      }
      current = k;
    }
    emit(current);
    emit(END);
    if (bits > 0) block.push(buffer & 255);
    if (block.length) flush();
    byte(0);
  }

  return {
    // delay is in hundredths of a second
    addFrame(indexes, delay) {
      const out = previous
        ? indexes.map((v, i) => (v === previous[i] ? TRANSPARENT : v))
        : indexes;
      previous = indexes;
      byte(0x21, 0xf9, 4, 0x05); // keep previous frame, transparency on
      word(delay);
      byte(TRANSPARENT, 0);
      byte(0x2c);
      word(0);
      word(0);
      word(width);
      word(height);
      byte(0);
      lzw(out);
    },
    finish() {
      byte(0x3b);
      return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
    },
  };
}
