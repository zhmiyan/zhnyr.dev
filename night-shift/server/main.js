import { makeServer } from "./app.js";
const port = Number(process.env.PORT || 17931);
const origin = new URL(process.env.PUBLIC_ORIGIN || `http://127.0.0.1:${port}`)
  .origin;
const app = makeServer({ origin });
app.http.listen(port, "127.0.0.1", () =>
  process.stdout.write(`Night Shift listening on loopback:${port}\n`),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () => app.stop());
