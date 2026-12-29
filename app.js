{
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const KEY = "sood-list";
let list = [];
try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) list = s; } catch {}
const unit = x => x.qty === 1 ? x.unit.replace(/s$/, "") : x.unit;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} };
const lang = { hi: false }, english = new WeakMap();
try { lang.hi = localStorage.getItem("sood-lang") === "hi"; } catch {}
const t = s => lang.hi && HINDI[s] || s;
const say = t => { $("msg").textContent = t; };

// List
function update() {
  save();
  $("count").textContent = list.length;
  for (const b of document.querySelectorAll("[data-item]")) b.setAttribute("aria-pressed", list.some(x => x.name === b.dataset.item));
  $("lines").replaceChildren(...list.map((x, i) => {
    const q = el("input", { type: "number", min: 1, step: 1, value: x.qty, inputMode: "numeric" });
    q.setAttribute("aria-label", "Quantity of " + x.name);
    const u = el("small", { textContent: unit(x) });
    q.onchange = () => { x.qty = Math.max(1, Math.round(+q.value) || 1); q.value = x.qty; u.textContent = unit(x); save(); };
    const r = el("button", { type: "button", textContent: "×" });
    r.setAttribute("aria-label", "Remove " + x.name);
    r.onclick = () => { list.splice(i, 1); update(); };
    return el("li", {}, el("span", { textContent: x.name }), q, u, r);
  }));
  $("empty").hidden = list.length > 0;
  $("send").disabled = $("copy").disabled = $("clear").hidden = !list.length;
  say("");
  translate();
}
const message = () => [
  `Hello ${SHOP.name}, please share price and availability for:`,
  ...list.map((x, i) => `${i + 1}. ${x.name}: ${x.qty} ${unit(x)}`),
  $("note").value.trim() && "Note: " + $("note").value.trim(),
  $("who").value.trim() && "Name: " + $("who").value.trim()
].filter(Boolean).join("\n");
$("send").onclick = () => window.open(`https://wa.me/${SHOP.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(message())}`, "_blank", "noopener");
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText(message()); say(t("List copied.")); }
  catch { say("Copying is blocked in this browser. Use WhatsApp instead."); }
};
$("clear").onclick = () => { if (confirm("Clear your whole list?")) { list = []; update(); } };

// Calculators
const num = id => +$(id).value;
const fmt = n => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const cft = () => num("tl") * num("tw") * num("tt") / 144 * num("tn");
const sheets = () => { const [a, b] = $("ps").value.split("x"); return Math.ceil(+(num("pa") * (1 + num("pw") / 100) / (a * b)).toFixed(6)); };
const calc = () => {
  $("tout").textContent = $("cft").checkValidity() ? fmt(cft()) + " cu ft" : "Check the sizes";
  const n = sheets();
  $("pout").replaceChildren(...($("sheets").checkValidity() ? [fmt(n) + " ", n === 1 ? "sheet" : "sheets"] : ["Check the sizes"]));
};
let toastTimer;
const toast = s => { const n = $("toast"); n.textContent = t(s); n.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => n.classList.remove("on"), 2200); };
const put = (name, qty, unit) => { const old = list.find(x => x.name === name); if (old) old.qty += qty; else list.push({ name, qty, unit }); };
const add = (name, qty, unit) => { put(name, qty, unit); update(); toast("Added to your list"); };
for (const id of ["cft", "sheets"]) $(id).oninput = () => { calc(); translate(); };
$("cft").onsubmit = e => { e.preventDefault(); add(`Timber ${num("tl")} ft × ${num("tw")} in × ${num("tt")} in`, num("tn"), "pieces"); };
$("sheets").onsubmit = e => { e.preventDefault(); add(`Plywood ${$("ps").value.replace("x", " × ")} ft, ${$("pt").value}`, sheets(), "sheets"); };

// Shop details
const link = (href, text) => el("a", { href, textContent: text });
const info = (title, ...body) => $("info").append(el("div", {}, el("dt", { textContent: title }), ...body.map(b => el("dd", {}, b))));
const mapLink = SHOP.map || (SHOP.address ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(SHOP.name + ", " + SHOP.address) : "");
info("Address", SHOP.address || "Please call for directions", ...(mapLink ? [link(mapLink, "Get directions")] : []));
info("Opening hours", SHOP.hours || "Please call before you visit");
const contact = [SHOP.phone && link("tel:" + SHOP.phone.replace(/[^\d+]/g, ""), SHOP.phone), SHOP.whatsapp && link("https://wa.me/" + SHOP.whatsapp.replace(/\D/g, ""), "WhatsApp"), SHOP.email && link("mailto:" + SHOP.email, SHOP.email)].filter(Boolean);
info("Call or write", ...(contact.length ? contact : ["Coming soon"]));

if (SHOP.phone) $("cta").append(el("a", { className: "btn line", href: "tel:" + SHOP.phone.replace(/[^\d+]/g, ""), textContent: "Call " + SHOP.phone }));

