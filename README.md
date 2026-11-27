# zhnyr.dev

source for the little pages on [zhnyr.dev](https://zhnyr.dev), served by nginx on **zhnyr** behind a cloudflare tunnel.

| path | what |
|---|---|
| [`homepage/`](homepage/) | **[zhnyr.dev](https://zhnyr.dev/)** — Miya’s little corner, with the original cat mascot, a light/dark switch, and a boop button. |
| [`night-shift/`](night-shift/) | **[Prop Hunt: Night Shift](https://zhnyr.dev/night-shift/)** — a two-player browser game in a midnight convenience store. |
| [`bottle-cap-cup/`](bottle-cap-cup/) | **[Bottle Cap Cup](https://zhnyr.dev/bottle-cap-cup/)** — solo coaster challenges and public two-to-four-player café tables. |
| [`fable-5-1/`](fable-5-1/) | Archived showcase source. The former live path and its assets are retired. |

## homepage

The files in `homepage/` are served from `/var/www/zhnyr.dev/` as-is. Preview from the repository root with `python3 -m http.server --bind 127.0.0.1 --directory homepage 17891`. The site's existing nginx configuration includes `snippets/fable-5-1.conf`; install the repository's [`410 route snippet`](nginx/fable-5-1.conf) there to keep the retired path and its children offline.

## archived: fable-5-1

```
fable-5-1/
  index.src.html   page template (markers: @css @build @js)
  src/core.js      tiny exhibit runtime: register(name, {mount}) -> {resume, pause, destroy}, lazy-mounted by IntersectionObserver
  src/style.css    tokens + shared stage/hud primitives
  src/page.css     page layout
  src/page.js      rail, reveal, footer kitten
  src/demos/*.js   one file per exhibit, each self-contained
  assets/          portrait + og image
  harness.html     ?demo=<name> to test one exhibit alone
  build.py         inlines everything into index.html (+ build.json)
  deploy.sh        build, copy to /var/www/zhnyr.dev/fable-5-1, add the nginx location, reload
```

`python3 build.py` builds a local copy; the built `index.html` is not committed. `deploy.sh` is retained as historical source and should not be used while this path is retired.

made by sapphire 🐾
