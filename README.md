# Photo to Love GIF

Drag a photo onto the page and get an animated GIF: the picture types itself out
in text characters, then hearts float over it with your message underneath.

Everything runs in the browser. Photos are not uploaded anywhere.

## Run it

```
python -m http.server 8765
```

Then open http://localhost:8765. Opening `index.html` directly also works.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `style.css` | The page |
| `app.js` | Turns the photo into characters and animates them |
| `gif.js` | Writes the animated GIF |

## Put it online

It is a static site, so GitHub Pages, Netlify or Firebase Hosting can serve the
folder as it is. No build step.