// 3D designer
const COLOURS = { "Ivory": "#efe6d2", "White": "#f6f6f3", "Maroon": "#7d1f1a", "Bottle green": "#114a3c", "Navy": "#1d2f4f", "Mustard": "#d59a2b", "Charcoal": "#34373a", "Teak": "teak", "Walnut": "walnut", "Sheesham": "sheesham", "Sal": "sal", "Deodar": "deodar", "Pine": "pine" };
const WOODY = ["Teak", "Walnut", "Sheesham", "Sal", "Deodar", "Pine"], ALL = Object.keys(COLOURS);
const METAL = ["Brass", "Steel", "Black"];
const WOODLIST = ["Teak", "Sal", "Deodar", "Sheesham", "Pine"];
const MODES = {
  kitchen: { tab: "Kitchen", options: [
    ["shape", "Layout", ["Straight", "L-shape"]], ["size", "Width", [8, 14]], ["low", "Lower cabinets", ALL, 1], ["up", "Upper cabinets", ALL, 1],
    ["top", "Counter", ["Black", "White", "Grey"]], ["handle", "Handles", ["Bar", "Knob", "Bow"]], ["metal", "Handle finish", METAL], ["glass", "Upper glass", ["None", "Clear", "Frosted", "Tinted"]]],
    presets: [
      { shape: "L-shape", size: 10, low: "Bottle green", up: "Teak", top: "White", handle: "Bar", metal: "Brass", glass: "Clear" },
      { shape: "Straight", size: 11, low: "Maroon", up: "Ivory", top: "Black", handle: "Bow", metal: "Steel", glass: "Frosted" },
      { shape: "Straight", size: 9, low: "Walnut", up: "White", top: "White", handle: "Bar", metal: "Black", glass: "None" },
      { shape: "L-shape", size: 9, low: "Navy", up: "Ivory", top: "Grey", handle: "Knob", metal: "Brass", glass: "Tinted" },
      { shape: "Straight", size: 12, low: "White", up: "Teak", top: "Grey", handle: "Bow", metal: "Black", glass: "Clear" }, { shape: "L-shape", size: 11, low: "Mustard", up: "White", top: "White", handle: "Bar", metal: "Black", glass: "None" }],
    names: ["Green and teak", "Maroon classic", "Walnut and white", "Navy and ivory", "White and teak", "Mustard and white"] },
  door: { tab: "Door", options: [
    ["style", "Design", ["Plain", "Panels", "Metal lines", "Glass strip"]], ["wood", "Timber used", WOODLIST], ["size", "Width", [2.5, 4]], ["low", "Finish", ALL, 1], ["handle", "Handle", ["Lever", "Knob", "Long bar"]], ["metal", "Handle finish", METAL], ["bolt", "Tower bolt", ["Yes", "No"]]],
    presets: [
      { style: "Panels", size: 3, low: "Teak", handle: "Lever", metal: "Brass", bolt: "Yes" }, { style: "Metal lines", size: 3, low: "Walnut", handle: "Long bar", metal: "Brass", bolt: "No" },
      { style: "Glass strip", size: 3, low: "Bottle green", handle: "Long bar", metal: "Steel", bolt: "No" }, { style: "Plain", size: 3, low: "White", handle: "Knob", metal: "Black", bolt: "Yes" },
      { style: "Panels", size: 3, low: "Maroon", handle: "Knob", metal: "Brass", bolt: "No" }, { style: "Metal lines", size: 3, low: "Charcoal", handle: "Long bar", metal: "Steel", bolt: "No" }],
    names: ["Teak panels", "Walnut with brass lines", "Green with glass", "Simple white", "Maroon haveli", "Charcoal and steel"] },
  window: { tab: "Window", options: [
    ["style", "Design", ["Plain", "Grid"]], ["wood", "Timber used", WOODLIST], ["size", "Width", [3, 7]], ["low", "Frame", [...WOODY, "White", "Bottle green", "Charcoal"], 1], ["glass", "Glass", ["Clear", "Frosted", "Tinted"]], ["mesh", "Mesh (jali)", ["Yes", "No"]], ["handle", "Handles", ["Bar", "Knob", "Bow"]], ["metal", "Handle finish", METAL]],
    presets: [
      { style: "Plain", size: 4, low: "Teak", glass: "Clear", mesh: "No", handle: "Bar", metal: "Brass" }, { style: "Grid", size: 4, low: "White", glass: "Clear", mesh: "No", handle: "Knob", metal: "Black" },
      { style: "Plain", size: 6, low: "Walnut", glass: "Tinted", mesh: "Yes", handle: "Bow", metal: "Steel" }, { style: "Grid", size: 5, low: "Bottle green", glass: "Frosted", mesh: "No", handle: "Bar", metal: "Brass" },
      { style: "Grid", size: 6, low: "Teak", glass: "Tinted", mesh: "No", handle: "Bow", metal: "Black" }, { style: "Plain", size: 4, low: "Charcoal", glass: "Clear", mesh: "Yes", handle: "Bar", metal: "Steel" }],
    names: ["Teak and clear glass", "White grid", "Walnut with mesh", "Green, frosted glass", "Teak grid, tinted", "Charcoal with mesh"] }
};
for (const k of ["door", "window"]) for (const x of MODES[k].presets) x.wood = "Teak";
const TOPS = { Black: "#1a1a1b", White: "#f0eee8", Grey: "#85888a" };
const designs = {};
let mode = "kitchen";
try { const d = JSON.parse(localStorage.getItem("sood-design")) || {}; for (const k in MODES) designs[k] = d[k]; } catch {}
for (const k in MODES) { // keep only saved choices that still exist
  const ok = {}; for (const [id, , vals, sw] of MODES[k].options) { const v = designs[k]?.[id]; if (id === "size" ? v >= vals[0] && v <= vals[1] : vals.includes(v)) ok[id] = v; }
  designs[k] = { ...MODES[k].presets[0], ...ok };
}
const real = d => ({ ...d, wood: d.wood && d.wood.toLowerCase(), low: COLOURS[d.low], up: COLOURS[d.up], top: TOPS[d.top], tile: d.low === "White" || d.low === "Ivory" ? "#8fb8a8" : "#f7f1e4", bolt: d.bolt === "Yes", mesh: d.mesh === "Yes" });
let studio = null, isOpen = false;
try { if (S3D) { studio = S3D.designer($("view3d")); } } catch (e) { console.warn("3D is not available", e); }
if (!studio) { $("view3d").textContent = "The 3D view needs an internet connection and a newer browser. You can still choose options and send them."; $("view3d").classList.add("off"); }

