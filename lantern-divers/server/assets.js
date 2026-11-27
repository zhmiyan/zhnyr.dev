// The same first-party static surface is served in development and copied into immutable browser releases.
export const assets = new Map([
  ["/", "client/index.html"],
  ["/style.css", "client/style.css"],
  ["/dive.css", "client/dive.css"],
  ["/logbook.js", "client/logbook.js"],
  ["/look.js", "client/look.js"],
  ["/harbor.webp", "client/harbor.webp"],
  ["/quality.js", "client/quality.js"],
  ...["main", "hud", "input", "scene", "scenery", "models"].map((m) => [
    `/${m}.js`,
    `client/${m}.js`,
  ]),
  ["/shared/world.js", "shared/world.js"],
  ["/content/tideglass.js", "content/tideglass.js"],
  ["/vendor/three.module.js", "node_modules/three/build/three.module.js"],
  ["/vendor/three.core.js", "node_modules/three/build/three.core.js"],
]);
