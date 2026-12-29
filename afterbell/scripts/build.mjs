import { validate } from "./validate.mjs";
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createHash } from "node:crypto";
validate();
// Deliberate public allowlist. Neither tests nor project/server tools become web-accessible.
const root = fileURLToPath(new URL("..", import.meta.url)),
  out = path.join(root, "dist");
const groups = {
  game: [
    "fares.js",
    "express.js",
    "overtime.js",
    "fireflies.js",
    "club.js",
    "duel.js",
    "loadout.js",
    "workshop.js",
    "station.js",
    "pulse.js",
    "moths.js",
    "bestiary.js",
    "combat.js",
    "shift.js",
    "skills.js",
    "devices.js",
    "rules.js",
    "score.js",
    "rescue.js",
    "post.js",
    "protocol.js",
    "guide.js",
    "stamps.js",
  ],
  client: [
    "style.css",
    "main.js",
    "signals.js",
    "pass.js",
    "club.js",
    "tickets.js",
    "purse.js",
    "overtime.js",
    "hourglass.js",
    "board.js",
    "recap.js",
    "passenger.js",
    "paws.js",
    "gardens.js",
    "lanterns.js",
    "fireflies.js",
    "post.js",
    "dispatch.js",
    "postbag.js",
    "kiosk.js",
    "pins.js",
    "workshop.js",
    "machines.js",
    "input.js",
    "audio.js",
    "online.js",
    "models.js",
    "moths.js",
    "platform.js",
    "stage.js",
    "paper.js",
    "platform.webp",
  ],
  vendor: ["three.module.js", "three.core.js", "LICENSE"],
};
const files = new Map();
for (const [folder, list] of Object.entries(groups)) {
  for (const name of list) {
    const rel = folder + "/" + name;
    let src =
      folder === "vendor"
        ? "node_modules/three/" + (name === "LICENSE" ? "" : "build/") + name
        : rel;
    let data = await readFile(path.join(root, src));
    if (folder === "client" && name.endsWith(".js"))
      data = Buffer.from(
        data
          .toString()
          .replaceAll(
            /from (['"])three\1/g,
            'from "../vendor/three.module.js"',
          ),
      );
    files.set(rel, data);
  }
}
const h = createHash("sha256");
for (const [path, data] of files) h.update(path + "\0").update(data);
const prefix = "v-" + h.digest("hex").slice(0, 16);
await rm(out, { recursive: true, force: true });
for (const [f, b] of files) {
  const dest = path.join(out, prefix, f);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, b);
}
const html = await readFile(path.join(root, "client/index.html"), "utf8");
await writeFile(
  path.join(out, "index.html"),
  html
    .replace("./style.css", "./" + prefix + "/client/style.css")
    .replace("./game.js", "./" + prefix + "/client/main.js"),
);
console.log(prefix + " / " + files.size + " public files");