const show = turn => { try { localStorage.setItem("sood-design", JSON.stringify(designs)); } catch {} studio?.show(mode, real(designs[mode]), turn); };
const setOpen = on => { isOpen = on; studio?.open(on); $("open3d").setAttribute("aria-pressed", on); $("open3d").textContent = on ? "Close shutters" : "Open shutters"; translate(); };
const woodNote = w => TIMBERS.find(x => x.id === (w || "").toLowerCase())?.note || "";
function drawOptions() {
  const d = designs[mode];
  $("opts").replaceChildren(...MODES[mode].options.map(([id, label, vals, swatch]) => {
    if (id === "size") {
      const out = el("output", { textContent: d.size + " ft" });
      const r = el("input", { type: "range", min: vals[0], max: vals[1], step: .5, value: d.size, id: "o-size" });
      r.oninput = () => { d.size = +r.value; out.textContent = d.size + " ft"; show(); };
      return el("label", { className: "opt" }, el("span", {}, el("b", { textContent: label }), " ", out), r);
    }
    const now = el("em", { textContent: d[id] });
    const row = el("div", { className: swatch ? "swatches" : "seg" });
    const note = el("p", { className: "fine", textContent: woodNote(d.wood) });
    for (const v of vals) {
      const b = el("button", { type: "button", textContent: swatch ? "" : v });
      b.dataset.v = id + v;
      if (swatch) { b.title = v; b.setAttribute("aria-label", v); b.className = WOODY.includes(v) ? "wood" : ""; b.style.setProperty("--c", { Teak: "#b8783a", Walnut: "#6b4025", Sheesham: "#8a4722", Sal: "#9a5f3d", Deodar: "#cda262", Pine: "#e2b06a" }[v] || COLOURS[v]); }
      b.setAttribute("aria-pressed", d[id] === v);
      b.onclick = () => { d[id] = v; if (id === "wood" && WOODY.includes(d.low)) { d.low = v; drawOptions(); $("opts").querySelector(`[data-v="wood${v}"]`)?.focus(); show(); translate(); return; } for (const x of row.children) x.setAttribute("aria-pressed", x === b); now.textContent = v; note.textContent = woodNote(d.wood); show(); translate(); };
      row.append(b);
    }
    row.setAttribute("role", "group"); row.setAttribute("aria-label", label);
    return el("div", { className: "opt" }, el("span", {}, el("b", { textContent: label }), " ", ...(swatch ? [now] : [])), row, ...(id === "wood" ? [note] : []));
  }));
}
const pics = {}, waiting = [];
let drawing = false;
const nextPicture = () => {
  const w = waiting.shift(); if (!w) { drawing = false; show(); return; }
  try { const key = w.m + w.i; w.img.src = pics[key] ||= studio.pictures(w.m, [real(MODES[w.m].presets[w.i])])[0]; } catch {}
  setTimeout(nextPicture, 30);
};
const startPictures = () => { if (!drawing && waiting.length) { drawing = true; setTimeout(nextPicture, 400); } };
const picture = (m, i) => { // returns an image that is filled in shortly afterwards
  const img = el("img", { alt: "", width: 480, height: 320 });
  if (pics[m + i]) img.src = pics[m + i]; else if (studio) { waiting.push({ m, i, img }); if (homeReady || !home) startPictures(); }
  return img;
};
function setMode(m) {
  mode = m; setOpen(false);
  for (const b of $("modes").children) b.setAttribute("aria-pressed", b.dataset.m === m);
  $("presets").replaceChildren(...MODES[m].presets.map((x, i) => {
    const b = el("button", { type: "button" }, ...(studio ? [picture(m, i)] : []), el("span", { textContent: MODES[m].names[i] }));
    b.onclick = () => { designs[m] = { ...x }; drawOptions(); show(true); translate(); $("view3d").scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    return b;
  }));
  drawOptions(); show(true); translate();
}
for (const m in MODES) { const b = el("button", { type: "button", textContent: MODES[m].tab }); b.dataset.m = m; b.onclick = () => setMode(m); $("modes").append(b); }
$("open3d").onclick = () => setOpen(!isOpen);
for (const b of document.querySelectorAll("[data-turn]")) b.onclick = () => studio?.turn(+b.dataset.turn);
for (const b of document.querySelectorAll("[data-zoom]")) b.onclick = () => studio?.zoom(+b.dataset.zoom);
$("addDesign").onclick = () => {
  const d = designs[mode];
  add(`${MODES[mode].tab} design (${MODES[mode].options.map(([id, label]) => `${label}: ${d[id]}${id === "size" ? " ft" : ""}`).join(", ")})`, 1, "pieces");
};

// The house: scrolling walks through it, hovering a design changes the room
const WARD = ["Ivory", "Maroon", "Bottle green", "Navy", "Teak", "Walnut", "Mustard", "Charcoal"];
const HANDS = [["Bar", "Brass"], ["Bow", "Brass"], ["Knob", "Brass"], ["Bar", "Black"], ["Bow", "Steel"], ["Knob", "Black"]];
const ward = { low: "Bottle green", handle: "Bar", metal: "Brass" };
const picked = { door: 0, timber: 0, window: 0, wardrobe: 2, handle: 0, kitchen: 0 };
const ROOMS = {
  timber: { names: TIMBERS.map(x => x.name), state: i => ({ i: ["teak", "sal", "deodar", "sheesham", "pine"].indexOf(TIMBERS[i].id) }), add: i => `Timber: ${TIMBERS[i].name}, good seasoned quality`, seen: i => {
    const x = TIMBERS[i]; $("facts").replaceChildren(el("p", { textContent: x.note }), el("dl", {}, ...[["Life in open ground", x.years], ["Weight", x.weight], ["Best for", x.use]].map(([a, b]) => el("div", {}, el("dt", { textContent: a }), el("dd", { textContent: b }))))); translate(); } },
  door: { names: MODES.door.names, state: i => MODES.door.presets[i], mode: "door" },
  window: { names: MODES.window.names, state: i => MODES.window.presets[i], mode: "window", open: ["Open the windows", "Close the windows"] },
  wardrobe: { names: WARD, state: i => ({ ...ward, low: WARD[i] }), open: ["Open the wardrobe", "Close the wardrobe"], add: i => `Wardrobe, ${WARD[i]} sunmica, ${ward.metal} ${ward.handle.toLowerCase()} handles` },
  handle: { names: HANDS.map(h => `${h[1]} ${h[0].toLowerCase()}`), part: "wardrobe", state: i => ({ ...ward, handle: HANDS[i][0], metal: HANDS[i][1] }), add: i => `Fancy handles: ${HANDS[i][1]} ${HANDS[i][0].toLowerCase()}` },
  kitchen: { names: MODES.kitchen.names, state: i => MODES.kitchen.presets[i], mode: "kitchen", open: ["Open the kitchen", "Close the kitchen"] }
};
let home = null, homeReady = false;
try { if (S3D) home = S3D.house($("cam"), { timber: { i: 0 }, door: real(ROOMS.door.state(0)), window: real(ROOMS.window.state(0)), wardrobe: real(ward), kitchen: real(ROOMS.kitchen.state(0)) }, () => { homeReady = true; startPictures(); walk(); }); } catch (e) { console.warn("The 3D house is not available", e); }
const stops = [...document.querySelectorAll(".house article")];
for (const a of stops) {
  const k = a.dataset.part; if (!k) continue;
  const R = ROOMS[k], part = R.part || k, box = a.querySelector(".picks"), wood = { Teak: "#b8783a", Walnut: "#6b4025" };
  let shown = picked[k], timer;
  const see = i => { if (i === shown) return; shown = i; home?.set(part, real(R.state(i))); R.seen?.(i); };
  const mark = () => { for (const [i, b] of [...box.children].entries()) b.setAttribute("aria-pressed", i === picked[k]); };
  R.names.forEach((n, i) => {
    const b = el("button", { type: "button" }, ...(k === "wardrobe" ? [el("i")] : []), el("span", { textContent: n }));
    if (k === "wardrobe") b.style.setProperty("--c", wood[n] || COLOURS[n]);
    b.onpointerenter = e => { if (e.pointerType === "mouse") { clearTimeout(timer); timer = setTimeout(() => see(i), 70); } };
    b.onfocus = () => see(i);
    b.onclick = () => { clearTimeout(timer); picked[k] = i; if (k === "wardrobe") ward.low = WARD[i]; if (k === "handle") [ward.handle, ward.metal] = HANDS[i]; see(i); mark(); };
    box.append(b);
  });
  box.onpointerleave = () => { clearTimeout(timer); see(picked[k]); };
  mark();
  const row = el("div", { className: "row" });
  if (R.mode) { const b = el("button", { type: "button", className: "btn", textContent: "Customise this" }); b.onclick = () => { designs[R.mode] = { ...MODES[R.mode].presets[picked[k]] }; setMode(R.mode); $("design").scrollIntoView(); }; row.append(b); }
  else { const b = el("button", { type: "button", className: "btn", textContent: "Add to my list" }); b.onclick = () => add(R.add(picked[k]), 1, "pieces"); row.append(b); }
  if (R.open && home) { let on = false; const b = el("button", { type: "button", className: "btn line", textContent: R.open[0] }); b.onclick = () => { on = !on; home.open(part, on); b.textContent = R.open[+on]; translate(); }; row.append(b); }
  (k === "timber" ? $("facts") : box).after(row);
  const next = stops[stops.indexOf(a) + 1], go = el("a", { className: "next", href: next ? "#" + next.id : "#design" }, el("span", { textContent: next ? "Next room" : "Design your own" }), " →"); row.after(go);
}
stops.forEach(a => $("rooms").append(el("a", { href: "#" + a.id }, el("span", { textContent: a.dataset.part ? a.querySelector("h2").textContent : "Outside" }))));
const front = $("front"), still = matchMedia("(prefers-reduced-motion: reduce)");
const walk = () => {
  const box = $("house").getBoundingClientRect(), p = Math.min(stops.length - 1, Math.max(0, -box.top / stops[0].offsetHeight));
  home?.walk(p); const at = Math.min(stops.length - 1, Math.floor(p + .35));
  $("house").classList.toggle("start", p < .3);
  const words = document.querySelector(".hold.front"), left = 1 - Math.min(1, Math.max(0, (p - .1) / .22)); words.style.opacity = left; words.style.visibility = left ? "" : "hidden";
  if (homeReady) { const gone = Math.min(1, Math.max(0, (p - .62) / .2)); front.style.opacity = 1 - gone; front.style.visibility = gone === 1 ? "hidden" : ""; } // the picture of the house melts into the 3D walk
  if (!still.matches) { const q = Math.min(1, p / .82); front.style.transform = `scale(${1 + 1.9 * q * q * (3 - 2 * q)})`; } // step up to the front door
  [...$("rooms").children].forEach((n, i) => i === at ? (n.hasAttribute("aria-current") || (n.setAttribute("aria-current", "true"), $("rooms").scrollTo({ left: n.offsetLeft - 60 }))) : n.removeAttribute("aria-current"));
};
addEventListener("scroll", walk, { passive: true }); addEventListener("resize", walk); walk();

// Timber quality cards
for (const x of TIMBERS) {
  const b = el("button", { type: "button", className: "btn line", textContent: "Add to my list" }); b.onclick = () => add(`Timber: ${x.name}, good seasoned quality`, 1, "pieces");
  const pic = el("div", { className: "grain" }), bar = el("i"); bar.style.width = x.bar + "%"; try { if (S3D) pic.style.backgroundImage = `url(${S3D.board(x.id)})`; } catch {}
  $("woods").append(el("article", {}, pic, el("h3", { textContent: x.name }), el("p", { textContent: x.note }),
    el("div", { className: "life" }, el("span", {}, el("span", { textContent: "Life in open ground" }), " ", el("b", { textContent: x.grade })), el("div", {}, bar), el("small", { textContent: x.years })),
    el("dl", {}, ...[["Weight", x.weight], ["Best for", x.use]].map(([a, c]) => el("div", {}, el("dt", { textContent: a }), el("dd", { textContent: c })))), b));
}
ROOMS.timber.seen(0);

// Menu: every part of the site, one tap away
for (const [h, t] of [["#outside", "House tour"], ["#stock", "All products"], ["#design", "3D designer"], ["#quality", "Timber quality"], ["#kits", "Kits"], ["#calc", "Calculator"], ["#list", "My list"], ["#questions", "Common questions"], ["#visit", "Visit"], ["#details", "Contact"]]) $("menu").append(el("a", { href: h, textContent: t }));
const menu = document.querySelector(".menu"); menu.onclick = e => { if (e.target.closest("a")) menu.open = false; };
addEventListener("click", e => { if (!menu.contains(e.target)) menu.open = false; }); addEventListener("keydown", e => { if (e.key === "Escape") menu.open = false; });
if (SHOP.phone) { $("callTop").hidden = false; $("callTop").href = "tel:" + SHOP.phone.replace(/[^\d+]/g, ""); }

// Catalogue: every product has its own section with all its designs
const shop = $("shop"); let room3 = null, view = "main", cat = null, item = null, how = {}, count = 1;
const FIN = { Brass: "#d9a54c", "Antique brass": "#7c6036", "Rose gold": "#d8947a", Chrome: "#e4e7e9", Steel: "#a9adb0", Black: "#1b1b1c" };
const start = c => ({ finish: c.start, size: c.size?.[Math.min(1, c.size.length - 1)], thick: c.startThick, sheen: c.sheen?.[0], extra: c.extra?.[1][0] });
const model = (c, x, h) => ({ finish: h.finish, size: c.size && c.unit === "pieces" ? parseFloat(h.size) : 6, thick: parseFloat(h.thick), sheen: h.sheen, shade: x.shade });
const room = () => { if (!room3 && S3D) try { room3 = S3D.showroom($("live")); } catch (e) { console.warn("3D is not available", e); } return room3; };
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const photo = (c, x, h, kind) => `photos/${c.id}_${slug(x.id)}_${slug((c.finish && h.finish) || (c.sheen && h.sheen) || "x")}_${kind}.webp`;
const STAR = { doors: "panels", windows: "teak", wardrobes: "green", kitchens: "green", baskets: "plain", timber: "teak", mesh: "steel", handles: "round", fancy: "ring", bolts: "round", aldrops: "round", hinges: "butt", brackets: "scroll", pipes: "twisted", holders: "double", ends: "crystal", ply: "teak", glass: "blue", sunmica: "Golden teak" }; // the design shown in a room beside each section
const choose = (label, vals, now, pick, colours) => {
  const row = el("div", { className: colours ? "seg swatches fin" : "seg" }), said = el("span", { textContent: colours ? now : "" });
  for (const v of vals) { const b = el("button", { type: "button", textContent: colours ? "" : v }); if (colours) { b.title = v; b.setAttribute("aria-label", v); b.style.setProperty("--c", colours[v]); } b.setAttribute("aria-pressed", v === now); b.onclick = () => { for (const q of row.children) q.setAttribute("aria-pressed", q === b); if (colours) said.textContent = v; pick(v); translate(); }; row.append(b); }
  return el("div", { className: "opt" }, el("span", {}, el("b", { textContent: label }), " ", said), row);
};
const here = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) for (const a of $("shopNav").children) a.hash === "#" + e.target.id ? (a.setAttribute("aria-current", "true"), $("shopNav").scrollTo({ left: a.offsetLeft - 60 })) : a.removeAttribute("aria-current"); }, { rootMargin: "-35% 0px -60%" });
// The material behind each product section; dark ones carry light text
const WALLS = { doors: "plaster", windows: "dark m-walnut", wardrobes: "linen", kitchens: "dark m-slate", baskets: "marble", timber: "dark m-green", mesh: "linen", handles: "dark m-walnut", fancy: "plaster", bolts: "dark m-slate", aldrops: "marble", hinges: "dark m-maroon", brackets: "linen", pipes: "dark m-green", holders: "plaster", ends: "dark m-walnut", ply: "marble", glass: "dark m-slate", sunmica: "linen" };
for (const c of CATALOG) {
  const h = start(c), pics = [], grids = [], pic = (x, kind, alt = "") => { const img = el("img", { alt, width: 640, height: 640, loading: "lazy", decoding: "async" }); pics.push(() => { const u = photo(c, x, h, kind); if (img.getAttribute("src") !== u) img.src = u; }); pics.at(-1)(); return img; }, set = k => v => { h[k] = v; for (const p of pics) p(); };
  for (const x of c.items) {
    const b = el("button", { type: "button" }, el("span", { className: "shot" }, pic(x, "main"), ...(x.badge ? [el("em", { textContent: x.badge })] : [])), el("strong", { textContent: x.name })); b.onclick = () => openPick(c, x, h);
    if (!grids.length || x.group) { if (x.group) grids.push(el("h3", { textContent: x.group })); grids.push(el("div", { className: "designs" })); } grids.at(-1).append(b);
  }
  const best = c.items.find(x => x.id === STAR[c.id]), shown = c.id === "hinges" ? "near" : "use", star = el("button", { type: "button", className: "room" }, pic(best, shown), el("span", { textContent: best.name })); star.onclick = () => openPick(c, best, h, shown);
  const s = el("section", { id: "shop-" + c.id, className: "band prod " + (WALLS[c.id] || "plaster").replace(/^(?!dark)/, "m-") + (c.items.length > 15 ? " many" : "") },
    el("div", { className: "side" }, el("h2", { textContent: c.name }), el("p", { textContent: c.text }),
      ...(c.finish ? [choose("Finish", c.finish, h.finish, set("finish"), FIN)] : []), ...(c.sheen ? [choose("Surface", c.sheen, h.sheen, set("sheen"))] : []), star),
    el("div", {}, ...grids));
  $("sections").append(s); here.observe(s);
  for (const n of ["shopNav", "menu"]) $(n).append(el("a", { href: "#" + s.id, textContent: c.name }));
  $("index").append(el("a", { href: "#" + s.id }, el("img", { src: photo(c, best, start(c), "main"), alt: "", width: 640, height: 640, loading: "lazy" }), el("strong", { textContent: c.name }), el("small", {}, c.items.length + " ", el("span", { textContent: "designs" }))));
  $("footProducts").append(el("li", {}, el("a", { href: "#" + s.id, textContent: c.name })));
}
// The shelf on the first screen: straight to the most wanted products
for (const [id, x] of [["doors", "panels_x"], ["windows", "teak_x"], ["kitchens", "green_x"], ["handles", "round_brass"], ["glass", "blue_x"], ["ply", "teak_x"]])
  $("shelf").append(el("a", { href: "#shop-" + id }, el("img", { src: `photos/${id}_${x}_main.webp`, alt: "", width: 640, height: 640 }), el("span", { textContent: CATALOG.find(c => c.id === id).name })));
