import { makeDepot } from "./depot.js";
const { http, stop } = makeDepot({
  origin: process.env.PUBLIC_ORIGIN || "https://zhnyr.dev",
});
http.listen(Number(process.env.PORT) || 17961, "127.0.0.1");
process.once("SIGTERM", () => stop());
process.once("SIGINT", () => stop());
