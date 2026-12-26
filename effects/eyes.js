// A close-up of the eyes in coloured characters, blinking.
EFFECTS.eyes = {
  name: 'Blinking eyes',
  style: 'photo',
  needsEyes: true,
  // eyes: two points as fractions of the photo width and height.
  build({ photo, style, message, detail, eyes }) {
    const [a, b] = eyes
      .map((p) => ({ x: p.x * photo.width, y: p.y * photo.height }))
      .sort((p, q) => p.x - q.x);
    const gap = Math.max(Math.hypot(b.x - a.x, b.y - a.y), 8);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);

    const cols = detail + 30;
    const width = cols * CELL_W;
    const rows = Math.round((width * 0.45) / CELL_H);
    const height = rows * CELL_H;
    const scale = width / (gap * 2.2);

    // The eye strip, turned so both eyes are level.
    const strip = makeCanvas(width, height);
    const s = strip.getContext('2d');
    s.fillStyle = `rgb(${BG})`;
    s.fillRect(0, 0, width, height);
    s.translate(width / 2, height / 2);
    s.scale(scale, scale);
    s.rotate(-angle);
    s.drawImage(photo, -(a.x + b.x) / 2, -(a.y + b.y) / 2);

    const rx = gap * scale * 0.32;
    const ry = gap * scale * 0.17;
    const centres = [-0.5, 0.5].map((side) => width / 2 + side * gap * scale);

    // closed: 0 is open, 1 is shut. The lid is the skin just above each eye, pulled down.
    function blink(closed) {
      const frame = makeCanvas(width, height);
      const f = frame.getContext('2d');
      f.drawImage(strip, 0, 0);
      if (closed === 0) return frame;
      for (const x of centres) {
        const top = height / 2 - ry;
        const lid = top + closed * ry * 2;
        f.save();
        f.beginPath();
        f.ellipse(x, height / 2, rx, ry, 0, 0, Math.PI * 2);
        f.clip();
        f.drawImage(strip, x - rx, top - ry * 0.3, rx * 2, ry * 0.3, x - rx, top, rx * 2, lid - top);
        f.strokeStyle = '#1c0f0c';
        f.lineWidth = Math.max(3, ry * 0.22);
        f.beginPath();
        f.moveTo(x - rx, lid - ry * 0.45);
        f.quadraticCurveTo(x, lid + ry * 0.25, x + rx, lid - ry * 0.45);
        f.stroke();
        f.restore();
      }
      return frame;
    }

    let range;
    const art = [0, 0.55, 1].map((closed) => {
      const small = makeCanvas(cols, rows);
      small.getContext('2d').drawImage(blink(closed), 0, 0, cols, rows);
      const grid = readCells(small, range);
      range = grid.range;
      return drawArt(grid, style, true);
    });

    // 0 open, 1 half, 2 shut. Starts shut, opens, then blinks twice.
    const timeline = '222210000000000012100000000000121012100000'.split('').map(Number);

    return {
      width,
      height: height + (message ? MESSAGE_HEIGHT : 0),
      frames: timeline.length,
      draw(ctx, frame) {
        ctx.fillStyle = `rgb(${BG})`;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.drawImage(art[timeline[frame]], 0, 0);
        if (message) drawMessage(ctx, message, height);
      },
    };
  },
};