$("shelf").append(el("a", { href: "#stock", className: "all" }, el("span", { textContent: "All products" })));
// One design, large
const parts = () => [cat.finish && ["Finish", how.finish], cat.sheen && ["Surface", how.sheen], cat.extra && [cat.extra[0], how.extra], cat.thick && ["Thickness", how.thick], cat.size && !item.one && [cat.sizeName || "Size", how.size]].filter(Boolean);
const VIEWS = [["main", "Front"], ["use", "In the home"], ["near", "Close up"]];
function look() { // the big picture, or the model that can be turned
  const spin = view === "spin"; $("live").hidden = !spin; $("photo").hidden = spin;
  if (spin) room()?.show(cat.id, item.id, model(cat, item, how), true); else { $("photo").src = photo(cat, item, how, view); $("photo").alt = `${item.name}, ${VIEWS.find(v => v[0] === view)[1].toLowerCase()}`; }
  $("views").replaceChildren(...[...VIEWS, ...(S3D && !cat.flat ? [["spin", "Turn it"]] : [])].map(([k, t]) => { const b = el("button", { type: "button" }, k === "spin" ? el("i", { textContent: "3D" }) : el("img", { src: photo(cat, item, how, k), alt: "", width: 640, height: 640 }), el("span", { textContent: cat.views?.[k] || t })); b.setAttribute("aria-pressed", k === view); b.onclick = () => { view = k; look(); $("views").children[[...VIEWS.map(v => v[0]), "spin"].indexOf(k)].focus(); translate(); }; return b; }));
}
function openPick(c, x, h, first = "main") { view = first; cat = c; item = x; how = { ...h }; count = 1; if (!shop.open) { shop.showModal(); history.pushState({ design: 1 }, ""); } drawPick(); }
const shut = () => { if (shop.open) { shop.close(); history.back(); } };
function drawPick() {
  const thick = item.thick || cat.thick; if (thick && !thick.includes(how.thick)) how.thick = thick[0];
  const set = k => v => { how[k] = v; if (k === "thick" || k === "extra") drawPick(); else look(); }, note = cat.notes?.[how.thick];
  $("pickInfo").replaceChildren(el("p", { className: "kind", textContent: cat.name }), el("h3", { id: "pickName", textContent: item.name }), ...(item.note ? [el("p", { textContent: item.note })] : []),
    ...(cat.finish ? [choose("Finish", cat.finish, how.finish, set("finish"), FIN)] : []), ...(cat.sheen ? [choose("Surface", cat.sheen, how.sheen, set("sheen"))] : []),
    ...(thick ? [choose("Thickness", thick, how.thick, set("thick"))] : []), ...(note ? [el("p", { className: "tip", textContent: note })] : []),
    ...(cat.extra ? [choose(cat.extra[0], cat.extra[1], how.extra, set("extra"))] : []), ...(how.extra === "Toughened" ? [el("p", { className: "tip", textContent: "Toughened glass cannot be cut later, so give the exact size." })] : []),
    ...(cat.size && !item.one ? [choose(cat.sizeName || "Size", cat.size, how.size, set("size"))] : []));
  if (cat.design && studio) { const b = el("button", { type: "button", className: "btn line", textContent: "Design your own in 3D" }), to = cat.design; b.onclick = () => { shop.close(); history.replaceState(null, "", "#design"); setMode(to); $("design").scrollIntoView({ behavior: "instant" }); }; $("pickInfo").append(b); }
  $("qty").textContent = count; look(); translate();
}
$("less").onclick = () => { count = Math.max(1, count - 1); $("qty").textContent = count; }; $("more").onclick = () => { $("qty").textContent = ++count; };
$("pickAdd").onclick = () => { add(`${cat.name}: ${item.name} (${parts().map(p => p.join(": ")).join(", ")})`, count, cat.unit); shut(); };
$("pickShut").onclick = shut; shop.addEventListener("cancel", e => { e.preventDefault(); shut(); }); shop.addEventListener("click", e => { if (e.target === shop) shut(); });
addEventListener("popstate", () => { if (shop.open) shop.close(); });
for (const [id, to, text] of [["doors", "doors", "See all doors"], ["timbers", "timber", "See all timber"], ["windows", "windows", "See all windows"], ["wardrobes", "wardrobes", "See all wardrobes"], ["handles", "handles", "See all handles"], ["kitchen", "kitchens", "See all kitchens"]]) document.querySelector(`#${id} .next`).before(el("a", { href: "#shop-" + to, className: "next", textContent: text }), " ");

