// 3D scenes: the house walk-through and the kitchen / door / window designer.
const S3D = (() => {
if (!window.THREE) return null;
const T = THREE, PI = Math.PI;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- textures and materials ----------
function paint(w, h, fn) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// smooth noise, the base of every natural surface here
const tab = Float32Array.from({ length: 65536 }, rnd);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => tab[((q & 255) << 8) | (p & 255)]; const t = g(i, j) + (g(i + 1, j) - g(i, j)) * u, w = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * u; return t + (w - t) * v; };
const fbm = (x, y, n = 4) => { let t = 0, a = .5; while (n--) { t += a * noise(x, y); x *= 2.03; y *= 2.03; a *= .5; } return t; };
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
function pixels(w, h, fn) { // fn returns [r, g, b, height]; gives a colour map and a matching bump map
  const mk = () => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); return [c, g, g.createImageData(w, h)]; }, A = mk(), B = mk();
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const q = fn(x / w, y / h); A[2].data[i] = q[0]; A[2].data[i + 1] = q[1]; A[2].data[i + 2] = q[2]; B[2].data[i] = B[2].data[i + 1] = B[2].data[i + 2] = q[3]; A[2].data[i + 3] = B[2].data[i + 3] = 255; }
  return [A, B].map(([c, g, d], k) => { g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); if (!k) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.anisotropy = 8; return t; });
}
const cache = {};
const std = (key, o) => cache[key] ||= new T.MeshStandardMaterial(o);
// light wood, dark growth ring, rings per metre, how strong the rings are, pores, knots
const WOODS = {
  teak: ["#ab7440", "#5f371a", 62, .62, .5, 0], walnut: ["#6e4a31", "#2d1a10", 55, .6, .5, 0], sheesham: ["#8f5a33", "#341b10", 48, .85, .6, 0],
  sal: ["#a5673f", "#6b3a20", 90, .32, .75, 0], deodar: ["#d3a869", "#9a6a35", 70, .5, .1, 1], pine: ["#dfb67c", "#a86c33", 40, .68, .05, 3],
  ash: ["#b0aca4", "#69655f", 64, .6, .3, 0]
};
const woodMaps = {};
function woodMap(k) { // a sawn board, 0.6 m wide and 1.6 m long, cut through the growth rings
  if (woodMaps[k]) return woodMaps[k];
  const [a, b, freq, ring, pore, knots] = WOODS[k], A = rgb(a), B = rgb(b), o = k.length * 13.7 + k.charCodeAt(0), K = [[.17, .42], [.43, 1.18], [.3, .85]].slice(0, knots);
  return woodMaps[k] = pixels(320, 896, (u, v) => {
    const X = u * .6, Y = v * 1.6, w = fbm(X * 5 + o, Y * 1.1, 3) - .45; let q = Math.hypot(X - .3 + (noise(Y * 1.3, o) - .5) * .09, .05) - .045 * Y + w * .085, dark = 0;
    for (const [kx, ky] of K) { const d = Math.hypot(X - kx, (Y - ky) * .55); q += .05 * Math.exp(-d * d / .0011); dark += Math.exp(-d * d / .00007); }
    const f = q * freq - Math.floor(q * freq), late = f < .82 ? Math.pow(f / .82, 2.6) : (1 - f) / .18;
    const fibre = noise(X * 520, Y * 7 + o) - .5, tone = fbm(X * 3 + o, Y * .7 + 9, 3) - .45, p = noise(X * 420 + o, Y * 34) > .8 ? pore * .55 : 0;
    const m = Math.min(1, Math.max(0, late * ring + fibre * .26 + tone * .75 + p + dark)), l = 1 + tone * .22;
    return [0, 1, 2].map(i => (A[i] + (B[i] - A[i]) * m) * l).concat(150 - late * 34 + fibre * 40 - p * 110);
  });
}
const wooden = k => { if (!cache[k]) { const [map, bumpMap] = woodMap(k); std(k, { map, bumpMap, bumpScale: .9, roughness: .5 }).userData.uv = [.6, 1.6]; } return cache[k]; };
const finish = k => WOODS[k] ? wooden(k) : std(k, { color: k, roughness: .4 });
function textured(key, su, sv, o, w, h, fn) { if (!cache[key]) { const [map, bumpMap] = pixels(w, h, fn); std(key, { map, bumpMap, ...o }).userData.uv = [su, sv]; } return cache[key]; }
const plaster = (key, c) => { const C = rgb(c); return textured(key, 1.7, 1.7, { bumpScale: 1.1, roughness: .93 }, 256, 256, (u, v) => { const n = fbm(u * 9, v * 9, 5) - .47, q = noise(u * 120, v * 120) - .5, l = 1 + n * .09; return [C[0] * l, C[1] * l, C[2] * l, 128 + n * 90 + q * 34]; }); };
const cloth = (key, c) => { if (!cache[key]) { const C = rgb(c), [map, bumpMap] = pixels(128, 128, (u, v) => { const a = Math.sin(u * 201) * Math.sin(v * 201), n = noise(u * 60, v * 60) - .5, l = 1 + a * .09 + n * .12; return [C[0] * l, C[1] * l, C[2] * l, 128 + a * 70 + n * 40]; }); for (const t of [map, bumpMap]) t.repeat.set(5, 5); std(key, { map, bumpMap, bumpScale: 1.4, roughness: 1 }); } return cache[key]; };
const granite = c => { const C = rgb(c); return textured("top" + c, .5, .5, { roughness: .2, bumpScale: 0 }, 256, 256, (u, v) => { const n = noise(u * 130, v * 130), q = fbm(u * 14, v * 14, 3) - .45, l = 1 + q * .3 + (n > .84 ? .38 : n < .13 ? -.3 : 0), k = n > .84 ? 16 : 0; return [C[0] * l + k, C[1] * l + k, C[2] * l + k, 128]; }); };
const METALS = { Brass: ["#e0ab52", .27], Steel: ["#a9adb0", .36], Black: ["#1b1b1c", .42] };
const metal = k => std("m" + k, { color: METALS[k][0], metalness: k === "Black" ? .6 : 1, roughness: METALS[k][1] });
const GLASS = {
  Clear: { color: "#d8f3ea", opacity: .16, roughness: .02 }, Frosted: { color: "#f0f8f6", opacity: .86, roughness: .75 },
  Tinted: { color: "#3d4a45", opacity: .62, roughness: .05 }
};
const glass = k => std("g" + k, { ...GLASS[k], transparent: true, metalness: .05, depthWrite: false, side: T.DoubleSide });
const inner = () => std("inner", { color: "#e8dcc6", roughness: .7 });
const meshMat = () => std("mesh", { transparent: true, side: T.DoubleSide, map: paint(64, 64, (g, w) => { g.strokeStyle = "#39413f"; g.lineWidth = 5; for (let i = 0; i <= w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }) });

function lay(g, m, w, h, d) { // grain runs along the longest side; every piece starts at a different place
  const uv = m.userData.uv; if (!uv) return g;
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, L = w >= h && w >= d ? 0 : h >= d ? 1 : 2, ou = rnd() * 4, ov = rnd() * 4;
  for (let i = 0; i < P.count; i++) {
    const n = [Math.abs(N.getX(i)), Math.abs(N.getY(i)), Math.abs(N.getZ(i))], q = [P.getX(i), P.getY(i), P.getZ(i)], face = n[0] > n[1] && n[0] > n[2] ? 0 : n[1] > n[2] ? 1 : 2, ax = [0, 1, 2].filter(a => a !== face);
    if (ax[0] === L) ax.reverse(); U.setXY(i, q[ax[0]] / uv[0] + (m.userData.fix ? 0 : ou), q[ax[1]] / uv[1] + (m.userData.fix ? 0 : ov));
  }
  return g;
}
function panel(p, m, w, h, d, x, y, z, b = .0035) { // a board with softened edges
  const s = new T.Shape(), a = w / 2 - b, c = h / 2 - b; s.moveTo(-a, -c); s.lineTo(a, -c); s.lineTo(a, c); s.lineTo(-a, c); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.001, d - b * 2), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }); g.translate(0, 0, -d / 2 + b);
  const q = new T.Mesh(lay(g, m, w, h, d), m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q;
}
function box(p, m, w, h, d, x, y, z) {
  const b = new T.Mesh(lay(new T.BoxGeometry(w, h, d), m, w, h, d), m); b.position.set(x, y, z);
  b.castShadow = !m.transparent; b.receiveShadow = true; p.add(b); return b;
}
function rod(p, m, r, len, x, y, z, axis = "y") {
  const b = new T.Mesh(new T.CylinderGeometry(r, r, len, 18), m); b.position.set(x, y, z);
  if (axis === "x") b.rotation.z = PI / 2; if (axis === "z") b.rotation.x = PI / 2;
  b.castShadow = true; p.add(b); return b;
}
const group = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };

// small light room, so metal and glass have something to reflect
function envFor(r, tone = "#8b938f") {
  const room = new T.Scene(); room.background = new T.Color(tone);
  const lamp = (c, x, y, z, w, h, d) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c })); b.position.set(x, y, z); room.add(b); };
  lamp("#ffffff", 0, 6, 0, 7, .2, 7); lamp("#fff1d2", -6, 2, 3, .2, 5, 3); lamp("#ffffff", 5, 2, 5, 3, 5, .2); lamp("#fff3dc", -1, 3.5, 6, 6, 3, .2); lamp("#3a2a1c", 0, -5, 0, 12, .2, 12);
  const pm = new T.PMREMGenerator(r); const t = pm.fromScene(room, .03).texture; pm.dispose(); return t;
}

// ---------- stage: renderer, light, drag to turn ----------
function stage(host, o) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = o.exposure || 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(o.fov || 32, 1, .1, 60);
  scene.environment = envFor(r, o.tone);
  scene.add(new T.HemisphereLight("#fff8ea", "#6b5138", .7));
  const sun = new T.DirectionalLight("#fff0d6", 2.4); sun.position.set(...(o.sun || [-3, 6, 5])); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: .5, far: 20 }); scene.add(sun);

  const v = { yaw: 0, pitch: .15, dist: 8, target: new T.Vector3(), min: -1, max: 1, zoom: 1, ...o.view };
  let yaw = v.yaw, pitch = v.pitch, dist = v.dist, W = 1, H = 1, seen = true, raf = 0;
  const aim = () => {
    const fit = Math.max(1, (o.aspect || 1.35) / (W / H)), d = dist * fit / v.zoom;
    cam.position.set(v.target.x + Math.sin(yaw) * Math.cos(pitch) * d, v.target.y + Math.sin(pitch) * d, v.target.z + Math.cos(yaw) * Math.cos(pitch) * d);
    cam.lookAt(v.target);
  };
  const tick = t => {
    raf = 0; if (!seen || document.hidden) return;
    yaw += (v.yaw - yaw) * .12; pitch += (v.pitch - pitch) * .12; dist += (v.dist - dist) * .12;
    const busy = api.onframe ? api.onframe(t) : false;
    aim(); r.render(scene, cam);
    if (busy || Math.abs(v.yaw - yaw) + Math.abs(v.pitch - pitch) + Math.abs(v.dist - dist) > .001) wake();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const size = () => { W = host.clientWidth || 1; H = host.clientHeight || 1; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); wake(); };
  const el = r.domElement; host.append(el);
  const clampView = () => { v.yaw = Math.min(v.max, Math.max(v.min, v.yaw)); v.pitch = Math.min(.75, Math.max(.02, v.pitch)); wake(); };
  let grab = null;
  el.addEventListener("pointerdown", e => { grab = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); el.classList.add("held"); });
  el.addEventListener("pointermove", e => { if (!grab) return; v.yaw -= (e.clientX - grab[0]) * .006; v.pitch += (e.clientY - grab[1]) * .004; grab = [e.clientX, e.clientY]; clampView(); });
  for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => { grab = null; el.classList.remove("held"); });
  host.addEventListener("keydown", e => {
    const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] }[e.key];
    if (k) { e.preventDefault(); v.yaw += k[0]; v.pitch += k[1]; clampView(); }
  });
  const ro = new ResizeObserver(size); ro.observe(host);
  const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) wake(); }); io.observe(host);
  document.addEventListener("visibilitychange", wake);
  const api = {
    scene, cam, v, wake, clampView, held: () => !!grab, onframe: null,
    snap(w, h, yawAt, pitchAt = .16) { // still picture for the design cards
      const pr = r.getPixelRatio(), keep = [yaw, pitch, dist, W, H];
      r.setPixelRatio(1); r.setSize(w, h, false); W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix();
      yaw = yawAt; pitch = pitchAt; dist = v.dist; aim(); r.render(scene, cam); const url = el.toDataURL("image/png");
      [yaw, pitch, dist, W, H] = keep; r.setPixelRatio(pr); size(); return url;
    }
  };
  size(); return api;
}

