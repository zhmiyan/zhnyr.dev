import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { makeApp } from "./app.js";
const port = Number(process.env.PORT || 17951),
  file = process.env.SAVE_DB || ".local/voyages.sqlite";
mkdirSync(dirname(file), { recursive: true });
const app = makeApp({
  file,
  origin: new URL(process.env.PUBLIC_ORIGIN || `http://127.0.0.1:${port}`)
    .origin,
  prefix: process.env.COOKIE_PATH || "/",
});
app.http.listen(port, "127.0.0.1", () =>
  console.info(`Lantern Divers on loopback:${port}`),
);
for (const s of ["SIGINT", "SIGTERM"]) process.once(s, () => app.stop());