// Kits
KITS.forEach((k, i) => {
  const b = el("button", { type: "button", className: "btn", textContent: "Add all to my list" });
  b.onclick = () => { for (const x of k.items) put(...x); update(); toast("Added to your list"); };
  $("kitlist").append(el("article", { }, el("div", { className: "pane" }, el("img", { src: `photos/${{ door: "doors_panels", window: "windows_teak", kitchen: "kitchens_green" }[k.model]}_x_use.webp`, alt: "", width: 640, height: 640, loading: "lazy" }), el("i"), el("i")), el("h3", { textContent: k.name }),
    el("ul", {}, ...k.items.map(([n, q]) => el("li", {}, el("span", { textContent: n }), el("b", { textContent: q })))), b));
});

// Quick contact buttons
if (SHOP.phone) $("dock").append(el("a", { href: "tel:" + SHOP.phone.replace(/[^\d+]/g, ""), textContent: "Call" }));
$("dock").append(el("a", { href: `https://wa.me/${SHOP.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hello " + SHOP.name)}`, target: "_blank", rel: "noopener", textContent: "WhatsApp" }));

// Common questions, and the details at the end of the page
for (const [q, a] of QUESTIONS) $("faq").append(el("details", {}, el("summary", { textContent: q }), el("p", { textContent: a })));
{
  const wa = `https://wa.me/${SHOP.whatsapp.replace(/\D/g, "")}`, tel = "tel:" + SHOP.phone.replace(/[^\d+]/g, ""), row = (label, ...body) => $("footContact").append(el("li", {}, el("small", { textContent: label }), ...body));
  if (SHOP.phone) { $("footCall").append(el("a", { className: "btn", href: tel, textContent: "Call" })); row("Phone", link(tel, SHOP.phone)); }
  if (SHOP.whatsapp) { $("footCall").append(el("a", { className: "btn green", href: wa, target: "_blank", rel: "noopener", textContent: "WhatsApp" })); }
  if (SHOP.email) row("Email", link("mailto:" + SHOP.email, SHOP.email));
  row("Address", el("span", { textContent: SHOP.address || "Please call for directions" }), ...(mapLink ? [link(mapLink, "Get directions")] : []));
  row("Opening hours", el("span", { textContent: SHOP.hours || "Please call before you visit" }));
  if (SHOP.instagram || SHOP.facebook) row("Follow us", ...[["Instagram", SHOP.instagram], ["Facebook", SHOP.facebook]].filter(x => x[1]).map(([n, u]) => link(u, n)));
  $("copy2").append("© " + new Date().getFullYear() + " ", el("span", { textContent: SHOP.name }), SHOP.gst ? " · GST " + SHOP.gst : "");
}