// ---------- shared parts ----------
function handle(p, style, m, x, y, z, upright) {
  const g = group(p, x, y, z); if (!upright) g.rotation.z = PI / 2;
  if (style === "Knob") { rod(g, m, .008, .025, 0, 0, .012, "z"); const k = new T.Mesh(new T.SphereGeometry(.019, 20, 14), m); k.position.z = .033; k.castShadow = true; g.add(k); }
  else if (style === "Bow") { const k = new T.Mesh(new T.TorusGeometry(.07, .008, 10, 28, PI), m); k.rotation.set(0, PI / 2, PI / 2, "YXZ"); k.scale.y = .6; k.castShadow = true; g.add(k); }
  else { rod(g, m, .008, .22, 0, 0, .034); for (const q of [-.08, .08]) rod(g, m, .006, .03, 0, q, .017, "z"); }
}
let movers = [];
const move = (obj, prop, axis, to) => movers.push({ o: obj[prop], axis, from: obj[prop][axis], to });
function front(p, m, w, h, glassKind) { // a shutter with its lower-left corner at 0,0
  if (!glassKind) return panel(p, m, w - .006, h - .006, .02, w / 2, h / 2, 0);
  const f = .05; for (const x of [f / 2 + .003, w - f / 2 - .003]) panel(p, m, f, h - .006, .02, x, h / 2, 0);
  for (const y of [f / 2 + .003, h - f / 2 - .003]) panel(p, m, w - .1, f, .02, w / 2, y, 0);
  box(p, glass(glassKind), w - .1, h - .1, .006, w / 2, h / 2, 0);
}
const carcass = (p, w, h, d, y) => {
  const m = inner();
  for (const x of [.009, w - .009]) box(p, m, .018, h, d, x, y + h / 2, d / 2);
  for (const q of [.009, h - .009]) box(p, m, w - .036, .018, d, w / 2, y + q, d / 2);
  box(p, m, w - .036, h, .01, w / 2, y + h / 2, .006); return m;
};
function basket(p, w, y, h) {
  const m = metal("Steel"), g = group(p, w / 2, y, -.27), a = w / 2 - .05, b = .22;
  for (const q of [0, h / 2, h]) { for (const z of [-b, b]) rod(g, m, .004, a * 2, 0, q, z, "x"); for (const x of [-a, a]) rod(g, m, .004, b * 2, x, q, 0, "z"); }
  for (let i = 0; i <= 7; i++) { const x = -a + a * 2 * i / 7; rod(g, m, .0025, b * 2, x, 0, 0, "z"); for (const z of [-b, b]) rod(g, m, .0025, h, x, h / 2, z); }
}

// ---------- kitchen ----------
function run(parent, n, w, s, main) {
  const g = group(parent), low = finish(s.low), up = finish(s.up), hm = metal(s.metal), D = .56, L = n * w;
  const top = granite(s.top);
  box(g, std("plinth", { color: "#2a211b", roughness: .8 }), L, .1, .5, L / 2, .05, .25);
  box(g, top, L + .01, .04, .63, L / 2, .9, .315);
  const hob = main ? Math.floor(n / 2) : -1;
  for (let i = 0; i < n; i++) {
    const c = group(g, i * w, 0, 0), blind = main && s.shape === "L-shape" && i === 0;
    carcass(c, w, .78, D, .1);
    const kind = blind ? 0 : i === hob ? 1 : (i + (main ? 0 : 1)) % 3 === 2 ? 2 : i % 2;
    if (blind) front(group(c, 0, .1, D + .01), low, w, .78);
    else if (kind === 0) {
      box(c, inner(), w - .04, .016, D - .06, w / 2, .5, D / 2);
      const d = group(c, 0, .1, D + .011); front(d, low, w, .78); handle(d, s.handle, hm, w - .05, .6, .01, true); move(d, "rotation", "y", -1.75);
    } else {
      const hs = kind === 1 ? [.31, .27, .2] : [.42, .36]; let y = .1;
      hs.forEach((h, k) => { const d = group(c, 0, y, D + .011); front(d, low, w, h); handle(d, s.handle, hm, w / 2, h - .06, .01, false); if (!s.lite || k === 0) basket(d, w, .05, h * .45); move(d, "position", "z", D + .011 + .38 - k * .13); y += h; });
    }
    if (i === hob) {
      box(c, std("hob", { color: "#111213", roughness: .12, metalness: .3 }), w * .92, .012, .42, w / 2, .926, .33);
      for (const x of [.3, .7]) { rod(c, std("burn", { color: "#3a3c3d", metalness: .8, roughness: .5 }), .065, .02, w * x, .94, .33); const q = new T.Mesh(new T.TorusGeometry(.085, .007, 8, 28), cache.burn); q.rotation.x = PI / 2; q.position.set(w * x, .955, .33); c.add(q); }
      const st = metal("Steel"); box(c, st, w * .95, .05, .46, w / 2, 1.52, .23);
      const hood = new T.Mesh(new T.CylinderGeometry(.16, w * .62, .2, 4, 1), st); hood.rotation.y = PI / 4; hood.scale.z = .75; hood.position.set(w / 2, 1.645, .21); hood.castShadow = true; c.add(hood);
      box(c, st, .22, .62, .2, w / 2, 2.0, .14);
    } else if (!(main && s.shape === "L-shape" && i === 0 && false)) {
      const b = group(c, 0, 1.5, 0); carcass(b, w, .72, .33, 0); box(b, inner(), w - .04, .016, .28, w / 2, .36, .16);
      const cup = std("cup", { color: "#f4f1ea", roughness: .18, side: T.DoubleSide }); if (s.glass !== "None") for (let q = 0; q < 3; q++) {
        const k = new T.Mesh(new T.LatheGeometry([[0, 0], [.03, 0], [.034, .012], [.058, .045], [.066, .075]].map(v => new T.Vector2(...v)), 24), cup); k.position.set(w * (.22 + q * .28), .37, .17); k.castShadow = true; b.add(k);
        rod(b, q % 2 ? cup : metal("Steel"), .03, .13, w * (.3 + q * .2), .085, .16);
      }
      const d = group(b, 0, 0, .341); front(d, up, w, .72, s.glass === "None" ? null : s.glass); handle(d, s.handle, hm, w - .05, .15, .01, true);
      if (!blind) move(d, "rotation", "y", -1.7);
    }
  }
  if (main) { // sink and tap
    const i = n - 1, x = i * w + w / 2 - .02; box(g, metal("Steel"), w * .8, .012, .42, x, .922, .33); box(g, std("bowl", { color: "#6d7577", metalness: .9, roughness: .35 }), w * .68, .004, .32, x, .931, .34);
    rod(g, metal("Steel"), .012, .24, x, 1.04, .13); const t = new T.Mesh(new T.TorusGeometry(.06, .011, 10, 24, PI), metal("Steel")); t.rotation.y = -PI / 2; t.position.set(x, 1.16, .19); g.add(t);
  }
  return g;
}
const tiles = c => std("tile" + c, { roughness: .16, map: paint(128, 128, (g, w) => { g.fillStyle = "#b9b0a1"; g.fillRect(0, 0, w, w); g.fillStyle = c; g.fillRect(2, 2, 124, 60); g.fillRect(-64, 66, 126, 60); g.fillRect(66, 66, 126, 60); }) });
function roomFor(p, w, h, side) {
  const wall = plaster("wall", "#efe5d3"), fl = wooden("deodar");
  box(p, fl, 24, .06, 16, 0, -.03, 7.9); box(p, wall, 24, h, .08, 0, h / 2, -.05);
  if (side != null) box(p, wall, .08, h, 16, side - .05, h / 2, 7.9);
}
function kitchen(p, s, bare) {
  const W = s.size * .3048, n = Math.max(4, Math.round(W / .6)), w = W / n, L = s.shape === "L-shape";
  if (!bare) roomFor(p, W, 5, L ? -W / 2 : null);
  const tl = tiles(s.tile); const strip = (g, len) => { const m = tl.clone(); m.map = tl.map.clone(); m.map.repeat.set(len / .24, 2.5); m.map.needsUpdate = true; const b = box(g, m, len, .58, .01, len / 2, 1.21, .004); b.userData.own = true; };
  const a = run(p, n, w, s, true); a.position.x = -W / 2; strip(a, W);
  if (L) { const k = 3, b = run(p, k, .56, s, false); b.rotation.y = PI / 2; b.position.set(-W / 2, 0, .64 + k * .56); strip(b, k * .56); }
  return { target: [L ? -.2 : 0, 1.2, .5], dist: (L ? 4 : 3.2) + W * .95, yaw: L ? .45 : -.4, min: L ? -.2 : -1, max: L ? 1.15 : 1 };
}

// ---------- door ----------
function wallHole(p, w, h, base) {
  const m = plaster("wall2", "#e8dcc6"), X = 8, H = 5;
  for (const d of [-1, 1]) box(p, m, X, H, .14, d * (w / 2 + X / 2), H / 2, 0);
  box(p, m, w, H - base - h, .14, 0, (H + base + h) / 2, 0); if (base) box(p, m, w, base, .14, 0, base / 2, 0);
  box(p, wooden("deodar"), w + 16, .06, 14, 0, -.03, 5.3);
}
function door(p, s, bare) {
  const w = s.size * .3048, h = 2.1, f = .07, fr = finish(s.wood || (s.low === "walnut" ? "teak" : "walnut")), m = finish(s.low), hm = metal(s.metal);
  if (!bare) wallHole(p, w + f * 2, h + f, 0);
  for (const d of [-1, 1]) panel(p, fr, f, h + f, .18, d * (w / 2 + f / 2), (h + f) / 2, 0, .006); panel(p, fr, w, f, .18, 0, h + f / 2, 0, .006);
  const d = group(p, -w / 2, .01, .07), z = .018;
  const slab = (x, y, a, b, mat = m) => panel(d, mat, a, b, .035, x, y, 0);
  if (s.style === "Glass strip") { const g = .16, x = w * .68; slab((x - g / 2) / 2, h / 2, x - g / 2, h - .02); slab((x + g / 2 + w) / 2, h / 2, w - x - g / 2, h - .02); slab(x, .15, g, .3); slab(x, h - .16, g, .3); box(d, glass("Frosted"), g, h - .6, .012, x, h / 2, 0); }
  else if (s.style === "Panels") { // a real frame-and-panel door: stiles, rails and raised panels
    const a = .115; for (const x of [a / 2 + .003, w - a / 2 - .003]) slab(x, h / 2, a, h - .02);
    for (const [y, q] of [[.11, .2], [.93, .15], [2.02, .12]]) slab(w / 2, y, w - a * 2, q);
    for (const [y0, y1] of [[.21, .855], [1.005, 1.96]]) { box(d, m, w - a * 2, y1 - y0, .012, w / 2, (y0 + y1) / 2, 0); panel(d, m, w - a * 2 - .07, y1 - y0 - .07, .034, w / 2, (y0 + y1) / 2, 0, .013); }
  } else {
    slab(w / 2, h / 2, w - .006, h - .02);
    if (s.style === "Metal lines") for (const y of [.45, .85, 1.25, 1.65]) box(d, hm, w - .02, .012, .004, w / 2, y, z + .001);
  }
  for (const y of [.25, 1.05, 1.85]) { rod(d, hm, .011, .11, 0, y, .022); box(d, hm, .035, .1, .003, .02, y, z + .001); }
  if (s.handle === "Lever") { box(d, hm, .045, .22, .008, w - .07, 1.0, z + .004); rod(d, hm, .009, .05, w - .07, 1.03, z + .025, "z"); rod(d, hm, .01, .13, w - .125, 1.03, z + .05, "x"); }
  else if (s.handle === "Long bar") { rod(d, hm, .014, .7, w - .08, 1.05, z + .055); for (const y of [.78, 1.32]) rod(d, hm, .009, .055, w - .08, y, z + .027, "z"); }
  else { rod(d, hm, .032, .008, w - .07, 1.0, z + .004, "z"); rod(d, hm, .01, .04, w - .07, 1.0, z + .025, "z"); const k = new T.Mesh(new T.SphereGeometry(.032, 24, 16), hm); k.position.set(w - .07, 1, z + .06); k.castShadow = true; d.add(k); }
  if (s.bolt) { box(d, hm, .035, .24, .004, w - .07, 1.85, z + .002); rod(d, hm, .008, .27, w - .07, 1.88, z + .013); for (const y of [1.77, 1.85, 1.93]) box(d, hm, .032, .015, .022, w - .07, y, z + .011); rod(d, hm, .005, .03, w - .07, 1.8, z + .03, "z"); }
  move(d, "rotation", "y", -1.25);
  if (!bare) box(p, std("beyond", { color: "#7d5a48", roughness: 1 }), w + 1.6, 2.7, .05, 0, 1.35, -1.3);
  return { target: [0, 1.22, 0], dist: 4.9, yaw: .4, min: -1, max: 1 };
}

// ---------- window ----------
function win(p, s, bare) {
  const w = s.size * .3048, h = 1.25, y0 = .85, f = .07, m = finish(s.low), hm = metal(s.metal);
  if (!bare) wallHole(p, w + f * 2, h + f * 2, y0 - f);
  for (const d of [-1, 1]) panel(p, m, f, h + f * 2, .18, d * (w / 2 + f / 2), y0 + h / 2, 0, .006);
  for (const y of [y0 - f / 2, y0 + h + f / 2]) box(p, m, w, f, .18, 0, y, 0); box(p, m, w + .3, .035, .2, 0, y0 - f - .015, .1);
  if (!bare) { const sky = std("sky", { roughness: 1, emissive: "#ffffff", emissiveIntensity: .55, emissiveMap: paint(512, 256, skyArt), map: paint(512, 256, skyArt) }); box(p, sky, 7, 3.5, .02, 0, 1.75, -1.7); }
  const n = w > 1.5 ? 3 : 2, c = w / n, b = .055;
  for (let i = 0; i < n; i++) {
    const right = i === n - 1, d = group(p, right ? w / 2 : -w / 2 + i * c, y0, .06), k = right ? -1 : 1;
    for (const x of [b / 2 + .003, c - b / 2 - .003]) panel(d, m, b, h - .006, .035, k * x, h / 2, 0);
    for (const y of [b / 2 + .003, h - b / 2 - .003]) panel(d, m, c - b * 2, b, .035, k * c / 2, y, 0);
    box(d, glass(s.glass), c - b * 2, h - b * 2, .008, k * c / 2, h / 2, 0);
    if (s.style === "Grid") { box(d, m, .022, h - b * 2, .026, k * c / 2, h / 2, 0); for (const q of [1 / 3, 2 / 3]) box(d, m, c - b * 2, .022, .026, k * c / 2, h * q, 0); }
    handle(d, s.handle, hm, k * (c - .028), h / 2, .018, true); for (const y of [.2, h - .2]) rod(d, hm, .009, .09, 0, y, .02);
    move(d, "rotation", "y", k * -1.2);
  }
  if (s.mesh) { const mm = meshMat().clone(); mm.map = mm.map.clone(); mm.map.repeat.set(w * 14, h * 14); mm.map.needsUpdate = true; mm.depthWrite = false; box(p, mm, w, h, .002, 0, y0 + h / 2, -.05).userData.own = true; }
  return { target: [0, 1.4, 0], dist: 2.7 + w * .9, yaw: -.4, min: -1, max: 1 };
}
function skyArt(g, w, h) {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#7fc4e6"); q.addColorStop(.7, "#e4f4ee"); g.fillStyle = q; g.fillRect(0, 0, w, h);
  [["#a9cdb9", 150, 26], ["#6da787", 180, 20], ["#3f7f57", 212, 12]].forEach(([c, y, a], i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / (44 + i * 9) + i * 2) * a); g.lineTo(w, h); g.fill(); });
}

