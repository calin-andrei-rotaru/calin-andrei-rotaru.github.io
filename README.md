# calin-andrei-rotaru.github.io

My personal site: my story, drawn with one line as you scroll, recordings of my projects, and small working pieces to try.

Plain HTML, CSS and JavaScript. No framework, no build step, no trackers. The page itself is about 110 KB; the project recordings (about 2.5 MB in total) load only when you reach them.

To run it, open `index.html` or start `python -m http.server`.

- The opening is one canvas in `script.js`. A single line writes my name and draws every stop.
- `media/` holds recordings of the real apps on sample data. RetroVault shows a simulated library, and game artwork belongs to its owners. Support Assistant replays the AI reply from its own README screenshot. Headroom is a tour of its real screenshots, and its sound demo runs in the browser with the app’s own presets and filter settings.
- With reduced motion turned on, nothing moves by itself and the opening becomes one finished drawing for each stop.

The font is [Archivo](https://github.com/Omnibus-Type/Archivo), under the SIL Open Font License (`fonts/OFL.txt`), cut down to the letters the page needs.