// Links glide to something near, such as the next room, and jump straight to anything further away
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1));
  if (!to || a.className === "skip" || e.ctrlKey || e.metaKey || e.shiftKey || matchMedia("(prefers-reduced-motion:reduce)").matches || Math.abs(to.getBoundingClientRect().top) > innerHeight * 2.5) return;
  e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, "", a.hash); to.scrollIntoView({ behavior: "smooth" });
});
if (location.hash.length > 1) addEventListener("load", () => document.getElementById(location.hash.slice(1))?.scrollIntoView());

// Hindi / English: swaps any text on the page that hindi.js knows
function translate() {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode; if (/SCRIPT|STYLE/.test(n.parentNode.tagName) || n.parentNode.id === "lang") continue;
    const was = english.get(n), src = was && n.data === was.shown ? was.src : n.data, key = src.trim();
    if (!key || !(key in HINDI)) continue;
    const shown = lang.hi ? src.replace(key, HINDI[key]) : src;
    if (n.data !== shown) n.data = shown;
    english.set(n, { src, shown });
  }
}
const setLang = hi => { lang.hi = hi; document.documentElement.lang = hi ? "hi" : "en-IN"; $("lang").textContent = hi ? "English" : "हिन्दी"; $("lang").lang = hi ? "en" : "hi"; try { localStorage.setItem("sood-lang", hi ? "hi" : "en"); } catch {} translate(); };
$("lang").onclick = () => setLang(!lang.hi);

calc();
update();
setMode("kitchen");
setLang(lang.hi);
}
