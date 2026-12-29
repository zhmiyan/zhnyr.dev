# A Little Higher

[Watch the browser film](https://zhnyr.dev/high-water/) · [Download the 24 fps master](https://zhnyr.dev/high-water/a-little-higher.mp4)

A speculative 2:06 animated short on a Philippine island. In 2027, Lina's mother marks her height in pencil. The same doorframe bears witness to 2050, 2100 and 2200. The geography, people and future are imagined, not a climate projection. The globe is a painting, not a satellite or data map.

Press Play film to start with sound. Tap the picture to bring the controls back. Space pauses, left/right seek five seconds, M mutes and F toggles browser fullscreen when supported. In portrait the camera follows the characters and the captions sit beneath the picture. Landscape shows the complete wide composition. The reduced-motion setting holds the camera and reduces movement inside shots, retaining the cuts and text. There is no spoken narration.

## How it moves

- `src/tide.cpp` owns the edit, dates and dissolves. `lens.h` defines camera and motion fields, including a limited rotation projected onto the visible hemisphere. `gate.h` rasterizes the moving paintings directly in Wasm. `currents.h` evaluates the rain, stars, fish, birds, light and other particles at absolute film time. No WebGL, plug-in, server or streaming video is needed to play it.
- `src/film.js` composites silhouettes, lighting and typography in Canvas 2D. `src/watch.js` follows the score clock and adapts rendering resolution under load. The 24 fps video uses the same WebAssembly and compositor at fixed resolution; real-time frame rate depends on hardware. It is a moving illustration, not frame-by-frame character animation.
- `art/` contains the original generated paintings (GPT Image 2), cropped and compressed for this film, and local Cormorant Garamond and IBM Plex Mono with their OFL notices. `score.py` synthesizes the original score and sound effects from oscillators, noise and room responses. No recordings or external music are loaded.

## Build and check

Tested on Linux with Node 24 and Python 3.13. From this directory, in a fresh Python environment with pip:

```sh
python -m pip install -r requirements.txt
npm ci
npx playwright install chromium --only-shell
python build.py --score
node test/clock.cjs
node test/render.cjs
node test/export.cjs
python test/listen.py
node test/watch.cjs
node test/showing.cjs
python video.py
python compact.py
```

`compile.py` uses Zig's bundled Clang (`ziglang` from the Python environment) with the freestanding wasm32 target. `build.py` reuses the audio unless `--score` is specified. The optional `CHROMIUM_EXECUTABLE_PATH` selects an installed Chromium executable. The browser tests accept an optional URL; without one they exercise the local HTML. The showing runs for the entire film. Video encoding can take several minutes on a small CPU. `compact.py` creates the smaller, two-pass Discord edition in `build/` from the master, not from the browser screen.

Publish **only** `dist/index.html`, `dist/preview.jpg` and `dist/a-little-higher.mp4` in `/high-water/`. The HTML also opens offline, with the WebAssembly module, paintings, fonts, score and player embedded. Its optional download link still points to the online master. Keep this a standalone film, separate from the game shelf.
