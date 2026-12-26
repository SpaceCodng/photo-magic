// Visitor count and trending effects, using GoatCounter (no cookies, photos are never sent).
// Put your GoatCounter site code here to switch it on. Empty means nothing is counted.
const GOATCOUNTER_CODE = '';

const stats = (() => {
  const base = `https://${GOATCOUNTER_CODE}.goatcounter.com`;
  const sent = new Set();
  const queue = [];

  const send = (path) => {
    if (window.goatcounter?.count) window.goatcounter.count({ path, event: true });
    else queue.push(path);
  };

  // A path nobody has visited yet answers 404, which means zero.
  async function read(path) {
    try {
      const response = await fetch(`${base}/counter/${encodeURIComponent(path)}.json`);
      if (!response.ok) return 0;
      return Number(String((await response.json()).count).replace(/\D/g, '')) || 0;
    } catch {
      return 0;
    }
  }

  async function show() {
    const visitors = await read(location.pathname);
    if (visitors) {
      document.getElementById('visitors').textContent = `${visitors.toLocaleString()} visitors so far`;
    }
    const buttons = [...document.querySelectorAll('#effects button')];
    const counts = await Promise.all(buttons.map((b) => read(`use-${b.dataset.effect}`)));
    buttons
      .map((button, i) => ({ button, count: counts[i] }))
      .sort((x, y) => y.count - x.count)
      .forEach(({ button, count }, rank) => {
        if (count) {
          button.querySelector('small').textContent =
            `${rank === 0 ? '🔥 Trending · ' : `#${rank + 1} · `}${count.toLocaleString()} users`;
        }
        button.parentElement.append(button);
      });
  }

  return {
    start() {
      if (!GOATCOUNTER_CODE) return;
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://gc.zgo.at/count.js';
      script.dataset.goatcounter = `${base}/count`;
      script.onload = () => queue.splice(0).forEach(send);
      document.body.append(script);
      document.getElementById('privacy').hidden = false;
      show();
    },
    // Call when a visitor finishes making a GIF with an effect.
    used(effect) {
      if (!GOATCOUNTER_CODE || sent.has(effect)) return;
      sent.add(effect);
      send(`use-${effect}`);
    },
  };
})();
