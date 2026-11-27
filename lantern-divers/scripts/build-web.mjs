// Run without privileges. Output is only an entry and its public dependency graph, never a live service directory.
import { mkdir, copyFile, readFile, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { assets } from "../server/assets.js";
const [rev, dest] = process.argv.slice(2);
if (!/^[0-9a-f]{40}$/.test(rev || "") || !dest)
  throw Error(
    "Usage: node scripts/build-web.mjs COMMIT_SHA NEW_OUTPUT_DIRECTORY",
  );
const out = resolve(dest),
  root = new URL("../", import.meta.url);
await mkdir(out, { recursive: false });
for (const [route, source] of assets) {
  if (route === "/") continue;
  if (
    !/^\/(?:[a-z0-9-]+\/)*[a-z0-9.-]+\.(?:css|js|webp)$/.test(route) ||
    route.includes("..")
  )
    throw Error("Unexpected public asset path");
  const target = join(out, "assets", route.slice(1));
  await mkdir(dirname(target), { recursive: true });
  await copyFile(new URL(source, root), target, constants.COPYFILE_EXCL);
}
const raw = await readFile(new URL(assets.get("/"), root), "utf8");
const html = raw.replace(/\b(src|href)="\.\/([^"?#]+)"/g, (old, attr, path) => {
  if (!assets.has("/" + path)) throw Error("Unlisted entry asset: " + path);
  return `${attr}="./ui/${rev}/${path}"`;
});
await writeFile(join(out, "entry.html"), html, { flag: "wx" });
console.log(`${assets.size - 1} first-party assets; browser entry ${rev}`);
