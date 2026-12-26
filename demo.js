// The moving demo on each effect card. Every effect gets one automatically,
// made live from the drawing below, so there are no demo files to keep up to date.

// To use a real photo instead, return an image of one you have permission to publish.
function drawDemoPhoto() {
  const canvas = makeCanvas(600, 800);
  const c = canvas.getContext('2d');
  const shape = (fill, path) => {
    c.fillStyle = fill;
    c.beginPath();
    path();
    c.fill();
  };
  const oval = (fill, x, y, rx, ry, turn = 0) =>
    shape(fill, () => c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2));
  const glow = (x, y, r, from, to) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    return g;
  };

  c.fillStyle = glow(420, 220, 700, '#4a4460', '#15131c');
  c.fillRect(0, 0, 600, 800);

  // Hair behind the head and over the shoulders
  shape('#2a1a18', () => {
    c.moveTo(300, 90);
    c.bezierCurveTo(90, 80, 105, 330, 95, 470);
    c.bezierCurveTo(85, 600, 60, 660, 100, 740);
    c.lineTo(500, 740);
    c.bezierCurveTo(540, 660, 515, 600, 505, 470);
    c.bezierCurveTo(495, 330, 510, 80, 300, 90);
  });

  // Neck, shoulders and top
  shape('#b9805f', () => c.rect(245, 500, 110, 150));
  shape(glow(300, 700, 330, '#d2506e', '#6d1f38'), () => {
    c.moveTo(40, 800);
    c.bezierCurveTo(60, 660, 180, 640, 245, 620);
    c.quadraticCurveTo(300, 690, 355, 620);
    c.bezierCurveTo(420, 640, 540, 660, 560, 800);
  });

  // Face, lit from the upper right
  shape(glow(345, 300, 330, '#ffdcc0', '#a86a4c'), () => {
    c.moveTo(300, 165);
    c.bezierCurveTo(420, 165, 435, 290, 425, 380);
    c.bezierCurveTo(415, 480, 350, 550, 300, 552);
    c.bezierCurveTo(250, 550, 185, 480, 175, 380);
    c.bezierCurveTo(165, 290, 180, 165, 300, 165);
  });
  oval('rgba(230, 110, 100, .25)', 222, 420, 38, 26);
  oval('rgba(230, 110, 100, .25)', 378, 420, 38, 26);

  // Fringe
  shape('#38231f', () => {
    c.moveTo(335, 120);
    c.bezierCurveTo(200, 120, 160, 240, 165, 400);
    c.bezierCurveTo(190, 300, 250, 240, 335, 190);
    c.bezierCurveTo(400, 240, 425, 300, 436, 400);
    c.bezierCurveTo(450, 240, 420, 120, 335, 120);
  });

  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    const x = 300 + side * 62;
    // Eye
    oval('#fdf6ee', x, 352, 32, 16);
    oval('#4a2c1c', x, 351, 15, 15);
    oval('#0d0706', x, 351, 7, 7);
    oval('#ffffff', x + 5, 346, 4, 4);
    c.strokeStyle = '#1c0f0d';
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(x - 34, 352);
    c.quadraticCurveTo(x, 322, x + 34, 352);
    c.stroke();
    // Brow
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(x - side * 34, 312);
    c.quadraticCurveTo(x + side * 8, 290, x + side * 42, 308);
    c.stroke();
    // Earring
    oval('#ffe9b0', 300 + side * 134, 448, 9, 12);
  }

  // Nose
  c.strokeStyle = 'rgba(120, 65, 45, .7)';
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(306, 372);
  c.quadraticCurveTo(278, 428, 304, 434);
  c.stroke();

  // Smile
  shape('#b8324c', () => {
    c.moveTo(248, 470);
    c.quadraticCurveTo(280, 460, 300, 468);
    c.quadraticCurveTo(320, 460, 352, 470);
    c.quadraticCurveTo(300, 530, 248, 470);
  });
  shape('#fff4ea', () => {
    c.moveTo(262, 474);
    c.quadraticCurveTo(300, 480, 338, 474);
    c.quadraticCurveTo(300, 502, 262, 474);
  });
  return canvas;
}

let demoPhoto = null;

// Plays an effect's demo in a canvas, only while that canvas is on screen.
function playDemo(canvas, effect) {
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let animation = null;
  let frame = 0;
  let timer = null;

  const step = () => {
    animation.draw(ctx, frame);
    const wait = (animation.delay?.(frame) ?? 10) * 10;
    frame = (frame + 1) % animation.frames;
    timer = setTimeout(step, wait);
  };

  new IntersectionObserver((entries) => {
    const visible = entries[entries.length - 1].isIntersecting;
    clearTimeout(timer);
    if (!visible) return;
    if (!animation) {
      demoPhoto ??= drawDemoPhoto();
      animation = effect.build({ photo: demoPhoto, style: effect.style, message: '', detail: 80 });
      canvas.width = animation.width;
      canvas.height = animation.height;
    }
    if (still) animation.draw(ctx, animation.frames - 1);
    else step();
  }).observe(canvas);
}