// ---------- the house you walk through ----------
function soft(p, m, w, h, d, x, y, z, r = .06) { // cushion-like box
  const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.quadraticCurveTo(a + r, -b - r, a + r, -b); s.lineTo(a + r, b); s.quadraticCurveTo(a + r, b + r, a, b + r); s.lineTo(-a, b + r); s.quadraticCurveTo(-a - r, b + r, -a - r, b); s.lineTo(-a - r, -b); s.quadraticCurveTo(-a - r, -b - r, -a, -b - r);
  const g = new T.ExtrudeGeometry(s, { depth: d - r, bevelEnabled: true, bevelSize: r / 2, bevelThickness: r / 2, bevelSegments: 6, curveSegments: 10 }); g.translate(0, 0, -(d - r) / 2);
  const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q); return q;
}
function holed(p, m, L, H, th, holes) { // wall along x from 0 to L with openings [x, y, w, h]
  let x = 0; for (const [hx, hy, w, h] of holes) {
    if (hx > x) box(p, m, hx - x, H, th, (x + hx) / 2, H / 2, 0);
    if (hy > 0) box(p, m, w, hy, th, hx + w / 2, hy / 2, 0);
    if (hy + h < H) box(p, m, w, H - hy - h, th, hx + w / 2, (H + hy + h) / 2, 0); x = hx + w;
  }
  if (x < L) box(p, m, L - x, H, th, (x + L) / 2, H / 2, 0);
}
function curtain(p, m, w, h, x, y, z) {
  const g = new T.PlaneGeometry(w, h, 60, 1), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) / w * 44) * .045);
  g.computeVertexNormals(); const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; p.add(q);
}
function leafShape(g, x, y, a, L, w, c, vein) {
  g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, -w, 0, w); q.addColorStop(0, c[0]); q.addColorStop(.5, c[1]); q.addColorStop(1, c[2]); g.fillStyle = q;
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * .25, -w, L * .7, -w * .85, L, 0); g.bezierCurveTo(L * .7, w * .85, L * .25, w, 0, 0); g.fill();
  g.strokeStyle = vein; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * .94, 0); for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { g.moveTo(L * i * .17, 0); g.lineTo(L * (i * .17 + .15), s * w * .5); } g.stroke(); g.restore();
}
const GREENS = [["#5d8a3f", "#456f2e", "#34571f"], ["#7ba552", "#5c873b", "#446a2a"], ["#4d7834", "#395f26", "#29481a"]];
const CARDS = {
  leaf: g => { g.strokeStyle = "#5a4a2c"; g.lineWidth = 3; for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * .55, x = 128 + Math.cos(a) * 95, y = 230 + Math.sin(a) * 180; g.beginPath(); g.moveTo(128, 246); g.quadraticCurveTo(128, 170, x, y); g.stroke(); for (let k = 0; k < 6; k++) { const t = .3 + k * .13; leafShape(g, 128 + (x - 128) * t, 246 + (y - 246) * t, a + (k % 2 ? .8 : -.8) + rnd() * .3, 44 + rnd() * 16, 13, GREENS[Math.floor(rnd() * 3)], "#a5c47e88"); } } },
  flower: g => { for (let i = 0; i < 6; i++) leafShape(g, 128, 128, rnd() * 6.3, 90, 20, GREENS[i % 3], "#a5c47e88"); for (let i = 0; i < 13; i++) { const x = 40 + rnd() * 176, y = 40 + rnd() * 176, a = rnd() * 6; for (let k = 0; k < 3; k++) leafShape(g, x, y, a + k * 2.1, 36, 21, [["#f27ab0", "#d63a83", "#b32066"], ["#e85a9b", "#c62873", "#97174f"]][i % 2], "#fbd0e288"); g.fillStyle = "#fff3cf"; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } },
  grass: g => { for (let i = 0; i < 42; i++) { const x = 30 + rnd() * 196, h = 90 + rnd() * 150, b = (rnd() - .5) * 90; g.fillStyle = ["#7f9f4a", "#6b8d3c", "#93ad5c", "#5a7a31"][i % 4]; g.beginPath(); g.moveTo(x - 4, 256); g.quadraticCurveTo(x + b * .3 - 2, 256 - h * .6, x + b, 256 - h); g.quadraticCurveTo(x + b * .3 + 4, 256 - h * .55, x + 4, 256); g.fill(); } }
};
function plants(p, kind, pts, upright) { // many small painted sprigs
  const map = cache["map" + kind] ||= paint(256, 256, CARDS[kind]), m = std("card" + kind, { map, alphaTest: .45, side: T.DoubleSide, roughness: .75, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: .1 });
  const geo = new T.PlaneGeometry(1, 1); if (upright) geo.translate(0, .5, 0);
  const q = new T.InstancedMesh(geo, m, pts.length), o = new T.Object3D(), c = new T.Color();
  pts.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); upright ? o.rotation.set(0, rnd() * PI, 0) : o.rotation.set((rnd() - .5) * 2, rnd() * 6.3, (rnd() - .5) * 2); o.scale.setScalar(s * (.7 + rnd() * .6)); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.setHSL(.12, .12, .62 + rnd() * .36)); });
  q.castShadow = !upright; q.receiveShadow = true; q.frustumCulled = false; p.add(q);
}
const near = (n, path, r, s) => Array.from({ length: n }, () => {
  const t = rnd() * (path.length - 1), i = Math.floor(t), f = t - i, a = path[i], b = path[i + 1], k = r * Math.sqrt(rnd()), u = rnd() * 6.3, v = rnd() * 2 - 1, q = Math.sqrt(1 - v * v);
  return [a[0] + (b[0] - a[0]) * f + Math.cos(u) * q * k, a[1] + (b[1] - a[1]) * f + v * k, a[2] + (b[2] - a[2]) * f + Math.sin(u) * q * k, s];
});
function tree(p, x, z, h) {
  rod(p, wooden("walnut"), .09, h, x, h / 2, z);
  const c = []; for (let i = 0; i < 9; i++) c.push([x + (rnd() - .5) * 1.7, h + rnd() * 1.4, z + (rnd() - .5) * 1.7]);
  plants(p, "leaf", c.flatMap(q => near(26, [q, q], .8, .62)));
}
function pot(p, x, z, k = 1) {
  const m = new T.Mesh(new T.LatheGeometry([[0, -.18], [.13, -.18], [.145, -.16], [.195, .15], [.21, .155], [.21, .185], [.19, .185], [.185, .15]].map(v => new T.Vector2(v[0] * k, v[1] * k)), 40), std("pot", { color: "#ece6dc", roughness: .45, side: T.DoubleSide })); m.position.set(x, .18 * k, z); m.castShadow = true; p.add(m);
  const leaf = new T.SphereGeometry(1, 12, 8), g = std("leaf", { roughness: .42, map: paint(64, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "#2f5a2b"); q.addColorStop(.25, "#4f8243"); q.addColorStop(.5, "#2f5a2b"); q.addColorStop(.75, "#4f8243"); q.addColorStop(1, "#2f5a2b"); c.fillStyle = q; c.fillRect(0, 0, w, h); c.strokeStyle = "#8fb27766"; for (let y = 0; y < h; y += 14) { c.beginPath(); c.moveTo(0, y); c.lineTo(w / 4, y + 16); c.lineTo(w / 2, y); c.lineTo(w * .75, y + 16); c.lineTo(w, y); c.stroke(); } }) }), stem = std("stem", { color: "#5c8449", roughness: .7 }); leaf.translate(0, 1, 0);
  box(p, std("soil", { color: "#4b3526", roughness: 1 }), .25 * k, .02, .25 * k, x, .32 * k, z);
  for (let i = 0; i < 15; i++) { // each stem leans out from the pot and carries one leaf
    const a = group(p, x, .33 * k, z), b = group(a), len = (.2 + rnd() * .55) * k; a.rotation.y = i * 2.4; b.rotation.z = .12 + rnd() * .5;
    rod(b, stem, .007 * k, len, 0, len / 2, 0); const l = new T.Mesh(leaf, g); l.scale.set(.012, .19 * k, .075 * k); l.position.y = len - .02; l.rotation.z = .15 + rnd() * .5; l.castShadow = true; b.add(l);
  }
}
function wardrobe(p, s) {
  const w = .6, h = 2.2, m = finish(s.low), hm = metal(s.metal);
  box(p, std("plinth", { color: "#2a211b", roughness: .8 }), w * 4, .08, .5, w * 2, .04, .26);
  const wear = ["#c9a7a0", "#e9ddcb", "#7b8fa3", "#b81f62", "#d9c29a", "#56433a"];
  for (let i = 0; i < 4; i++) {
    const c = group(p, i * w, 0, 0); carcass(c, w, h, .56, .08); carcass(c, w, .56, .56, 2.29);
    front(group(c, 0, 2.29, .571), m, w, .56);
    rod(c, metal("Steel"), .01, w - .05, w / 2, 2.1, .3, "x"); box(c, inner(), w - .04, .016, .5, w / 2, .75, .28);
    for (let q = 0; q < 6; q++) box(c, cloth("cl" + q, wear[q]), .05, .75 + (q * 7 + i * 3) % 4 * .1, .36, .1 + q * .078, 1.66, .3);
    const r = i % 2, d = group(p, (i + r) * w, .08, .571); d.scale.x = r ? -1 : 1;
    front(d, m, w, h); handle(d, s.handle, hm, w - .055, 1.05, .01, true); move(d, "rotation", "y", r ? 1.55 : -1.55);
  }
}
const BOARDS = ["teak", "sal", "deodar", "sheesham", "pine"];
function timber(p, s) { // sample boards against the wall; the chosen one comes forward
  box(p, metal("Black"), 2.5, .03, .03, 1.15, 1.5, .03); box(p, wooden("walnut"), 2.5, .07, .42, 1.15, .035, .24);
  BOARDS.forEach((k, i) => {
    const on = i === s.i, g = group(p, .25 + i * .45, .07, .3), m = wooden(k); panel(g, m, .36, 2.45, .055, 0, 1.215, 0, .004); g.rotation.x = -.1;
    if (on) { move(g, "position", "z", .6); move(g, "rotation", "x", -.02); move(g, "rotation", "y", .3); }
    const q = group(p, .25 + i * .45, .07, .5); panel(q, m, .16, .09, .24, 0, .045, .02, .003); // an offcut to see the end
  });
}
const PARTS = {
  timber,
  door: (p, s) => door(p, { ...s, size: 3.4 }, true), window: (p, s) => win(p, { ...s, size: 6 }, true),
  wardrobe, kitchen: (p, s) => kitchen(p, { ...s, shape: "Straight", size: 14, lite: true }, true)
};
// Soft shading in corners and under objects, worked out from the depth of the picture
const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const AO = `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 projInv; uniform float scaleY, aspect; uniform vec2 px;
vec3 at(vec2 u){ vec4 p = projInv * vec4(vec3(u, texture2D(tDepth, u).x) * 2. - 1., 1.); return p.xyz / p.w; }
void main(){
  vec3 P = at(vUv); if (-P.z > 30.) { gl_FragColor = vec4(1.); return; }
  vec3 r = at(vUv + vec2(px.x, 0.)) - P, l = P - at(vUv - vec2(px.x, 0.)), t = at(vUv + vec2(0., px.y)) - P, b = P - at(vUv - vec2(0., px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));
  float spin = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) * 6.283, sum = 0., R = clamp(.5 * scaleY * .5 / -P.z, .004, .22);
  for (int i = 0; i < TAPS; i++) {
    float k = (float(i) + .5) / float(TAPS), a = spin + k * 6.283 * 5.; vec2 u = vUv + vec2(cos(a) / aspect, sin(a)) * R * k; vec3 v = at(u) - P;
    float d = dot(v, v); sum += max(0., dot(v, n) - .004 + P.z * .0012) / (d + .012) * smoothstep(.36, .05, d);
  }
  gl_FragColor = vec4(vec3(max(0., 1. - sum * .5 / float(TAPS))), 1.);
}`;
const FINISH = `varying vec2 vUv; uniform sampler2D tColor, tAO, tDepth; uniform vec2 px; uniform float useAO;
float z(vec2 u){ return 1. / (1.0009 - texture2D(tDepth, u).x); }
void main(){
  vec4 c = texture2D(tColor, vUv); float ao = 1.;
  if (useAO > .5) { float s = 0., w = 0., d = z(vUv); for (int i = -2; i < 2; i++) for (int j = -2; j < 2; j++) { vec2 u = vUv + (vec2(float(i), float(j)) + .5) * px; float k = max(.001, 1. - abs(z(u) - d) / d * 22.); s += texture2D(tAO, u).r * k; w += k; } ao = s / w; }
  vec3 glow = vec3(0.); for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, q = sqrt(float(i) + .5) * 5.; glow += max(vec3(0.), texture2D(tColor, vUv + vec2(cos(a), sin(a)) * q * px).rgb - 1.3); }
  c.rgb = c.rgb * mix(vec3(ao), vec3(1.), .12 * vec3(1., .75, .6)) + min(glow / 12., vec3(1.5)) * .16;
  vec2 e = vUv - .5; c.rgb *= 1. - dot(e, e) * .34;
  gl_FragColor = vec4(c.rgb, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function house(host, first, onready) {
  let drawn = false;
  const small = innerWidth < 821, r = new T.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  let ratio = Math.min(devicePixelRatio, 1.5), mirror = !small, shade = true; r.setPixelRatio(ratio); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; host.append(r.domElement);
  const S = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .08, 90);
  const dome = new T.Mesh(new T.SphereGeometry(80, 32, 20), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, map: pixels(512, 256, (u, v) => { // v runs from the horizon side to overhead
    const e = Math.max(0, (.5 - v) * 2), c = Math.pow(Math.max(0, fbm(Math.abs(u - .5) * 26 + 3, v * 24, 5) - .47) * 3.1, 1.2) * Math.min(1, e * 5) * (1 - e * .5), k = Math.min(1, c), h = Math.pow(1 - e, 3.2);
    return [[86, 226], [142, 232], [201, 236]].map(([top, low]) => { const q = top + (low - top) * h; return q + (252 - q) * k; }).concat(0);
  })[0] })); dome.material.map.wrapS = T.RepeatWrapping; dome.rotation.y = 2.1; S.add(dome); dome.material.color.setScalar(1.25);
  S.environment = envFor(r); S.fog = new T.Fog("#dfe9ea", 24, 85);
  const hemi = new T.HemisphereLight("#eef4ff", "#a38b6c", .5); S.add(hemi);
  const sun = new T.DirectionalLight("#ffe3ba", 4.1); sun.position.set(12, 11.5, 8.5); sun.target.position.set(0, 1, -3.5); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 45 }); S.add(sun, sun.target);
  for (const [x, y, z, i] of [[0, 2.75, -2, 2.2], [1.4, 2.75, -5.6, 2.2], [0, 2.2, -8.9, 5]]) { const l = new T.PointLight("#ffdcae", i, 9, 1.6); l.position.set(x, y, z); S.add(l); }

  // ---- outside
  const lime = plaster("lime", "#f6f1e8"), stone = textured("stone", 1.1, 1.1, { roughness: .8, bumpScale: 1.6 }, 384, 384, (u, v) => { const n = fbm(u * 8, v * 8, 5) - .47, q = noise(u * 190, v * 190) - .5, l = 1 + n * .34 + q * .16; return [196 * l, 184 * l, 166 * l, 128 + n * 120 + q * 60]; }), teak = finish("teak"), wal = finish("walnut");
  const lawn = new T.Mesh(new T.PlaneGeometry(90, 90), textured("lawn", 1, 1, { roughness: 1, bumpScale: 3 }, 256, 256, (u, v) => { const n = fbm(u * 10, v * 10, 5) - .47, q = noise(u * 110, v * 110) - .5, l = 1 + n * .7 + q * .5; return [98 * l, 122 * l, 58 * l, 128 + q * 120]; })); for (const t of [cache.lawn.map, cache.lawn.bumpMap]) t.repeat.set(26, 26); lawn.rotation.x = -PI / 2; lawn.position.y = -.33; lawn.receiveShadow = true; S.add(lawn);
  for (let i = 0; i < 7; i++) box(S, stone, 1.9, .06, .95, 0, -.3, 3.1 + i * 1.15);
  box(S, stone, 3.4, .16, 1.9, 0, -.08, .95); box(S, stone, 4.2, .16, 2.6, 0, -.24, 1.3); box(S, stone, 10.4, .32, .5, 0, -.17, .1);
  const dw = 3.4 * .3048 + .14, ww = 6 * .3048 + .14, f = group(S, -5.2, 0, 0);
  holed(f, lime, 10.4, 3.3, .2, [[5.2 - 2.85 - ww / 2, .78, ww, 1.39], [5.2 - dw / 2, 0, dw, 2.17], [5.2 + 2.85 - ww / 2, .78, ww, 1.39]]);
  const f2 = group(S, -5.2, 3.3, -.3); holed(f2, lime, 10.4, 3, .2, [[4.1, .05, 2.6, 2.4], [7.6, .7, 1.8, 1.7]]);
  for (const [x, y, w, h] of [[.2, 4.55, 2.6, 2.4], [3.3, 4.85, 1.8, 1.7]]) {
    box(S, std("dusk", { color: "#e7c79c", roughness: 1, emissive: "#f3b873", emissiveIntensity: .35 }), w, h, .02, x, y, -.9); box(S, glass("Clear"), w, h, .02, x, y, -.3);
    for (const q of [-1, 0, 1]) box(S, teak, .07, h, .16, x + q * (w / 2 - .035), y, -.3); for (const q of [-1, 1]) box(S, teak, w, .07, .16, x, y + q * (h / 2 - .035), -.3);
  }
  box(S, stone, 7, .18, 1.75, 1.7, 3.3, .75); box(S, lime, 11.2, .22, 13.2, 0, 6.4, -5.4); // balcony slab and roof
  box(S, glass("Clear"), 6.8, .95, .02, 1.7, 3.9, 1.55); rod(S, teak, .035, 6.9, 1.7, 4.4, 1.55, "x"); for (let i = 0; i < 6; i++) rod(S, metal("Steel"), .016, 1, -1.7 + i * 1.36, 3.88, 1.55);
  for (let i = 0; i < 15; i++) box(S, teak, .07, 2.95, .1, -4.95 + i * .15, 4.82, -.08);
  for (const x of [-.95, .95]) { box(S, metal("Black"), .1, .3, .1, x, 2, .16); box(S, std("glow", { color: "#ffe2b0", emissive: "#ffc983", emissiveIntensity: 5 }), .07, .2, .07, x, 2, .18); }
  const vine = [[-1.75, -.2, .35], [-1.7, 1.4, .3], [-1.6, 2.6, .4], [-1.5, 3.3, 1.1], [.2, 3.45, 1.75], [1.4, 3.35, 1.8]];
  plants(S, "flower", near(small ? 240 : 420, vine, .36, .3)); plants(S, "leaf", near(130, vine, .3, .32));
  rod(S, wal, .035, 3.4, -1.75, 1.4, .3);
  for (const s of [-1, 1]) plants(S, "leaf", near(small ? 130 : 230, [[s * 2.3, -.12, .75], [s * 5.2, -.08, .75]], .3, .42));
  const tufts = []; while (tufts.length < (small ? 900 : 3200)) { const x = (rnd() - .5) * 15, z = 1.2 + rnd() * rnd() * 11; if (Math.abs(x) > (z < 2.8 ? 2.25 : 1.05)) tufts.push([x, -.34, z, .17]); } plants(S, "grass", tufts, true);
  pot(S, 1.35, 1.2, 1.1); pot(S, -1.25, 1.35, .7);
  [[-7.5, -1, 3.4], [7.8, .5, 3], [9, -4.5, 2.6], [8, -8, 3], [-8.5, 5, 2.6], [11, -1.8, 3.6]].forEach(q => tree(S, ...q));
  plants(S, "leaf", near(small ? 160 : 300, [[7.2, .1, 0], [7.2, .1, -8]], .6, .7));

  // ---- inside: one long room with the kitchen at the end
  const room = plaster("room", "#efe7da"), marble = textured("marble", 1.2, 1.2, { roughness: .2, bumpScale: 0 }, 768, 768, (u, v) => { // polished tiles, 1.2 m square
    const w = fbm(u * 4, v * 4, 4), a = Math.abs(fbm(u * 3 + w * 1.8, v * 3 + 7, 5) - .48), b = Math.abs(fbm(u * 6 + 20, v * 6 + w * 2, 4) - .47), t = Math.exp(-a * 60) * .34 + Math.exp(-b * 90) * .16, l = 1 + (w - .47) * .1, e = Math.min(u, v, 1 - u, 1 - v) < .0016 ? .62 : 1;
    return [[232, 172], [224, 154], [211, 134]].map(([p, q]) => (p + (q - p) * t) * l * e).concat(128);
  }); marble.userData.fix = true;
  const seen2 = { tMirror: { value: null }, screen: { value: new T.Vector2(1, 1) }, amount: { value: 0 } };
  marble.onBeforeCompile = sh => { // adds a soft mirror image of the room to the floor
    Object.assign(sh.uniforms, seen2); sh.fragmentShader = "uniform sampler2D tMirror; uniform vec2 screen; uniform float amount;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", `
      if (amount > 0. && vNormal.y > -2.) { vec2 m = gl_FragCoord.xy / screen; m.y = 1. - m.y; vec3 q = vec3(0.); for (int i = 0; i < 9; i++) { float a = float(i) * 2.4; q += texture2D(tMirror, m + vec2(cos(a), sin(a) * 2.2) * sqrt(float(i)) * .0016).rgb; }
      float f = .07 + .75 * pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 4.); outgoingLight = mix(outgoingLight, q / 9., clamp(f, 0., .6) * amount); }
      #include <opaque_fragment>`);
  };
  const ground = box(S, marble, 8.4, .1, 11.4, 0, -.05, -5.75); box(S, std("ceil", { color: "#fffaf2", roughness: 1 }), 8.4, .15, 11.6, 0, 3.2, -5.7);
  const rw = group(S, 4.1, 0, -11.3); rw.rotation.y = -PI / 2; holed(rw, room, 11.3, 3.2, .2, [[11.3 - 3.4 - ww / 2, .78, ww, 1.39]]);
  box(S, room, .2, 3.2, 11.3, -4.1, 1.6, -5.65); box(S, room, 8.4, 3.2, .2, 0, 1.6, -11.45);
  for (const s of [-1, 1]) { box(S, room, 1.7, 3.2, .2, s * 3.35, 1.6, -8.5); box(S, room, .2, 3.2, 2.8, s * 2.6, 1.6, -9.9); box(S, teak, .1, 2.75, .3, s * 2.48, 1.375, -8.5); }
  box(S, room, 5.2, .45, .2, 0, 2.98, -8.5); box(S, teak, 5.06, .1, .3, 0, 2.73, -8.5);
  for (const x of [-4, 4]) box(S, teak, .03, .1, 8.4, x, .05, -4.3);
  for (const x of [-1.6, 1.6]) box(S, std("cove", { color: "#fff", emissive: "#ffe2b8", emissiveIntensity: 3 }), .06, .03, 7.4, x, 3.11, -4.4);
  // living area by the window
  const linen = cloth("linen", "#e6dccd"), pink = cloth("pinkc", "#a62a5c"), blue = cloth("bluec", "#7f9fae");
  const so = group(S, 3.4, 0, -3.4); so.rotation.y = -PI / 2;
  soft(so, linen, 2.3, .26, .9, 0, .27, 0); soft(so, linen, 2.3, .5, .2, 0, .5, -.38); for (const s of [-1, 1]) { soft(so, linen, .2, .46, .9, s * 1.14, .38, 0); soft(so, linen, 1, .16, .72, s * .52, .46, .06); }
  soft(so, pink, .42, .4, .14, -.75, .7, -.16, .07).rotation.x = -.25; soft(so, blue, .4, .38, .14, .78, .68, -.16, .07).rotation.x = -.25; for (const x of [-1, 1]) for (const z of [-.35, .35]) rod(so, wal, .025, .14, x, .07, z);
  const rug = std("rug", { roughness: 1, map: paint(256, 256, (g, w) => { g.fillStyle = "#e4d2bd"; g.fillRect(0, 0, w, w); g.strokeStyle = "#a9586e"; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, w - 24); g.lineWidth = 2; g.strokeRect(24, 24, w - 48, w - 48); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.save(); g.translate(48 + i * 40, 48 + j * 40); g.rotate(PI / 4); g.strokeRect(-9, -9, 18, 18); g.restore(); } }) });
  box(S, rug, 2, .02, 2.9, 1.75, .01, -3.4); const tb = group(S, 1.9, 0, -3.4); rod(tb, wal, .42, .05, 0, .36, 0); for (let i = 0; i < 3; i++) rod(tb, wal, .02, .34, Math.cos(i * 2.1) * .28, .17, Math.sin(i * 2.1) * .28); rod(tb, std("vase", { color: "#dfe9e6", roughness: .2 }), .05, .2, .05, .48, 0);
  plants(tb, "flower", near(16, [[.05, .68, 0], [.05, .72, 0]], .09, .22));
  const cw = group(S, 3.86, 0, -3.4); cw.rotation.y = -PI / 2; const drape = std("drape", { color: "#fbf5ea", roughness: 1, side: T.DoubleSide, emissive: "#ffe9c8", emissiveIntensity: .12 }); for (const s of [-1, 1]) curtain(cw, drape, .55, 2.5, s * 1.32, 1.35, .06); rod(cw, metal("Brass"), .018, 3.5, 0, 2.62, .06, "x");
  pot(S, 3.4, -1.3, 1.25); pot(S, -3.45, -7.6, 1.3);
  for (const [x, z] of [[-.9, -9.4], [.9, -9.4]]) { rod(S, metal("Black"), .006, .7, x, 2.8, z); const q = new T.Mesh(new T.SphereGeometry(.13, 24, 14, 0, PI * 2, 0, PI / 2), metal("Brass")); q.position.set(x, 2.36, z); S.add(q); const b = new T.Mesh(new T.SphereGeometry(.055, 14, 10), std("glow")); b.position.set(x, 2.38, z); S.add(b); }

  // ---- parts that change with the designs
  const spots = { timber: [group(S, -3.98, 0, -.86)], door: [group(S, 0, 0, 0)], window: [group(S, 4.1, 0, -3.4), group(S, -2.85, 0, 0), group(S, 2.85, 0, 0)], wardrobe: [group(S, -4, 0, -3.9)], kitchen: [group(S, 0, 0, -11.3)] };
  spots.window[0].rotation.y = -PI / 2; spots.wardrobe[0].rotation.y = spots.timber[0].rotation.y = PI / 2; for (const g of [spots.door[0], ...spots.window]) g.scale.z = 1.25;
  const live = {}; let dirty = true;
  function set(k, state) {
    const was = live[k]; live[k] = { sets: [], open: was && k !== "timber" ? was.open : 0, want: k === "timber" ? 1 : was ? was.want : 0 };
    for (const g of spots[k]) {
      while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); } }); }
      const keep = movers; movers = []; PARTS[k](group(g), state); live[k].sets.push(movers); movers = keep;
    }
    pose(k); dirty = true; wake();
  }
  const pose = k => { const a = live[k], s = k === "door" ? -1 : 1; for (const m of a.sets[0]) m.o[m.axis] = m.from + (m.to - m.from) * a.open * s; r.shadowMap.needsUpdate = true; };

  // ---- the walk
  const KEYS = [[1.1, 1.5, 5.6, 0, 1.35, 0], [.8, 1.45, 4.5, 0, 1.3, 0], [-.7, 1.5, -1.75, -4, 1.22, -1.9], [-1.9, 1.55, -2.7, 4, 1.42, -3.45], [1.5, 1.5, -4.7, -4, 1.38, -5.1], [-2.55, 1.24, -5.35, -3.42, 1.13, -5.7], [.1, 1.6, -4.7, .25, 1.35, -11]];
  const VIA = { 1: [[0, 1.5, 1.3, 0, 1.5, -6], [0, 1.6, -.9, -1.5, 1.5, -5]], 2: [[-.6, 1.6, -2.2, -.2, 1.5, -8]] };
  const ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const at = p => {
    const i = Math.min(KEYS.length - 1, Math.floor(p)), f = p - i; if (i === KEYS.length - 1) return KEYS[i];
    const t = calm ? (f > .7 ? 1 : 0) : ease(Math.min(1, Math.max(0, (f - .3) / .7))), pts = [KEYS[i], ...(VIA[i] || []), KEYS[i + 1]], q = t * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(q));
    return mix(pts[j], pts[j + 1], q - j);
  };
  let p = 0, now = KEYS[0].slice(), W = 1, H = 1, raf = 0, seen = true, last = 0, mx = 0, my = 0;
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), flat = new T.Scene(), eye = new T.Camera(); quad.frustumCulled = false; flat.add(quad);
  const rt = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, ...o });
  const full = rt(1, 1, { samples: small ? 2 : 4, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType) }), half = new T.WebGLRenderTarget(1, 1), flip = rt(1, 1);
  const pass = (fragmentShader, uniforms, defines = {}) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false });
  const ao = pass(AO, { tDepth: { value: full.depthTexture }, projInv: { value: cam.projectionMatrixInverse }, scaleY: { value: 1 }, aspect: { value: 1 }, px: { value: new T.Vector2() } }, { TAPS: small ? 12 : 22 });
  const end = pass(FINISH, { tColor: { value: full.texture }, tAO: { value: half.texture }, tDepth: { value: full.depthTexture }, px: { value: new T.Vector2() }, useAO: { value: 1 } });
  seen2.tMirror.value = flip.texture;
  const under = cam.clone(); let indoors = null, outdoors = null;
  const look = dir => { // photographs the surroundings once, so brass, glass and stone reflect this house
    const c = new T.WebGLCubeRenderTarget(256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), k = new T.CubeCamera(.1, 90, c); k.position.set(...dir); S.add(k); k.update(r, S); S.remove(k);
    const g = new T.PMREMGenerator(r), t = g.fromCubemap(c.texture).texture; g.dispose(); c.dispose(); return t;
  };
  const draw = () => {
    if (!outdoors) { outdoors = look([1, 2, 7]); S.environment = outdoors; indoors = look([-.2, 1.5, -4]); S.environment = indoors; indoors = look([-.2, 1.5, -4]); }
    const inside = cam.position.z < -.05, dim = Math.min(1, Math.max(0, (1.2 - cam.position.z) / 2.6));
    S.environment = inside ? indoors : outdoors; hemi.intensity = .5 - dim * .2; r.toneMappingExposure = .82 + dim * .12;
    seen2.amount.value = 0;
    if (mirror && cam.position.z < .6) {
      under.copy(cam); under.position.y = -cam.position.y; under.up.set(0, 1, 0); under.lookAt(now[3], -now[4], now[5]); if (cam.view) under.setViewOffset(W, H, cam.view.offsetX, -cam.view.offsetY, W, H);
      ground.visible = lawn.visible = false; r.setRenderTarget(flip); r.clear(); r.render(S, under); ground.visible = lawn.visible = true; seen2.amount.value = 1;
    }
    r.setRenderTarget(full); r.clear(); r.render(S, cam);
    if (shade) { quad.material = ao; ao.uniforms.scaleY.value = cam.projectionMatrix.elements[5]; r.setRenderTarget(half); r.render(flat, eye); }
    end.uniforms.useAO.value = shade ? 1 : 0; quad.material = end; r.setRenderTarget(null); r.render(flat, eye);
  };
  // if this device is slow, quietly give up the most expensive effects first
  let slow = 0, frames = 0;
  const pace = dt => { if (++frames < 12) return; slow = slow * .92 + dt * .08; if (slow > .036) { if (mirror) mirror = false; else if (ratio > 1) ratio = Math.max(1, ratio * .75); else if (shade) shade = false; else if (ratio > .7) ratio = .7; else return; slow = 0; frames = 0; size(); } };
  const size = () => {
    W = host.clientWidth || 1; H = host.clientHeight || 1; r.setPixelRatio(ratio); r.setSize(W, H, false); cam.aspect = W / H;
    const a = Math.floor(W * ratio), b = Math.floor(H * ratio); full.setSize(a, b); half.setSize(a >> 1, b >> 1); if (mirror) flip.setSize(a >> 1, b >> 1);
    seen2.screen.value.set(a, b); ao.uniforms.px.value.set(1 / a, 1 / b); ao.uniforms.aspect.value = W / H; end.uniforms.px.value.set(2 / a, 2 / b); cam.aspect = W / H; cam.fov = W / H < .8 ? 62 : W / H < 1.2 ? 54 : 45;
    W > 820 ? cam.setViewOffset(W, H, -W * .15, 0, W, H) : cam.setViewOffset(W, H, 0, H * .19, W, H); dirty = true; wake();
  };
  const tick = ms => {
    raf = 0; if (!seen || document.hidden) return; const dt = Math.min(.05, (ms - last) / 1000 || .016); if (last) pace(dt); last = ms;
    const goal = at(p), k = calm ? 1 : 1 - Math.exp(-dt * 7); let busy = false;
    now = now.map((v, i) => { const d = goal[i] - v; if (Math.abs(d) > .0008) busy = true; return v + d * k; });
    live.door.want = p > 1.32 ? 1 : p > .9 ? .06 : 0;
    for (const n in live) { const a = live[n], d = a.want - a.open; if (Math.abs(d) > .002) { a.open += d * (calm ? 1 : 1 - Math.exp(-dt * 5)); pose(n); busy = true; } }
    if (busy || dirty) { cam.position.set(now[0] + mx * .12, now[1] - my * .06, now[2]); cam.lookAt(now[3], now[4], now[5]); cam.updateMatrixWorld(); draw(); dirty = false; if (!drawn) { drawn = true; setTimeout(() => { host.classList.add("ready"); dirty = true; wake(); onready && onready(); }, 60); } }
    if (busy) wake(); else last = 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  if (!calm && matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; dirty = true; wake(); }, { passive: true });
  const ro = new ResizeObserver(size); ro.observe(host); const io = new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; if (seen) { dirty = true; wake(); } }); io.observe(host);
  document.addEventListener("visibilitychange", () => { dirty = true; wake(); }); size();
  for (const k in first) set(k, first[k]);
  return { set, walk(v) { p = v; wake(); }, open(k, on) { live[k].want = on ? 1 : 0; wake(); } };
}

