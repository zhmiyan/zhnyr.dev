import * as T from "./vendor/three.module.js";
import { SHOP } from "./shop.js";

// Signage is printed at load time, not rasterized every frame.
function print(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function sign(text, bg, fg = "#fff5d8", width = 640) {
  return new T.MeshBasicMaterial({
    map: print(width, 128, (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = fg;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "900 84px system-ui,sans-serif";
      c.fillText(text, w / 2, h / 2, w - 28);
    }),
  });
}

// One tile bake, including contact shadows and pools of cooler/window light.
export function tileFloor(shop) {
  const [tileA, tileB] =
    shop.id === "lantern"
      ? ["#b27352", "#cc8d60"]
      : shop.id === "polar"
        ? ["#8fb6c5", "#b6d3da"]
        : ["#d2c4aa", "#e7dcc6"];
  const map = print(1536, 1536, (c, w, h) => {
    const tile = w / 16,
      ratio = w / (2 * SHOP.half);
    c.fillStyle = "#878689";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        c.fillStyle = (i + j) % 2 ? tileA : tileB;
        c.fillRect(i * tile + 1, j * tile + 1, tile - 2, tile - 2);
        c.fillStyle = "#ffffff65";
        c.fillRect(i * tile + 1, j * tile + 1, tile - 2, 1.5);
      }
    const glow = c.createLinearGradient(0, 0, 0, h);
    for (const [s, col] of [
      [0, "#6ce5ffc0"],
      [0.3, "#89cfd82a"],
      [0.55, "#ffdf8e25"],
      [0.84, "#68669150"],
      [1, "#474ba68a"],
    ])
      glow.addColorStop(s, col);
    c.fillStyle = glow;
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(ratio, ratio);
    for (const s of shop.solids) {
      for (const [blur, shade] of [
        [66, "#271a2ab0"],
        [17, "#37182cd2"],
      ]) {
        c.shadowColor = shade;
        c.shadowBlur = blur;
        c.fillStyle = "#4a3c46";
        c.fillRect(s.x - s.w / 2, s.z - s.d / 2, s.w, s.d);
      }
    }
    c.restore();
    c.save();
    c.filter = "blur(14px)";
    c.fillStyle = "#fffff181";
    for (const x of [3.5, 6.6, 9.4, 12.5])
      for (const y of [1, 6.5, 12])
        c.fillRect(x * tile, y * tile, tile * 0.26, tile * 3.1);
    c.restore();
  });
  return new T.MeshPhongMaterial({ map, shininess: 42, specular: 0x37302b });
}

export async function stockArt() {
  const loader = new T.TextureLoader();
  const load = async (name) => {
    const t = await loader.loadAsync(
      new URL(`art/${name}.webp`, import.meta.url).href,
    );
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const [snacks, drinks, night, standard, alternate, ads] = await Promise.all(
    ["pantry", "chilled", "rain", "labels", "flavors", "ads"].map(load),
  );
  function crop(t, i, cols, rows = 1) {
    const map = t.clone();
    // Inset the crop so neighboring panels do not bleed into the mipmaps.
    map.repeat.set(0.98 / cols, 0.98 / rows);
    map.offset.set(
      ((i % cols) + 0.01) / cols,
      1 - (Math.floor(i / cols) + 0.99) / rows,
    );
    map.needsUpdate = true;
    return map;
  }
  const front = (map) => new T.MeshBasicMaterial({ map });
  function packMaterials(packs) {
    const labels = {};
    for (const [i, kind] of ["noodles", "milk", "tea", "soda"].entries()) {
      const map = crop(packs, i, 2, 2);
      if (kind !== "milk") {
        // Repeat the illustration three times around round packs, not across a seam.
        const { image } = packs,
          side = image.width / 2;
        const wrap = print(768, 256, (g) => {
          for (let j = 0; j < 3; j++)
            g.drawImage(
              image,
              (i % 2) * side + 4,
              Math.floor(i / 2) * side + 4,
              side - 8,
              side - 8,
              j * 256,
              0,
              256,
              256,
            );
        });
        labels[kind] = new T.MeshPhongMaterial({
          map: wrap,
          shininess: 25,
          specular: 0x38312b,
        });
      } else labels[kind] = new T.MeshLambertMaterial({ map });
    }
    return labels;
  }
  return {
    snacks: front(snacks),
    drinks: front(drinks),
    night: front(night),
    labels: packMaterials(standard),
    flavors: packMaterials(alternate),
    posters: [0, 1, 2].map((i) => front(crop(ads, i, 3))),
  };
}
