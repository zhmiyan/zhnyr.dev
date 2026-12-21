import { SHOP, STANDS, SOLIDS, PROPS, stockName, byId } from "./shop.js";
export function stockLedger(shelves, canvas, choose) {
  const buttons = new Map();
  for (const stand of STANDS) {
    const title = document.createElement("h3");
    title.textContent = `${stand.letter} / ${stand.name}`;
    const rack = document.createElement("div");
    rack.className = "shelf";
    shelves.append(title, rack);
    for (const p of PROPS.filter((p) => p.zone === stand.name)) {
      const b = document.createElement("button"),
        label = document.createElement("span");
      b.type = "button";
      b.dataset.prop = p.id;
      label.textContent = p.id;
      b.append(label, document.createTextNode(stockName(p)));
      b.onclick = () => choose(p.id);
      rack.append(b);
      buttons.set(p.id, b);
    }
  }
  const ctx = canvas.getContext("2d"),
    n = canvas.width,
    unit = n / (SHOP.half * 2),
    px = (v) => n / 2 + v * unit;
  return (view) => {
    for (const [id, b] of buttons) {
      b.setAttribute("aria-pressed", String(id === view.disguise));
      b.disabled = view.phase === "hunt" && view.hopIn > 0;
    }
    const p = byId(view.disguise),
      h = view.position;
    ctx.fillStyle = "#173f36";
    ctx.fillRect(0, 0, n, n);
    for (const s of SOLIDS) {
      ctx.fillStyle = s.letter ? "#739789" : "#3d625c";
      ctx.fillRect(
        px(s.x - s.w / 2),
        px(s.z - s.d / 2),
        s.w * unit,
        s.d * unit,
      );
    }
    for (const prop of PROPS) {
      ctx.beginPath();
      ctx.arc(px(prop.x), px(prop.z), prop === p ? 8 : 4, 0, Math.PI * 2);
      ctx.fillStyle = prop === p ? "#ecf398" : "#d4d4b3";
      ctx.fill();
    }
    ctx.save();
    ctx.translate(px(h.x), px(h.z));
    ctx.rotate(-h.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fillStyle = "#ffad71";
    ctx.fill();
    ctx.restore();
  };
}