// ---------- designer ----------
const BUILD = { kitchen, door, window: win };
function designer(host) {
  const s = stage(host, { fov: 30, aspect: 1.45, sun: [2.6, 4.6, 5.5], exposure: .9 });
  let g = null, open = 0, want = 0;
  const pose = () => { for (const m of movers) m.o[m.axis] = m.from + (m.to - m.from) * open; };
  s.onframe = () => { if (Math.abs(want - open) < .002) { open = want; pose(); return false; } open += (want - open) * (calm ? 1 : .09); pose(); return true; };
  const build = (mode, state) => {
    if (g) { s.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); } }); }
    movers = []; g = group(s.scene); return BUILD[mode](g, state);
  };
  const frame = (o, turn) => { s.v.target.set(...o.target); s.v.dist = o.dist; s.v.min = o.min; s.v.max = o.max; if (turn) { s.v.yaw = o.yaw; s.v.pitch = .16; s.v.zoom = 1; } s.clampView(); };
  return {
    show(mode, state, turn) { frame(build(mode, state), turn); pose(); s.wake(); },
    open(on) { want = on ? 1 : 0; s.wake(); },
    zoom(k) { s.v.zoom = Math.min(2.2, Math.max(.8, s.v.zoom * k)); s.wake(); },
    turn(k) { s.v.yaw += k; s.clampView(); },
    pictures(mode, states) { return states.map(st => { const o = build(mode, st), z = s.v.zoom; s.v.zoom = 1.12; frame(o, false); const u = s.snap(480, 320, o.yaw); s.v.zoom = z; return u; }); }
  };
}
// ---------- showroom: one real-size 3D model for every design in the catalogue ----------
Object.assign(METALS, { "Antique brass": ["#7c6036", .44], "Rose gold": ["#e39c82", .22], Chrome: ["#e4e7e9", .07] });
const both = k => std("s" + k, { color: k === "Brass" ? "#f0bd62" : METALS[k][0], metalness: k === "Black" ? .6 : 1, roughness: METALS[k][1], side: T.DoubleSide });
const put3 = (p, g, m, x = 0, y = 0, z = 0) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.castShadow = !m.transparent; q.receiveShadow = true; p.add(q); return q; };
const tube = (p, m, pts, r, closed = false) => put3(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v => new T.Vector3(...v)), closed, "catmullrom", .5), 140, r, 16, closed), m);
function turned(p, m, prof, x, y, z, axis = "y", seg = 48) { // a shape made on a lathe; prof is [radius, height] pairs
  const q = put3(p, new T.LatheGeometry(prof.map(v => new T.Vector2(Math.max(.00001, v[0]), v[1])), seg), m, x, y, z);
  if (axis === "z") q.rotation.x = PI / 2; if (axis === "x") q.rotation.z = -PI / 2; return q;
}
function cut2(p, m, draw, d, x = 0, y = 0, z = 0, b = .0008) { // a flat shape cut from a plate
  const s = new T.Shape(); draw(s); return put3(p, new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 28 }), m, x, y, z);
}
const ball = (p, m, r, x, y, z) => put3(p, new T.SphereGeometry(r, 36, 24), m, x, y, z);
const screw = (p, m, x, y, z) => { turned(p, m, [[.0042, 0], [.0038, .0008], [.002, .0016], [0, .0018]], x, y, z, "z", 20); box(p, metal("Black"), .0055, .0008, .0004, x, y, z + .0017).rotation.z = .6; };
const strap = (p, m, r, x, y, z, w = 3, t = .0022) => { const q = put3(p, new T.TorusGeometry(r, t, 10, 24, PI), m, x, y, z); q.rotation.x = PI / 2; q.scale.z = w; return q; };
const crystal = () => std("crystal", { color: "#eaf6fb", roughness: .02, metalness: .25, transparent: true, opacity: .62, flatShading: true, side: T.DoubleSide });
function ribbed(p, m, r, L, n, deep, twist, y = 0) { // a fluted or twisted rod standing along y
  const g = new T.CylinderGeometry(r, r, L, n * 10, 160, true), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), q = r * (1 + deep * Math.cos(n * a + P.getY(i) * twist)); P.setX(i, Math.cos(a) * q); P.setZ(i, Math.sin(a) * q); }
  g.computeVertexNormals(); return put3(p, g, m, 0, y, 0);
}
const feet = (p, m, L, z, r = .005) => { for (const y of [-L / 2, L / 2]) { rod(p, m, r, z, 0, y, z / 2, "z"); turned(p, m, [[r * 1.9, 0], [r * 1.9, .0015], [r * 1.2, .004]], 0, y, 0, "z"); } };
const petals = (p, m, n, R, r, z, flat = .4) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = ball(p, m, r, Math.cos(a) * R, Math.sin(a) * R, z); q.scale.set(1.35, .72, flat); q.rotation.z = a; } };

