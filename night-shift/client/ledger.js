import { SHOP, SHOPS, stockName } from "./shop.js";

// Same plan at three scales: lobby stamp, corner radar and enlarged floor view.
function plan(canvas, shop, view) {
  const ctx = canvas.getContext("2d"),
    n = canvas.width,
    unit = n / (SHOP.half * 2),
    px = (v) => n / 2 + v * unit;
  const dot = (x, y, r, color) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  };
  ctx.fillStyle =
    shop.id === "lantern"
      ? "#502732"
      : shop.id === "polar"
        ? "#113856"
        : "#123934";
  ctx.fillRect(0, 0, n, n);
  for (const s of shop.solids) {
    ctx.fillStyle = s.stack ? "#e49752" : s.letter ? "#91b6a8" : "#ffffff36";
    ctx.fillRect(px(s.x - s.w / 2), px(s.z - s.d / 2), s.w * unit, s.d * unit);
  }
  if (view) {
    const h = view.position;
    ctx.save();
    ctx.translate(px(h.x), px(h.z));
    ctx.rotate(-h.yaw);
    const fov = view.zoom ? 0.35 : 0.69;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, n, -Math.PI / 2 - fov, -Math.PI / 2 + fov);
    ctx.closePath();
    ctx.fillStyle = "#ffb36940";
    ctx.fill();
    // High-contrast ears, jacket and nose remain readable in the small radar.
    for (const side of [-1, 1]) dot(side * 14, 10, 10, "#ff833f");
    dot(0, 0, 21, "#331b26");
    dot(0, 0, 17, "#ff853b");
    dot(0, -15, 8, "#fff0c8");
    for (const side of [-1, 1]) dot(side * 8, -6, 3, "#32172c");
    ctx.restore();
  }
  for (const p of shop.props) {
    const x = px(p.x),
      y = px(p.z),
      self = p.id === view?.disguise;
    if (view?.aim === p.id || view?.shot === p.id) dot(x, y, 22, "#ff5e46");
    if (view?.bluff === p.id) dot(x, y, 20, "#ffd869");
    dot(x, y, self ? 17 : 12, "#122c34");
    dot(x, y, self ? 13 : 7, self ? "#baff66" : "#fff1c7");
  }
}
export function mapPicker(container, caption) {
  let selected = SHOPS[0];
  const buttons = SHOPS.map((shop) => {
    const b = document.createElement("button"),
      canvas = document.createElement("canvas");
    canvas.width = canvas.height = 440;
    canvas.setAttribute("aria-hidden", "true");
    plan(canvas, shop);
    b.dataset.map = shop.id;
    b.append(canvas, shop.name);
    container.append(b);
    b.onclick = () => {
      selected = shop;
      for (const other of buttons)
        other.setAttribute("aria-pressed", String(other === b));
      caption.textContent = shop.description;
    };
    return b;
  });
  buttons[0].click();
  return () => selected;
}
export function stockLedger(shelves, canvas, choose) {
  const buttons = new Map();
  let current,
    prior = "";
  function build(shop) {
    current = shop;
    buttons.clear();
    shelves.replaceChildren();
    for (const s of shop.stands) {
      const rack = document.createElement("div"),
        title = document.createElement("h3");
      rack.className = "shelf";
      title.textContent = s.name;
      rack.append(title);
      shelves.append(rack);
      for (const p of shop.props.filter((p) => p.zone === s.name)) {
        const b = document.createElement("button"),
          icon = document.createElement("span");
        b.type = "button";
        b.dataset.prop = p.id;
        b.title = `${p.id} · ${stockName(p)} · ${s.name}`;
        b.setAttribute("aria-label", b.title);
        icon.className = `pack ${p.kind}${p.flavor ? " alt" : ""}`;
        b.append(icon, p.id);
        b.onclick = () => choose(p.id);
        rack.append(b);
        buttons.set(p.id, b);
      }
    }
  }
  return (view, shop, faking) => {
    if (shop !== current) build(shop);
    const { position: h, aim, shot, disguise, bluff, zoom } = view;
    const key = [
      shop.id,
      aim,
      shot,
      disguise,
      bluff,
      h.x,
      h.z,
      h.yaw,
      zoom,
    ].join(":");
    if (key !== prior) {
      plan(canvas, shop, view);
      prior = key;
    }
    const cooling =
      view.phase === "hunt" && (faking ? view.bluffIn : view.hopIn) > 0;
    for (const [id, b] of buttons) {
      const pressed = String(id === disguise);
      if (b.getAttribute("aria-pressed") !== pressed)
        b.setAttribute("aria-pressed", pressed);
      if (b.disabled !== cooling) b.disabled = cooling;
      b.classList.toggle("targeted", aim === id);
      b.classList.toggle("bait", bluff === id);
    }
    shelves.classList.toggle("faking", faking);
  };
}
