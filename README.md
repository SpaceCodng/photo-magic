# Photo to Love GIF

Drag a photo onto the page and get an animated GIF: the picture types itself out
in text characters, then hearts float over it with your message underneath.

Everything runs in the browser. Photos are not uploaded anywhere.

## Run it

```
python -m http.server 8765
```

Then open http://localhost:8765. Opening `index.html` directly also works.

## Effects

The home view shows a card with a moving demo for each effect. A new effect gets its
card and demo automatically. `#portrait` in the address opens that effect directly.

- **Typing portrait**: the photo types itself out, then hearts float over it.
- **Love in many languages**: the view pulls back to show the photo, made of "I love you"
  in many languages. Hover or tap a word on the page to see its language. (A
  downloaded GIF cannot do this.)

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | The page |
| `app.js` | Photo input, effect choice, preview and download |
| `core.js` | Character drawing and colours shared by effects |
| `effects/` | One file per effect. Add a script tag in `index.html` for a new one |
| `demo.js` | The moving demo on each effect card, made live from a drawn face |
| `gif.js` | Writes the animated GIF |
| `stats.js` | Visitor count and trending effects |

## Visitor count and trending

Off until `GOATCOUNTER_CODE` in `stats.js` is set.

1. Make a free account at https://www.goatcounter.com and choose a site code.
2. In the site settings, turn on "Allow adding visitor counts on your website".
3. Put the code in `stats.js`.

Counts can be up to four hours behind.

## Put it online

It is a static site, so GitHub Pages, Netlify or Firebase Hosting can serve the
folder as it is. No build step.