function bolt(p, m, L, o = {}) { // tower bolt; aldrops use the same parts turned on their side
  const w = o.w || .032, r = o.r || .005, z = r + .0045, n = o.n || 3, flat = o.flat;
  if (!o.bare) o.fancy ? cut2(p, m, s => { const a = w / 2, h = L / 2; s.moveTo(-a, -h); s.quadraticCurveTo(-a * .2, -h - .004, 0, -h - .022); s.quadraticCurveTo(a * .2, -h - .004, a, -h); s.lineTo(a, h); s.lineTo(-a, h); }, .0014) : panel(p, m, w, L, .002, 0, 0, .001, .0006);
  const rodL = L * .97, up = L * .07; flat ? panel(p, m, r * 2.3, rodL, r * 1.3, 0, up, z, .0008) : rod(p, m, r, rodL, 0, up, z);
  for (let i = 0; i < n; i++) { const y = -L * .36 + L * .8 * i / (n - 1);
    if (flat) { panel(p, m, r * 3.5, .013, .002, 0, y, z + r * .9, .0005); for (const s of [-1, 1]) box(p, m, .002, .013, z + r * .8, s * r * 1.7, y, (z + r * .8) / 2); } else strap(p, m, r + .002, 0, y, z - r * .4, 3.6);
    if (o.bare) panel(p, m, w, .015, .002, 0, y, .001, .0005);
    for (const s of [-1, 1]) screw(p, m, s * w * .36, y + (o.bare ? 0 : .012), .002);
  }
  const ky = -L * .2, kz = z + r; o.fancy ? turned(p, m, [[.004, 0], [.003, .007], [.007, .011], [.0095, .017], [.007, .023], [.003, .025], [.004, .028], [0, .031]], 0, ky, kz - .002, "z") : o.hasp || (rod(p, m, r * .7, .014, 0, ky, kz + .005, "z"), ball(p, m, r * 1.35, 0, ky, kz + .015));
  const c = L / 2 + .03; panel(p, m, w, .02, .002, 0, c, .001, .0005); flat ? (panel(p, m, r * 3.5, .013, .002, 0, c, z + r * .9, .0005), [-1, 1].forEach(s => box(p, m, .002, .013, z + r * .8, s * r * 1.7, c, (z + r * .8) / 2))) : strap(p, m, r + .002, 0, c, z - r * .4, 3.6);
  for (const s of [-1, 1]) screw(p, m, s * w * .36, c, .002);
}
function aldrop(p, m, L, o = {}) {
  const g = group(p); g.rotation.z = -PI / 2; const r = o.r || .006, w = o.w || .036; bolt(g, m, L, { ...o, r, w, bare: true, hasp: true, n: o.n || 2 });
  const z = r * 2 + .006, y = -L * .02, h = o.long || .075; // the flat arm that takes the lock
  cut2(p, m, s => { s.moveTo(-.013, .01); s.lineTo(.013, .01); s.lineTo(.013, -h + .015); s.absarc(0, -h + .015, .013, 0, PI, true); s.lineTo(-.013, .01); const q = new T.Path(); q.absellipse(0, -h + .02, .0052, .011, 0, 2 * PI); s.holes.push(q); }, .003, y, 0, z - .002);
  turned(p, m, [[r * 1.5, -.016], [r * 1.5, .016]], y, 0, r + .0045, "x");
  panel(p, m, .034, .046, .002, y, -h + .02, .001, .0005); const k = put3(p, new T.TorusGeometry(.0105, .0026, 12, 30, PI), m, y, -h + .02, z - .001); k.setRotationFromMatrix(TURN);
  for (const s of [-1, 1]) { rod(p, m, .0026, z, y, -h + .02 + s * .0105, z / 2, "z"); screw(p, m, y + s * .012, -h + .02 + s * .017, .002); }
  if (o.fancy) turned(p, m, [[r, 0], [r * .7, .004], [r * 1.8, .012], [r * 1.3, .021], [0, .028]], -L * .413, 0, r + .0045, "x").scale.y = -1;
}
const END = { // ends for curtain pipes, drawn along +y from the end of the pipe
  Ball: (g, m) => { turned(g, m, [[.015, 0], [.015, .008], [.008, .012], [.008, .018]], 0, 0, 0); ball(g, m, .024, 0, .038, 0); },
  Crystal: (g, m) => { turned(g, m, [[.015, 0], [.016, .008], [.009, .013], [.014, .02]], 0, 0, 0); put3(g, new T.IcosahedronGeometry(.028, 1), crystal(), 0, .044, 0); },
  Bud: (g, m) => { turned(g, m, [[.015, 0], [.016, .007], [.008, .013], [.012, .018], [.024, .036], [.022, .052], [.01, .07], [.003, .08], [0, .084]], 0, 0, 0); for (let i = 0; i < 6; i++) { const a = i * PI / 3, q = ball(g, m, .012, Math.cos(a) * .017, .036, Math.sin(a) * .017); q.scale.set(.8, 1.9, .8); } },
  Cap: (g, m) => turned(g, m, [[.0155, 0], [.0185, .001], [.0185, .014], [.016, .018], [0, .0185]], 0, 0, 0),
  Spear: (g, m) => { turned(g, m, [[.015, 0], [.016, .008], [.008, .012], [.013, .018], [.007, .023]], 0, 0, 0); const q = turned(g, m, [[.006, 0], [.021, .022], [.014, .045], [0, .082]], 0, .022, 0); q.scale.z = .45; },
  Cube: (g, m) => { turned(g, m, [[.015, 0], [.015, .01]], 0, 0, 0); panel(g, m, .036, .036, .036, 0, .028, 0, .002); },
  Trumpet: (g, m) => turned(g, m, [[.0155, 0], [.016, .006], [.0125, .012], [.013, .03], [.018, .046], [.031, .06], [.031, .063], [.012, .061], [0, .058]], 0, 0, 0),
  Ribbed: (g, m) => { turned(g, m, [[.015, 0], [.016, .008], [.008, .013], [.008, .018]], 0, 0, 0); for (let i = 0; i < 12; i++) { const q = put3(g, new T.TorusGeometry(.0165, .0062, 12, 32), m, 0, .04, 0); q.rotation.y = i * PI / 12; } },
  Ring: (g, m) => { turned(g, m, [[.015, 0], [.016, .008], [.007, .013], [.007, .02]], 0, 0, 0); put3(g, new T.TorusGeometry(.021, .0048, 16, 48), m, 0, .043, 0); ball(g, m, .008, 0, .043, 0); },
  Leaf: (g, m) => { turned(g, m, [[.015, 0], [.016, .008], [.007, .014], [.006, .022]], 0, 0, 0); for (const [a, k] of [[0, 1], [.75, .72], [-.75, .72]]) { const q = group(g, 0, .018, 0); q.rotation.z = a; q.scale.setScalar(k); cut2(q, m, s => { s.moveTo(0, 0); s.quadraticCurveTo(.022, .026, 0, .066); s.quadraticCurveTo(-.022, .026, 0, 0); }, .003, 0, 0, -.0015); rod(q, m, .0016, .05, 0, .026, .002); } }
};
const finial = (p, k, m, x, z, dir, y = 0) => { const g = group(p, x, y, z); g.rotation.z = -dir * PI / 2; END[k](g, m); };
const hold = (p, m, x, z, r = .013, y = 0) => { turned(p, m, [[.026, 0], [.026, .003], [.02, .006], [.009, .009]], x, y - .012, 0, "z"); rod(p, m, .0065, z, x, y - .012, z / 2, "z"); const q = put3(p, new T.TorusGeometry(r + .003, .0032, 12, 36, PI * 1.25), m, x, y, z); q.rotation.set(0, PI / 2, 0); q.rotation.z = 0; q.rotation.order = "YXZ"; q.rotation.z = PI * .88; };
function pipe(p, m, kind, L, x = 0, y = 0, z = .07) {
  const g = group(p, x, y, z); g.rotation.z = PI / 2;
  if (kind === "Fluted") ribbed(g, m, .0132, L, 14, .07, 0); else if (kind === "Twisted") ribbed(g, m, .0135, L, 5, .13, 170);
  else if (kind === "Square") panel(g, m, .022, L, .022, 0, 0, 0, .0015); else if (kind === "Wood") put3(g, lay(new T.CylinderGeometry(.0155, .0155, L, 40), wooden("teak"), .03, L, .03), wooden("teak"));
  else if (kind === "Beaded") for (let i = 0, n = Math.round(L / .017); i < n; i++) ball(g, m, .0125, 0, -L / 2 + .0085 + i * .017, 0).scale.y = .8;
  else rod(g, m, .0125, L, 0, 0, 0).geometry = new T.CylinderGeometry(.0125, .0125, L, 40);
}
const arm = (p, m, L, w = .024, t = .003) => { panel(p, m, w, L, t, 0, -L / 2, t / 2, .0006); const q = group(p, 0, -t / 2, 0); q.rotation.x = -PI / 2; panel(q, m, w, L, t, 0, -L / 2, 0, .0006); q.children[0].position.y = -L / 2; q.rotation.x = PI / 2 * -1; for (const k of [.3, .55, .82]) screw(p, m, 0, -L * k, t); };
function slab(p, layers, tint, t, face) { // a corner offcut of board, so the layers can be seen
  const w = .17, d = .13, F = .0007, n = layers, h = (t - F * 2) / n; box(p, face, w, F, d, 0, t - F / 2, 0); box(p, face, w, F, d, 0, F / 2, 0);
  for (let i = 0; i < n; i++) { const C = rgb(tint[i % tint.length]), m = textured("ply" + tint[i % tint.length] + i % 2, .05, .05, { roughness: .85, bumpScale: 1 }, 192, 192, (u, v) => { const q = i % 2 ? noise(u * 90, v * 90) : noise(u * 14, v * 170), l = .82 + q * .34; return [C[0] * l, C[1] * l, C[2] * l, 90 + q * 90]; }); box(p, m, w, h, d, 0, F + h * (i + .5), 0); }
}
const veneer = (k, c) => { if (!cache["v" + k]) { const [map, bumpMap] = woodMap("pine"); std("v" + k, { map: woodMap(c ? "deodar" : k)[0], bumpMap, bumpScale: .3, roughness: .6, color: c || "#ffffff" }).userData.uv = [.6, 1.6]; } return cache["v" + k]; };
const PLIES = { 4: 3, 6: 5, 9: 7, 12: 9, 18: 13, 25: 17 };
const TINTS = { Clear: ["#b9dccf", .2, "#3f8f79"], Extra: ["#eef6f7", .16, "#a9ccd4"], Bronze: ["#7a5230", .42, "#5a3a1f"], Grey: ["#565d62", .44, "#3b4145"], Black: ["#121416", .72, "#0b0c0d"], Green: ["#3f8f6c", .36, "#1f6a4c"], Blue: ["#1c62b4", .46, "#1c4f86"], Sea: ["#4fb3b5", .3, "#2a8789"], Amber: ["#d08a1f", .4, "#9c6210"], Rose: ["#cf6f86", .34, "#9f4258"],
  Golden: ["#c4850c", .54, "#8f6110"], Brown: ["#4a2a14", .58, "#34200f"], Navy: ["#12305f", .58, "#0c2145"], Sky: ["#58b4ea", .36, "#3f8fbd"], Forest: ["#14573a", .54, "#0d3f2a"], Red: ["#b3141c", .48, "#7c0d13"], Orange: ["#e2661a", .46, "#a34509"], Yellow: ["#ecc71d", .42, "#a88a08"], Purple: ["#6a3a94", .46, "#48266a"], Milky: ["#f7f7f4", .9, "#cfd8d5"] };
