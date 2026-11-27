import { makeServer } from "./app.js";
const port = Number(process.env.PORT || 17941);
const app = await makeServer({
  origin: new URL(process.env.PUBLIC_ORIGIN || `http://127.0.0.1:${port}`)
    .origin,
});
app.http.listen(port, "127.0.0.1", () =>
  console.info(`Bottle Cap Cup on loopback:${port}`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => app.stop());
