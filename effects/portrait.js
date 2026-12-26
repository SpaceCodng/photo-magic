// The photo types itself out, then hearts float over it.
EFFECTS.portrait = {
  name: 'Typing portrait',
  style: 'cream',
  build({ photo, style, message, detail }) {
    const REVEAL = 32;
    const HOLD = 24;

    // Very tall photos are cropped from the middle so the GIF stays a sensible size.
    const aspect = Math.min(photo.height / photo.width, 1.5);
    const rows = Math.max(1, Math.round((detail * CELL_W * aspect) / CELL_H));
    const cropH = Math.min(photo.height, photo.width * aspect);
    const small = makeCanvas(detail, rows);
    const s = small.getContext('2d');
    s.fillStyle = `rgb(${BG})`;
    s.fillRect(0, 0, detail, rows);
    s.drawImage(photo, 0, (photo.height - cropH) / 2, photo.width, cropH, 0, 0, detail, rows);
    const art = drawArt(readCells(small), style);

    const hearts = Array.from({ length: 18 }, () => ({
      x: Math.random() * art.width,
      y: Math.random() * art.height,
      size: 9 + Math.random() * 12,
    }));

    return {
      width: art.width,
      height: art.height + (message ? MESSAGE_HEIGHT : 0),
      frames: REVEAL + HOLD,
      draw(ctx, frame) {
        const reveal = Math.min(1, (frame + 1) / REVEAL);
        const shown = Math.ceil((reveal * art.height) / CELL_H) * CELL_H;
        ctx.fillStyle = `rgb(${BG})`;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.drawImage(art, 0, 0);
        ctx.fillRect(0, shown, ctx.canvas.width, ctx.canvas.height - shown);

        if (frame >= REVEAL) {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = `rgb(${HEART})`;
          for (const h of hearts) {
            // Each heart rises exactly once per hold, so the motion stays smooth.
            const y = (h.y - ((frame - REVEAL) / HOLD) * art.height + art.height) % art.height;
            ctx.font = `${h.size}px sans-serif`;
            ctx.fillText('♥', h.x, y);
          }
        }
        if (message && frame >= REVEAL - 8) drawMessage(ctx, message, art.height);
      },
    };
  },
};