const MIRRORS = { Mirror: "#e3eaec", Goldmirror: "#dba645", Bronzemirror: "#8c5c3a", Blackmirror: "#33363a", Bluemirror: "#3c6ea6" };
function pane(p, k, t) {
  const w = .2, h = .25;
  const [c, a, e] = TINTS[k] || TINTS.Clear, edge = std("ge" + k, { color: e, roughness: .12, transparent: true, opacity: .88 });
  const o = Math.min(.93, a * (1.2 + t * 55)), face = MIRRORS[k] ? std("mi" + k, { color: MIRRORS[k], metalness: 1, roughness: .06 }) : k === "Frosted" ? glass("Frosted") : std("gf" + k + t, { color: c, transparent: true, opacity: o, roughness: .03, metalness: .1, depthWrite: false });
  const q = put3(p, new T.BoxGeometry(w, h, t), [edge, edge, edge, edge, face, face], 0, h / 2, 0); q.castShadow = false; q.renderOrder = 2;
  if (k !== "Frosted" && k !== "Reeded") { // light catching the surface
    const m = std("shine", { transparent: true, opacity: .5, depthWrite: false, roughness: 1, emissive: "#ffffff", emissiveIntensity: .5, map: paint(128, 160, (g, W, H) => { g.fillStyle = "#fff"; for (const [x, w, a] of [[.12, .2, .5], [.4, .06, .4], [.72, .1, .22]]) { g.globalAlpha = a; g.beginPath(); g.moveTo(W * (x + .3), 0); g.lineTo(W * (x + w + .3), 0); g.lineTo(W * (x + w - .3), H); g.lineTo(W * (x - .3), H); g.fill(); } }) });
    const q = put3(p, new T.PlaneGeometry(w, h), m, 0, h / 2, t / 2 + .0006); q.renderOrder = 3; q.castShadow = false;
  }
  if (k === "Reeded") for (let i = 0; i < 25; i++) { const r = put3(p, new T.CylinderGeometry(.0042, .0042, h, 14, 1, true), std("reed", { color: "#e9f6f2", transparent: true, opacity: .34, roughness: .04, metalness: .15, depthWrite: false, side: T.DoubleSide }), -w / 2 + .004 + i * .008, h / 2, t / 2); r.renderOrder = 3; }
  if (k === "Etched") for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const f = group(p, -w / 2 + .034 + i * .066, .034 + j * .061, t / 2 + .0004); petals(f, glass("Frosted"), 6, .012, .0095, 0, .03); }
}
function sample(p, spec, gloss) {
  const [kind, c, c2] = spec, key = "lam" + spec.join("") + gloss, ro = gloss === "Glossy" ? .06 : .58; let m = cache[key];
  if (!m) {
    if (kind === "wood") { const [map, bumpMap] = woodMap(c); m = std(key, { map, bumpMap, bumpScale: gloss === "Glossy" ? 0 : .8, roughness: ro, color: c2 || "#ffffff" }); m.userData.uv = [.6, 1.6]; }
    else if (kind === "marble") { // long thin veins that mostly run one way
      const A = rgb(c), B = rgb(c2), dark = A[0] < 120;
      m = textured(key, .42, .42, { roughness: ro, bumpScale: 0 }, 640, 640, (u, v) => {
        const a = fbm(u * 1.6 + 71, v * 1.6 + 24, 6) - .47, b = fbm(u * 1.6 + 131, v * 1.6 + 87, 6) - .47, f = fbm(u * 9 + 3, v * 9 + 8, 4) - .47;
        const vein = (ax, ay, n, bend, ph, thin) => { const x = (u * ax + v * ay) * n + a * bend + f * bend * .13 + ph, near = Math.floor(x + .5), d = Math.abs(x - near) / n, on = Math.max(0, Math.min(1, (noise(near * 7.3 + ph, (u * ay - v * ax) * 2.6 + ph * 3) - .3) * 2.4)); return Math.exp(-Math.pow(d * thin * (dark ? 1 : .6) / (.35 + on), 1.15)) * on; };
        const t = Math.min(1, vein(.82, .57, 2.6, 1.9, .3, 330) * .85 + vein(.93, .36, 4.3, 2.6, 5.7, 620) * .5 + vein(.35, -.94, 3.1, 2.4, 9.1, 700) * .4 + vein(.7, .71, 1.7, 1.5, .45, 26) * (dark ? .05 : .34) + vein(.6, .8, 5.2, 2.2, 3.3, 900) * .35), l = 1 + (a * .5 + b * .55 + f * .12) * (dark ? .7 : .12);
        return [0, 1, 2].map(i => A[i] * l + (B[i] - A[i] * l) * t).concat(128);
      }); m.userData.fix = true; m.map.offset.set(.5, .5);
    }
    else if (kind === "stone") { const A = rgb(c); m = textured(key, .4, .4, { roughness: ro, bumpScale: 1 }, 256, 256, (u, v) => { const n = fbm(u * 6, v * 6, 5) - .47, q = noise(u * 150, v * 150) - .5, l = 1 + n * .5 + q * .16; return [A[0] * l, A[1] * l, A[2] * l, 128 + n * 60]; }); }
    else if (kind === "linen") { const A = rgb(c); m = textured(key, .2, .2, { roughness: ro + .1, bumpScale: 1.2 }, 256, 256, (u, v) => { const n = noise(u * 9, v * 200) + noise(u * 200, v * 9) - 1, l = 1 + n * .22; return [A[0] * l, A[1] * l, A[2] * l, 128 + n * 90]; }); }
    else if (kind === "metal") { const A = rgb(c); m = textured(key, .5, .5, { roughness: gloss === "Glossy" ? .2 : .38, metalness: .9, bumpScale: 0 }, 256, 256, (u, v) => { const l = .9 + noise(u * 3, v * 230) * .2; return [A[0] * l, A[1] * l, A[2] * l, 128]; }); }
    else m = std(key, { color: c, roughness: ro });
    if (kind !== "metal") m.color.multiplyScalar(.74);
  }
  const g = group(p); g.rotation.z = .05; panel(g, m, .3, .3, .003, 0, 0, .012, .001); return m;
}
const TURN = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0)); // x goes up, y comes out of the wall
const PIECES = {
  handles: {
    round: (p, m, L) => { rod(p, m, .006, L + .05, 0, 0, .032); feet(p, m, L, .03); }, square: (p, m, L) => { panel(p, m, .011, L + .012, .011, 0, 0, .031, .001); for (const y of [-L / 2, L / 2]) panel(p, m, .011, .011, .03, 0, y, .015, .001); },
    bow: (p, m, L) => { const a = []; for (let i = 0; i <= 12; i++) { const u = i / 12; a.push([0, (u - .5) * L, Math.pow(Math.sin(u * PI), .7) * .032 + .002]); } tube(p, m, a, .0055); for (const y of [-L / 2, L / 2]) turned(p, m, [[.011, 0], [.011, .002], [.006, .006]], 0, y, 0, "z"); },
    dee: (p, m, L) => { const h = L / 2, z = .032; tube(p, m, [[0, -h, 0], [0, -h, z * .5], [0, -h + .002, z * .85], [0, -h + .01, z], [0, -h * .5, z], [0, 0, z], [0, h * .5, z], [0, h - .01, z], [0, h - .002, z * .85], [0, h, z * .5], [0, h, 0]], .005); },
    strap: (p, m, L) => { cut2(p, m, s => { const h = L / 2 + .012; s.moveTo(-h, 0); s.lineTo(-h + .02, 0); s.bezierCurveTo(-h * .55, .03, h * .55, .03, h - .02, 0); s.lineTo(h, 0); s.lineTo(h, .003); s.lineTo(h - .019, .003); s.bezierCurveTo(h * .55, .034, -h * .55, .034, -h + .019, .003); s.lineTo(-h, .003); }, .018).setRotationFromMatrix(TURN); p.children.at(-1).position.x = -.009; },
    cup: (p, m) => { const q = put3(p, new T.SphereGeometry(.05, 44, 22, 0, PI, 0, PI / 2), m); q.scale.set(1, .62, .56); panel(p, m, .118, .008, .002, 0, .003, .001, .0006); for (const x of [-.054, .054]) screw(p, m, x, .003, .002); },
    edge: (p, m, L) => { panel(p, m, L + .06, .034, .002, 0, .012, .001, .0005); box(p, m, L + .06, .002, .024, 0, -.004, .012); panel(p, m, L + .06, .013, .002, 0, .0015, .024, .0005); },
    roundknob: (p, m) => turned(p, m, [[.011, 0], [.011, .002], [.0065, .006], [.006, .014], [.012, .02], [.0165, .026], [.016, .031], [.01, .034], [0, .0345]], 0, 0, 0, "z"),
    squareknob: (p, m) => { rod(p, m, .006, .02, 0, 0, .01, "z"); panel(p, m, .03, .03, .012, 0, 0, .025, .0018); },
    tee: (p, m) => { turned(p, m, [[.009, 0], [.009, .002], [.0055, .005], [.0055, .028]], 0, 0, 0, "z"); rod(p, m, .0065, .062, 0, 0, .031); },
    lever: (p, m) => { panel(p, m, .046, .235, .007, 0, 0, .0035, .002); turned(p, m, [[.014, 0], [.014, .012], [.01, .018], [.01, .04]], 0, .055, .006, "z"); tube(p, m, [[0, .055, .043], [.02, .055, .05], [.05, .057, .05], [.09, .055, .049], [.125, .051, .046]], .0085); turned(p, metal("Black"), [[.0055, 0], [.0055, .0006], [0, .0006]], 0, -.045, .007, "z"); box(p, metal("Black"), .005, .02, .0006, 0, -.056, .0072); for (const y of [-.1, .1]) screw(p, m, 0, y, .007); },
    recess: (p, m) => { turned(p, m, [[0, .0008], [.022, .0008], [.026, .003], [.031, .005], [.034, .003], [.034, 0]], 0, 0, 0, "z"); turned(p, std("dent", { color: "#3a342d", roughness: .7 }), [[.0225, .0012], [0, .0012]], 0, 0, .0002, "z"); }
  },
  fancy: {
    rope: (p, m, L) => { for (let k = 0; k < 3; k++) { const a = []; for (let i = 0; i <= 60; i++) { const u = i / 60, w = u * 15 + k * 2.094, e = .0052 * Math.min(1, Math.min(u, 1 - u) * 9 + .35); a.push([Math.cos(w) * e, (u - .5) * L, .032 + Math.sin(w) * e]); } tube(p, m, a, .0045); } feet(p, m, L, .032, .006); for (const y of [-L / 2, L / 2]) ball(p, m, .0115, 0, y, .032); },
    wave: (p, m, L) => { const a = []; for (let i = 0; i <= 20; i++) { const u = i / 20; a.push([Math.sin(u * 2 * PI) * .018, (u - .5) * L * 1.15, .012 + Math.sin(u * PI) * .022]); } tube(p, m, a, .007); for (const s of [-1, 1]) { rod(p, m, .006, .014, 0, s * L * .575, .007, "z"); ball(p, m, .009, 0, s * L * .575, .013); } },
    leaf: (p, m, L) => { const g = group(p, 0, 0, .02); cut2(g, m, s => { const h = L * .56; s.moveTo(0, -h); s.bezierCurveTo(.034, -h * .4, .028, h * .4, 0, h); s.bezierCurveTo(-.028, h * .4, -.034, -h * .4, 0, -h); }, .004, 0, 0, 0, .0016); tube(g, m, [[0, -L * .54, .006], [.002, 0, .008], [0, L * .54, .006]], .002); for (let i = -4; i < 5; i++) for (const s of [-1, 1]) tube(g, m, [[0, i * L * .1, .007], [s * .009, i * L * .1 + .008, .0065], [s * .016 * (1 - Math.abs(i) * .13), i * L * .1 + .017, .0055]], .0011); for (const y of [-L * .32, L * .32]) rod(p, m, .005, .02, 0, y, .01, "z"); },
    twotone: (p, m, L) => { rod(p, metal("Black"), .0072, L * .72, 0, 0, .032); for (const s of [-1, 1]) { rod(p, m, .0082, L * .2, 0, s * L * .45, .032); ball(p, m, .0082, 0, s * L * .55, .032); } feet(p, m, L * .9, .03); },
    crystalbar: (p, m, L) => { put3(p, new T.CylinderGeometry(.0105, .0105, L * .84, 8), crystal(), 0, 0, .034); rod(p, m, .0022, L * .84, 0, 0, .034); for (const s of [-1, 1]) turned(p, m, [[.012, 0], [.0125, .014], [.009, .02], [0, .022]], 0, s * L * .42, .034).scale.y = s; feet(p, m, L * .92, .03, .006); },
    crystalknob: (p, m) => { turned(p, m, [[.014, 0], [.014, .002], [.007, .006], [.007, .012], [.013, .016]], 0, 0, 0, "z"); const q = turned(p, crystal(), [[.012, 0], [.021, .009], [.0175, .018], [.01, .022], [0, .0222]], 0, 0, .014, "z", 10); q.renderOrder = 2; },
    ring: (p, m) => { turned(p, m, [[.038, 0], [.038, .002], [.034, .005], [.03, .004], [.02, .0045], [.012, .011], [0, .012]], 0, .01, 0, "z"); petals(p, m, 12, .026, .006, .0055); ball(p, m, .008, 0, .012, .016); const q = put3(p, new T.TorusGeometry(.036, .0046, 16, 60), m, 0, -.026, .02); q.rotation.x = -.12; },
    carved: (p, m, L) => { const a = [], n = 60; for (let i = 0; i <= n; i++) { const u = i / n, c = Math.abs(u - .5) * 2; a.push([.0045 + .0055 * Math.pow(1 - c, .8) + (Math.abs(c - .3) < .035 || Math.abs(c - .72) < .035 ? .0035 : 0) + (c < .2 ? .0012 * Math.cos(u * 160) : 0), (u - .5) * L * 1.12]); } turned(p, m, a, 0, 0, .034); feet(p, m, L * .86, .03, .006); for (const s of [-1, 1]) ball(p, m, .0075, 0, s * L * .57, .034); },
    long: (p, m) => { const L = .46; put3(p, lay(new T.CylinderGeometry(.0165, .0165, L * .56, 40), wooden("walnut"), .03, L, .03), wooden("walnut"), 0, 0, .062); for (const s of [-1, 1]) { rod(p, m, .0165, L * .2, 0, s * L * .38, .062); rod(p, m, .018, .005, 0, s * L * .284, .062); rod(p, m, .01, .06, 0, s * L * .38, .03, "z"); turned(p, m, [[.022, 0], [.022, .004], [.012, .008]], 0, s * L * .38, 0, "z"); } },
    moon: (p, m) => { for (const s of [-1, 1]) { const g = group(p, s * .005, 0, .022); cut2(g, m, q => { q.moveTo(0, -.09); q.absarc(0, 0, .09, -PI / 2, PI / 2, false); q.lineTo(0, .062); q.absarc(0, 0, .062, PI / 2, -PI / 2, true); }, .008, 0, 0, 0, .0015); g.rotation.y = s < 0 ? PI : 0; g.position.z = s < 0 ? .03 : .022; for (const y of [-.074, .074]) rod(p, m, .006, .024, s * .017, y, .012, "z"); } },
    flower: (p, m) => { turned(p, m, [[.012, 0], [.012, .002], [.006, .006], [.006, .018]], 0, 0, 0, "z"); petals(p, m, 8, .0145, .0105, .0215, .42); petals(p, m, 8, .007, .006, .0262, .5); ball(p, m, .0052, 0, 0, .028); },
    knurled: (p, m, L) => { ribbed(p, m, .0085, L * .62, 24, .05, 420, 0).position.z = .032; ribbed(p, m, .0086, L * .62, 24, .05, -420, 0).position.z = .032; for (const s of [-1, 1]) turned(p, m, [[.009, 0], [.0098, .002], [.0098, .03], [.008, .034], [0, .0345]], 0, s * L * .31, .032).scale.y = s; feet(p, m, L * .78, .03, .0055); }
  },
  bolts: { round: (p, m, L) => bolt(p, m, L), flat: (p, m, L) => bolt(p, m, L, { flat: true }), heavy: (p, m, L) => bolt(p, m, L, { r: .008, w: .046, n: 4 }), open: (p, m, L) => bolt(p, m, L, { bare: true, r: .0055, w: .042 }), fancy: (p, m, L) => bolt(p, m, L, { fancy: true, w: .034 }),
    flush: (p, m, L) => { cut2(p, m, s => { const a = .0115, h = L / 2; s.moveTo(-a, -h + a); s.absarc(0, -h + a, a, PI, 0, false); s.lineTo(a, h - a); s.absarc(0, h - a, a, 0, PI, false); }, .003); panel(p, metal("Black"), .012, L * .24, .0006, 0, -L * .06, .0041, .0002); panel(p, m, .009, L * .1, .007, 0, -L * .01, .006, .0015); rod(p, m, .0045, .05, 0, L / 2 + .02, .002); for (const y of [-L * .4, L * .3]) screw(p, m, 0, y, .0038); } },
  aldrops: { round: (p, m, L) => aldrop(p, m, L), square: (p, m, L) => aldrop(p, m, L, { flat: true, r: .0065 }), heavy: (p, m, L) => aldrop(p, m, L, { r: .0085, w: .05, n: 3, long: .09 }), light: (p, m, L) => aldrop(p, m, L, { r: .0042, w: .028, long: .06 }), fancy: (p, m, L) => aldrop(p, m, L, { fancy: true }) },
  hinges: {
    butt: (p, m, L) => { for (const s of [-1, 1]) { panel(p, m, .034, L, .0025, s * .0215, 0, .0012, .0006); for (const y of [-.36, -.12, .12, .36]) screw(p, m, s * (Math.abs(y) > .2 ? .028 : .02), y * L, .0025); } for (let i = 0; i < 5; i++) rod(p, m, .0052, L / 5 - .0008, 0, (i - 2) * L / 5, .004); for (const s of [-1, 1]) ball(p, m, .0055, 0, s * L / 2, .004); },
    soft: (p, m) => { turned(p, m, [[.0175, 0], [.0215, .0012], [.0215, 0]], -.04, 0, .003, "z"); turned(p, metal("Black"), [[.017, .0008], [0, .0008]], -.04, 0, .003, "z"); panel(p, m, .02, .062, .003, -.043, 0, .003, .001); for (const y of [-.025, .025]) screw(p, m, -.043, y, .0045); panel(p, m, .022, .02, .012, -.016, 0, .012, .003); panel(p, m, .074, .018, .013, .03, 0, .0125, .003); panel(p, m, .03, .05, .003, .038, 0, .0015, .001); for (const x of [.012, .034, .054]) screw(p, m, x, 0, .019); for (const y of [-.019, .019]) screw(p, m, .038, y, .003); },
    tee: (p, m, L) => { panel(p, m, .026, .1, .003, -.018, 0, .0015, .0006); for (const y of [-.036, 0, .036]) screw(p, m, -.02, y, .003); for (let i = 0; i < 3; i++) rod(p, m, .0055, .022, 0, (i - 1) * .023, .0045); const W = L * 1.5; cut2(p, m, s => { s.moveTo(0, -.03); s.lineTo(W * .85, -.011); s.absarc(W * .85, 0, .013, -PI / 2, PI / 2, false); s.lineTo(0, .03); }, .0025); for (const x of [.16, .42, .66, .85]) screw(p, m, W * x, 0, .0033); },
    parliament: (p, m, L) => { for (const s of [-1, 1]) { panel(p, m, .036, L * .42, .0025, s * .019, 0, .0012, .0005); panel(p, m, .024, L, .0025, s * .046, 0, .0012, .0006); for (const y of [-.4, -.15, .15, .4]) screw(p, m, s * .047, y * L, .0025); } for (let i = 0; i < 3; i++) rod(p, m, .0052, L * .14 - .0008, 0, (i - 1) * L * .14, .004); },
    piano: (p, m) => { const L = .3; for (const s of [-1, 1]) { panel(p, m, .015, L, .0014, s * .009, 0, .0007, .0004); for (let i = 0; i < 6; i++) screw(p, m, s * .0105, (i - 2.5) * L / 6 + s * .006, .0014); } for (let i = 0; i < 20; i++) rod(p, m, .0024, L / 20 - .0008, 0, (i - 9.5) * L / 20, .002); }
  },
  brackets: {
    ell: (p, m, L) => arm(p, m, L * .8), rib: (p, m, L) => { L *= .8; arm(p, m, L, .032, .004); const q = cut2(p, m, s => { s.moveTo(0, 0); s.lineTo(L * .82, 0); s.quadraticCurveTo(L * .22, -L * .22, 0, -L * .82); }, .003); q.rotation.y = -PI / 2; q.position.x = .0015; },
    scroll: (p, m, L) => { L *= .8; arm(p, m, L, .02); const a = []; for (let i = 0; i <= 40; i++) { const u = i / 40, r = L * (.05 + .22 * u), w = 2.4 + u * 9.2; a.push([0, -L * .3 + Math.sin(w) * r, L * .3 + Math.cos(w) * r]); } tube(p, m, a, .0042); tube(p, m, [[0, -.004, L * .93], [0, -L * .16, L * .8], [0, -L * .36, L * .6], [0, -L * .58, L * .42], [0, -L * .78, L * .2], [0, -L * .95, .004]], .0042); ball(p, m, .008, 0, -L * .3, L * .3); },
    fold: (p, m, L) => { L *= .8; arm(p, m, L, .026, .003); const g = group(p, .006, -L * .78, .006); g.rotation.x = PI / 4; panel(g, m, .018, L * .98, .003, 0, L * .49, 0, .0006); rod(p, m, .004, .034, 0, -L * .78, .006, "x"); rod(p, m, .004, .034, 0, -.012, L * .74, "x"); },
    clamp: (p, m) => { for (const x of [-.06, .06]) { panel(p, m, .02, .03, .004, x, 0, .002, .001); rod(p, m, .007, .03, x, .009, .015, "z"); rod(p, m, .007, .03, x, -.009, .015, "z"); ball(p, m, .007, x, .009, .03); ball(p, m, .007, x, -.009, .03); } const q = box(p, std("shelf", { color: "#cfeee4", transparent: true, opacity: .4, roughness: .03 }), .2, .006, .1, 0, 0, .055); q.renderOrder = 2; box(p, std("shelfe", { color: "#5fa793", transparent: true, opacity: .85 }), .2, .006, .0008, 0, 0, .1055); },
    hidden: (p, m) => { panel(p, m, .2, .034, .004, 0, 0, .002, .001); for (const x of [-.07, .07]) rod(p, m, .006, .13, x, 0, .067, "z"); for (const x of [-.09, -.035, .035, .09]) screw(p, m, x, 0, .004); },
    decor: (p, m, L) => { L *= .8; arm(p, m, L, .022); const g = group(p, -.0015, 0, 0); g.rotation.y = -PI / 2; cut2(g, m, s => { s.moveTo(0, 0); s.lineTo(L * .95, 0); s.bezierCurveTo(L * .9, -L * .3, L * .5, -L * .2, L * .42, -L * .42); s.bezierCurveTo(L * .3, -L * .6, L * .16, -L * .6, 0, -L * .95); for (const [x, y, r] of [[.2, .2, .11], [.5, .12, .06], [.13, .48, .06]]) { const h = new T.Path(); h.absarc(x * L, -y * L, r * L, 0, 2 * PI); s.holes.push(h); } }, .003); }
  },
  pipes: Object.fromEntries([["plain", "Plain", "Ball"], ["fluted", "Fluted", "Cap"], ["twisted", "Twisted", "Bud"], ["beaded", "Beaded", "Ball"], ["square", "Square", "Cube"], ["wood", "Wood", "Ribbed"], ["double", "Plain", "Ball"]].map(([id, k, e]) => [id, (p, m) => {
    const L = .42; pipe(p, m, k, L, 0, 0, .075); for (const s of [-1, 1]) { finial(p, e, k === "Wood" ? wooden("teak") : m, s * L / 2, .075, s); hold(p, m, s * L * .4, .075); }
    if (id === "double") { rod(p, m, .008, L, 0, -.05, .04, "x"); for (const s of [-1, 1]) { turned(p, m, [[.008, 0], [.012, .002], [.012, .01], [0, .013]], s * L / 2, -.05, .04, "x").scale.y = s; box(p, m, .005, .05, .005, s * L * .4, -.03, .04); } }
    const cl = cloth("sheer", "#e9ddcc"); for (let i = 0; i < 6; i++) { const x = -L * .3 + i * L * .12, q = put3(p, new T.TorusGeometry(.021, .0024, 12, 40), m, x, -.006, .075); q.rotation.y = PI / 2 - .2; }
    const g = new T.PlaneGeometry(L * .66, .2, 160, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.cos((P.getX(i) + L * .3) / (L * .12) * 2 * PI) * .013); g.computeVertexNormals(); const c = put3(p, g, cl, 0, -.128, .078); c.castShadow = true;
  }])),
  holders: {
    single: (p, m) => { hold(p, m, 0, .075); pipe(p, metal("Steel"), "Plain", .2, 0, 0, .075); }, double: (p, m) => { hold(p, m, 0, .11); const q = put3(p, new T.TorusGeometry(.0165, .0032, 12, 36, PI * 1.25), m, 0, .001, .05); q.rotation.order = "YXZ"; q.rotation.set(0, PI / 2, PI * .88); for (const z of [.05, .11]) pipe(p, metal("Steel"), "Plain", .2, 0, 0, z); },
    ceiling: (p, m) => { turned(p, m, [[.009, -.009], [.02, -.006], [.026, -.003], [.026, 0]], 0, .08, .05); rod(p, m, .006, .06, 0, .047, .05); const q = put3(p, new T.TorusGeometry(.0165, .0034, 12, 40), m, 0, 0, .05); q.rotation.y = PI / 2; pipe(p, metal("Steel"), "Plain", .2, 0, 0, .05); },
    socket: (p, m) => { const g = group(p); turned(g, m, [[.034, 0], [.034, .004], [.022, .008], [.019, .012], [.019, .034], [.0155, .034], [.0155, .01], [0, .01]], 0, 0, 0, "z"); for (let i = 0; i < 3; i++) screw(g, m, Math.cos(i * 2.09 + .5) * .028, Math.sin(i * 2.09 + .5) * .028, .006); const q = rod(g, metal("Steel"), .0125, .12, 0, 0, .075, "z"); q.castShadow = true; },
    adjust: (p, m) => { panel(p, m, .03, .07, .003, 0, -.01, .0015, .001); for (const y of [.015, -.036]) screw(p, m, 0, y, .003); panel(p, m, .013, .013, .07, 0, 0, .036, .001); panel(p, m, .009, .009, .05, 0, 0, .085, .001); rod(p, m, .003, .016, 0, .012, .055); ball(p, m, .006, 0, .021, .055); const q = put3(p, new T.TorusGeometry(.0165, .0032, 12, 36, PI * 1.1), m, 0, .014, .11); q.rotation.order = "YXZ"; q.rotation.set(0, PI / 2, PI * .95); pipe(p, metal("Steel"), "Plain", .18, 0, .014, .11); },
    tie: (p, m) => { turned(p, m, [[.024, 0], [.024, .003], [.012, .007], [.006, .01]], 0, 0, 0, "z"); tube(p, m, [[0, 0, .005], [0, 0, .05], [.012, -.004, .072], [.045, -.02, .075], [.08, -.02, .07], [.1, .008, .064], [.096, .034, .06]], .0052); ball(p, m, .0095, .096, .038, .06); }
  },
  ends: Object.fromEntries(Object.keys(END).map(k => [k.toLowerCase(), (p, m) => { pipe(p, m, "Plain", .09, -.045, 0, .06); turned(p, m, [[.0145, -.004], [.0145, .004]], -.03, 0, .06, "x"); finial(p, k, m, 0, .06, 1); }])),
  ply: {
    best: (p, m, L, o) => slab(p, PLIES[o.thick] || 13, ["#a3653f", "#7f4527"], o.thick / 1000, veneer("best", "#d98f63")), medium: (p, m, L, o) => slab(p, PLIES[o.thick] || 13, ["#c79a63", "#9c6a3d"], o.thick / 1000, veneer("medium", "#f0b98a")), basic: (p, m, L, o) => slab(p, PLIES[o.thick] || 13, ["#e2c590", "#c9a468"], o.thick / 1000, veneer("basic", "#ffeccb")),
    teak: (p, m, L, o) => slab(p, PLIES[o.thick] || 13, ["#c79a63", "#9c6a3d"], o.thick / 1000, wooden("teak")),
    block: (p, m, L, o) => { const t = Math.max(12, o.thick) / 1000, f = veneer("basic", "#ffeccb"); for (const y of [.0012, t - .0012]) box(p, f, .17, .0024, .13, 0, y, 0); for (let i = 0; i < 7; i++) box(p, wooden(i % 3 ? "pine" : "deodar"), .0236, t - .0048, .13, -.0729 + i * .0243, t / 2, 0); }
  },
  glass: Object.fromEntries([...Object.keys(TINTS), ...Object.keys(MIRRORS), "Frosted", "Reeded", "Etched"].map(k => [k.toLowerCase(), (p, m, L, o) => { pane(p, k, o.thick / 1000); seed = 4242; pot(p, -.075, -.1, .2); }])),
  sunmica: new Proxy({}, { get: () => (p, m, L, o) => sample(p, o.shade, o.sheen) })
};
const ROOMS3 = { // wall colour, stands on a floor?, camera turn, camera height, room left round the piece
  handles: ["#8fa69a", 0, .5, .16, 1.12], fancy: ["#6d3b46", 0, .5, .16, 1.08], bolts: ["#a9bcc6", 0, .42, .14, 1.2], aldrops: ["#c3b49c", 0, .3, .18, 1.1], hinges: ["#b5c1b4", 0, .34, .16, 1.12], brackets: ["#d3c4b4", 0, .78, .26, 1.1], pipes: ["#aebdb8", 0, .34, .14, 1.36], holders: ["#d9c9b6", 0, .6, .2, 1.08], ends: ["#9fb0bd", 0, .34, .14, 1.12], ply: ["#dcd5c8", 1, .5, .36, 1.02], glass: ["#d3cbbd", 1, .36, .12, 1.38], sunmica: ["#cfc6b8", 0, .2, .06, .98]
};
function showroom(host) {
  const s = stage(host, { tone: "#a4a8a4", fov: 26, aspect: 1, sun: [-3, 5, 5.5], exposure: 1.12, view: { min: -1.1, max: 1.1 } }), wall = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshStandardMaterial({ roughness: .9 })), floor = new T.Mesh(new T.PlaneGeometry(60, 60), wall.material);
  wall.receiveShadow = floor.receiveShadow = true; floor.rotation.x = -PI / 2; s.scene.add(wall, floor); let live = null, last = null;
  const make = (cat, id, o) => {
    const holder = group(s.scene), g = group(holder), [c, stand, yaw, pitch, fill] = ROOMS3[cat]; PIECES[cat][id](g, both(o.finish || "Steel"), (o.size || 6) * .0254, o); holder.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(g), q = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3()), round = !stand && cat !== "sunmica" && q.x / q.y > .6 && q.x / q.y < 1.7 ? .78 : 1, k = 2 * fill * round / Math.max(q.x + q.z * .45, q.y + q.z * .2, .02);
    g.scale.setScalar(k); g.position.set(-mid.x * k, stand ? -b.min.y * k : -mid.y * k, stand ? -mid.z * k : 0);
    return { holder, c, stand, yaw, pitch, at: new T.Vector3(0, stand ? q.y * k / 2 : 0, stand ? 0 : q.z * k * .5) };
  };
  const dress = o => { wall.material.color.set(o.c); floor.visible = !!o.stand; wall.position.z = o.stand ? -3.2 : 0; s.v.target.copy(o.at); s.v.dist = 5.6; };
  const drop = o => { s.scene.remove(o.holder); o.holder.traverse(n => n.geometry?.dispose()); };
  return {
    show(cat, id, o, keep) { const n = make(cat, id, o); if (live) drop(live); live = n; dress(n); if (!keep || last !== cat) { s.v.yaw = n.yaw; s.v.pitch = n.pitch; } last = cat; s.clampView(); },
    still(cat, id, o) { const n = make(cat, id, o); if (live) live.holder.visible = false; dress(n); const u = s.snap(400, 400, n.yaw, n.pitch); drop(n); if (live) { live.holder.visible = true; dress(live); s.wake(); } return u; }
  };
}

return { house, designer, showroom, board: k => woodMap(k)[0].image.toDataURL("image/jpeg", .86) };
})();
