// FOBC Home scroll story: pixel Earth → Boston → Chestnut Hill campus → the live book.
// A log-scale dive connects three pixel layers; a maroon pixel field covers the
// globe-to-map scale handoff so the route to Gasson Hall reads as one camera move.
// Map data: Natural Earth (public domain); © OpenStreetMap contributors (ODbL).
import * as THREE from "./assets/vendor/three-0.169.0/three.module.min.js";

const section = document.querySelector(".story");
const stage = section?.querySelector(".story-stage");
const canvas = section?.querySelector(".story-canvas");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mobile = matchMedia("(max-width: 767px)").matches;
// Layout: captions in their own column beside a framed figure (see .story-figure in styles.css).

const COLORS = {
  maroon: new THREE.Color(0x8c2232), deep: new THREE.Color(0x641724), signal: new THREE.Color(0xc8394f),
  // Printed on paper: maroon and BC gold on ivory, ink for fine detail.
  gold: new THREE.Color(0xb29d6c), goldBright: new THREE.Color(0xc4a96e), ink: new THREE.Color(0x1a1416),
  context: new THREE.Color(0xcfc3b2), water: new THREE.Color(0xd3dadb), paper: new THREE.Color(0xf6f2ea),
};
const BC = { lon: -71.1685, lat: 42.3355 };
const LABELS = [
  { name: "Boston", lon: -71.0589, lat: 42.3601 },
  { name: "Cambridge", lon: -71.1097, lat: 42.3736 },
  { name: "Chestnut Hill", lon: -71.1685, lat: 42.3355, home: true },
];
const rad = THREE.MathUtils.degToRad;
const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const hash = i => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
function bitsOf(b64) { const s = atob(b64); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return i => (out[i >> 3] >> (i & 7)) & 1; }

async function main() {
  if (!section || !canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: reduce });
  } catch { return; } // No WebGL: the static intro stays.
  const [earth, boston, campus] = await Promise.all(["earth", "boston", "campus"].map(n => fetch(`assets/data/${n}.json`).then(r => r.json())));

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 400);
  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const sun = new THREE.DirectionalLight(0xfff1e0, 1.15);
  sun.position.set(-1.5, 2.5, 3);
  scene.add(sun);
  const dummy = new THREE.Object3D();

  // ---------- Earth ----------
  const globe = new THREE.Group();
  scene.add(globe);
  const set = earth[mobile ? "mobile" : "desktop"];
  const isLand = bitsOf(set.land);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const landPts = [], seaPts = [];
  for (let i = 0; i < set.n; i++) {
    const y = 1 - (i + 0.5) / set.n * 2, theta = golden * i;
    const lat = Math.asin(y), lon = Math.atan2(Math.sin(theta), Math.cos(theta));
    const v = new THREE.Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));
    (isLand(i) ? landPts : seaPts).push(v);
  }
  const pixel = Math.sqrt(4 * Math.PI / set.n) * 0.8;
  const landMat = new THREE.MeshBasicMaterial({ transparent: true });
  const land = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), landMat, landPts.length);
  const zAxis = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0), basis = new THREE.Matrix4();
  // Tiles align to local east/north, so the pixel grid reads as a grid even up close.
  const orient = (v, q) => {
    const east = new THREE.Vector3().crossVectors(up, v);
    if (east.lengthSq() < 1e-8) east.set(1, 0, 0);
    east.normalize();
    const north = new THREE.Vector3().crossVectors(v, east);
    q.setFromRotationMatrix(basis.makeBasis(east, north, v));
  };
  landPts.forEach((v, i) => {
    dummy.position.copy(v).multiplyScalar(1.002);
    orient(v, dummy.quaternion);
    dummy.scale.setScalar(pixel);
    dummy.updateMatrix();
    land.setMatrixAt(i, dummy.matrix);
    const r = hash(i);
    land.setColorAt(i, r > 0.985 ? COLORS.gold : r > 0.86 ? COLORS.deep : r > 0.78 ? COLORS.signal : COLORS.maroon);
  });
  globe.add(land);
  const seaGeo = new THREE.BufferGeometry().setFromPoints(seaPts.filter((_, i) => i % 3 === 0).map(v => v.clone().multiplyScalar(1.001)));
  const seaMat = new THREE.PointsMaterial({ color: COLORS.ink, size: mobile ? 1.6 : 2, sizeAttenuation: false, transparent: true, opacity: 0.22 });
  globe.add(new THREE.Points(seaGeo, seaMat));
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xece4d6, transparent: true });
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.996, 64, 48), coreMat));
  const bostonOnGlobe = new THREE.Vector3(Math.cos(rad(BC.lat)) * Math.sin(rad(BC.lon)), Math.sin(rad(BC.lat)), Math.cos(rad(BC.lat)) * Math.cos(rad(BC.lon)));
  const markerMat = new THREE.MeshBasicMaterial({ color: COLORS.ink, transparent: true });
  const marker = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), markerMat);
  marker.position.copy(bostonOnGlobe).multiplyScalar(1.004);
  orient(bostonOnGlobe, marker.quaternion);
  marker.scale.setScalar(pixel * 1.6);
  globe.add(marker);

  const starGeo = new THREE.BufferGeometry();
  const stars = new Float32Array(1400 * 3);
  for (let i = 0; i < 1400; i++) {
    const u = hash(i * 3) * 2 - 1, a = hash(i * 3 + 1) * Math.PI * 2, r = 40 + hash(i * 3 + 2) * 20;
    const s = Math.sqrt(1 - u * u);
    stars.set([s * Math.cos(a) * r, u * r, s * Math.sin(a) * r - 10], i * 3);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(stars, 3));
  const starMat = new THREE.PointsMaterial({ color: COLORS.ink, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.18 });
  const starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // ---------- Boston ----------
  const map = new THREE.Group();
  scene.add(map);
  const isBostonLand = bitsOf(boston.land);
  const [bcx, bcy] = boston.bc;
  const mapCells = [];
  for (let j = 0; j < boston.h; j++) for (let i = 0; i < boston.w; i++) if (isBostonLand(j * boston.w + i)) mapCells.push([i, j]);
  const mapMat = new THREE.MeshBasicMaterial({ transparent: true });
  const mapMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mapMat, mapCells.length);
  mapCells.forEach(([i, j], k) => {
    dummy.position.set(i - bcx, -(j - bcy), 0);
    dummy.quaternion.identity();
    dummy.scale.setScalar(0.82);
    dummy.updateMatrix();
    mapMesh.setMatrixAt(k, dummy.matrix);
    const d = Math.hypot(i - bcx, j - bcy), r = hash(k + 7);
    const c = COLORS.maroon.clone().lerp(COLORS.deep, 0.35 + 0.35 * r).lerp(COLORS.context, clamp01(d / 110) * 0.7);
    mapMesh.setColorAt(k, c);
  });
  map.add(mapMesh);

  // A screen-filling pixel surface connects the globe's coarse land tiles to the
  // regional map. The coastline is revealed through it, never as a tiny postcard.
  const bridgeCols = mobile ? 26 : 48;
  const bridgeRows = mobile ? 34 : 40;
  const bridgeMat = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false });
  const bridge = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), bridgeMat, bridgeCols * bridgeRows);
  bridge.renderOrder = 10;
  bridge.frustumCulled = false;
  for (let i = 0; i < bridge.count; i++) {
    bridge.setColorAt(i, COLORS.maroon.clone().lerp(COLORS.deep, hash(i + 21) * 0.3));
  }
  scene.add(bridge);
  const pinMat = new THREE.MeshBasicMaterial({ color: COLORS.ink, transparent: true });
  const pin = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), pinMat);
  pin.position.z = 0.01;
  map.add(pin);
  const ringMat = new THREE.MeshBasicMaterial({ color: COLORS.ink, transparent: true, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.85, 4, 1, Math.PI / 4), ringMat);
  map.add(ring);

  // ---------- Campus ----------
  const campusGroup = new THREE.Group();
  scene.add(campusGroup);
  const [lon0, lat0, lon1, lat1] = campus.bbox;
  const ccx = (BC.lon - lon0) / (lon1 - lon0) * campus.w, ccy = (lat1 - BC.lat) / (lat1 - lat0) * campus.h;
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  const lit = () => new THREE.MeshLambertMaterial({ transparent: true });
  const ownVoxels = campus.voxels.filter(v => v[3] > 0), otherVoxels = campus.voxels.filter(v => v[3] === 0);
  const HEIGHT = 1.7;
  const own = new THREE.InstancedMesh(box, lit(), ownVoxels.length);
  const other = new THREE.InstancedMesh(box, lit(), otherVoxels.length);
  const waterMat = new THREE.MeshBasicMaterial({ color: COLORS.water, transparent: true });
  const water = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), waterMat, campus.water.length);
  const ownBase = ownVoxels.map(([x, y, h, k], i) => ({
    x: x - ccx + 0.5, y: -(y - ccy) - 0.5, h: h * HEIGHT, k,
    dist: Math.hypot(x - ccx, y - ccy),
    color: k === 2 ? COLORS.gold.clone() : COLORS.maroon.clone().lerp(COLORS.signal, Math.min(0.5, h * 0.08) * hash(i)).lerp(COLORS.deep, 0.25 * hash(i + 3)),
  }));
  ownBase.forEach((v, i) => own.setColorAt(i, v.color));
  const otherBase = otherVoxels.map(([x, y, h]) => ({ x: x - ccx + 0.5, y: -(y - ccy) - 0.5, h: h * HEIGHT, dist: Math.hypot(x - ccx, y - ccy) }));
  otherBase.forEach((v, i) => other.setColorAt(i, COLORS.context.clone().multiplyScalar(0.92 + 0.12 * hash(i))));
  campus.water.forEach(([x, y], i) => {
    dummy.position.set(x - ccx + 0.5, -(y - ccy) - 0.5, 0.01); dummy.quaternion.identity(); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    water.setMatrixAt(i, dummy.matrix);
  });
  campusGroup.add(own, other, water);
  const maxDist = Math.max(...ownBase.map(v => v.dist), ...otherBase.map(v => v.dist));

  // ---------- Portfolio table (targets for campus voxels) ----------
  // The campus blocks rebuild as the portfolio table: one row per position, each bar made of
  // blocks with length proportional to its live weight. HTML cells (ticker, value, weight, ROI)
  // align to the rows, so the figure ends as a readable table.
  const ROSE = new THREE.Color(0xc98e97);
  let rows = [], targets = [], table = { L: 1, height: 1 }, holdings = null;
  const cols = () => mobile ? { left: 78, right: 122, pad: 12 } : { left: 168, right: 250, pad: 32 };
  function layoutPortfolio() {
    if (!holdings || !holdings.length) return;
    const n = ownBase.length, k = holdings.length, wmax = holdings[0].weight || 1;
    const S = holdings.reduce((a, h) => a + h.weight / wmax, 0);
    const c = cols(), barPx = Math.max(60, W - c.left - c.right - c.pad * 2), tablePx = H * (mobile ? 0.58 : 0.56);
    const A = barPx / tablePx;
    // n = T * Lmax * S and Lmax = A * (k * 1.7T - 0.7T): solve for the bar thickness T.
    const T = Math.max(1, Math.round(Math.sqrt(n / (A * S * (1.7 * k - 0.7)))));
    const G = Math.max(1, Math.round(T * 0.7)), P = T + G;
    const lens = holdings.map(h => Math.max(1, Math.round(h.weight / wmax * n / (T * S))));
    lens[0] += Math.floor((n - lens.reduce((a, b) => a + b, 0) * T) / T);
    const L = Math.max(...lens), height = k * P - G;
    table = { L, height };
    const order = ownBase.map((v, i) => i).sort((a, b) => b.y - a.y || a.x - b.x);
    targets = new Array(n);
    let m = 0;
    rows = holdings.map((h, r) => {
      const top = height / 2 - r * P;
      const base = h.roi == null || h.roi >= 0 ? COLORS.maroon : ROSE;
      for (let x = 0; x < lens[r]; x++) for (let j = 0; j < T && m < n; j++) {
        const edge = j === 0 || j === T - 1;
        targets[order[m++]] = { x: x + 0.5 - L / 2, y: top - j - 0.5, z: 0, color: edge ? base.clone().lerp(COLORS.deep, 0.3) : base.clone().lerp(COLORS.signal, 0.1 * hash(m)) };
      }
      return { ...h, y: top - T / 2, top, T, len: lens[r], gain: h.roi == null || h.roi >= 0 };
    });
    for (; m < n; m++) targets[order[m]] = { x: L / 2, y: -height / 2, z: 0, hidden: true, color: COLORS.maroon };
    colorsArePortfolio = false;
    buildTable();
  }
  const setHoldings = list => { holdings = list; layoutPortfolio(); dirty = true; };
  const snap = window.FOBCBook?.snapshot;
  if (snap) {
    const vals = snap.positions.map(p => ({ ticker: p.ticker, value: p.tokens * p.sheetPrice, roi: p.entry ? p.sheetPrice / p.entry - 1 : null }));
    const total = vals.reduce((a, p) => a + p.value, 0) || 1;
    holdings = vals.map(p => ({ ...p, weight: p.value / total })).sort((a, b) => b.weight - a.weight);
  } else holdings = [];
  let book = null;
  window.FOBCBook?.then(b => { book = b; setHoldings(b.positions.map(p => ({ ticker: p.ticker, name: p.name, value: p.value, weight: p.weight, roi: p.roi }))); }).catch(() => {});

  // ---------- HTML labels ----------
  const labelLayer = section.querySelector(".story-labels");
  const mapLabels = LABELS.map(l => {
    const el = document.createElement("span");
    el.className = "map-label" + (l.home ? " is-home" : "");
    el.textContent = l.name;
    labelLayer.append(el);
    return { ...l, el, x: (l.lon - boston.bbox[0]) / (boston.bbox[2] - boston.bbox[0]) * boston.w - bcx, y: -((boston.bbox[3] - l.lat) / (boston.bbox[3] - boston.bbox[1]) * boston.h - bcy) };
  });
  const gassonLabel = document.createElement("span");
  gassonLabel.className = "map-label is-home";
  gassonLabel.textContent = "Gasson Hall";
  labelLayer.append(gassonLabel);
  const gasson = ownBase.filter(v => v.k === 2);
  const gassonTop = gasson.length ? { x: gasson.reduce((s, v) => s + v.x, 0) / gasson.length, y: gasson.reduce((s, v) => s + v.y, 0) / gasson.length, z: Math.max(...gasson.map(v => v.h)) } : { x: 0, y: 0, z: 0 };
  // Topics: tags pinned to the tallest BC buildings during the campus chapter.
  const topics = [...section.querySelectorAll(".topic-source li")].map(li => li.textContent.trim());
  const anchors = [];
  ownBase.filter(v => v.k === 1).sort((a, b) => b.h - a.h).forEach(v => {
    if (anchors.length >= topics.length) return;
    const clear = [...anchors, gassonTop].every(a => Math.hypot(a.x - v.x, a.y - v.y) > 30);
    if (clear) anchors.push(v);
  });
  const topicTags = anchors.map((v, i) => {
    const el = document.createElement("span");
    el.className = "topic-tag";
    el.textContent = topics[i];
    labelLayer.append(el);
    return { el, v };
  });
  const pct = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1, signDisplay: "always" });
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const tableEl = document.createElement("div");
  tableEl.className = "story-table";
  labelLayer.append(tableEl);
  let rowEls = [], barEls = [], headEl = null, totalEl = null;
  function buildTable() {
    tableEl.innerHTML = "";
    const cell = (cls, html) => `<span class="${cls}">${html}</span>`;
    headEl = document.createElement("div");
    headEl.className = "st-row st-head";
    headEl.innerHTML = cell("st-left", "Position") + cell("st-right", cell("st-val", "Value") + cell("st-w", "Weight") + cell("st-roi", "ROI"));
    tableEl.append(headEl);
    rowEls = rows.map(r => {
      const el = document.createElement("div");
      el.className = "st-row";
      el.innerHTML = cell("st-left", `<b>${r.ticker}</b>${r.name ? `<small>${r.name}</small>` : ""}`) +
        cell("st-right", cell("st-val", usd.format(r.value)) + cell("st-w", (r.weight * 100).toFixed(1) + "%") + cell(`st-roi ${r.roi == null ? "" : r.roi >= 0 ? "is-up" : "is-down"}`, r.roi == null ? "—" : pct.format(r.roi)));
      tableEl.append(el);
      return el;
    });
    // Crisp bars: once the blocks land, these replace them pixel-for-pixel.
    barEls = rows.map(r => {
      const bar = document.createElement("span");
      bar.className = "st-bar" + (r.gain ? "" : " is-loss");
      tableEl.append(bar);
      return bar;
    });
    const nav = rows.reduce((a, r) => a + r.value, 0);
    totalEl = document.createElement("div");
    totalEl.className = "st-row st-total";
    totalEl.innerHTML = cell("st-left", '<b><span class="st-long">Net asset value</span><span class="st-short">NAV</span></b>') + cell("st-right", cell("st-val", usd.format(nav)) + cell("st-w", "100%") + cell(`st-roi ${book ? (book.ret >= 0 ? "is-up" : "is-down") : ""}`, book ? pct.format(book.ret) : ""));
    tableEl.append(totalEl);
  }

  // ---------- Sizing and scale chain ----------
  let colorsArePortfolio = false;
  let W = 1, H = 1, dist = 4, mapW = 1, campusW = 1, visW = 1, visH = 1, stickyTop = 0;
  const BOSTON_SPAN = rad(boston.bbox[2] - boston.bbox[0]) * Math.cos(rad(BC.lat)); // map width on the unit globe
  const CAMPUS_FRACTION = (lon1 - lon0) / (boston.bbox[2] - boston.bbox[0]);
  let S_MAP = 600, S_CAMPUS = 12000;
  function resize() {
    // The static figure is hidden in CSS; give its offscreen renders real dimensions.
    W = reduce ? Math.min(760, section.querySelector(".story-chapters").clientWidth) : canvas.clientWidth;
    H = reduce ? Math.round(W * 0.9) : canvas.clientHeight;
    stickyTop = parseFloat(getComputedStyle(stage).top) || 0;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const tan = Math.tan(rad(camera.fov / 2));
    dist = Math.max(4.2, 1.3 / (tan * Math.min(1, camera.aspect)) + 1);
    camera.position.set(0, 0, dist);
    camera.updateProjectionMatrix();
    visH = 2 * (dist - 1) * tan; visW = visH * camera.aspect;
    // BC sits a third of the way across the map; size it so no edge shows around the pin.
    const left = bcx / boston.w, right = 1 - left, top = bcy / boston.h, bottom = 1 - top;
    mapW = Math.max(visW / 2 / Math.min(left, right), (visH / 2 / Math.min(top, bottom)) * boston.w / boston.h) * 1.03;
    campusW = Math.max(visW, visH * campus.w / campus.h) * (mobile ? 1.6 : 1.15);
    S_MAP = mapW / BOSTON_SPAN;
    S_CAMPUS = S_MAP * campusW / (mapW * CAMPUS_FRACTION);
    layoutPortfolio();
    dirty = true;
  }

  // ---------- Timeline ----------
  const v3 = new THREE.Vector3();
  // Labels are placed every frame; write only what changed, and nothing for a label that is
  // hidden or off the figure, so a settled frame costs no style recalculation.
  function place(el, x, y, a) {
    const show = a > 0.004 && x > -40 && x < W + 40 && y > -40 && y < H + 40;
    const op = show ? a.toFixed(2) : "0";
    if (el._op !== op) { el.style.opacity = op; el._op = op; }
    if (!show) return;
    const tf = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    if (el._tf !== tf) { el.style.transform = tf; el._tf = tf; }
  }
  const setStyle = (el, key, value) => { if (el["_" + key] !== value) { el.style.setProperty(key, value); el["_" + key] = value; } };
  function project(x, y, z, group) {
    v3.set(x, y, z).applyMatrix4(group.matrixWorld).project(camera);
    return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1];
  }
  const qx = new THREE.Quaternion(), qy = new THREE.Quaternion(), xAxis = new THREE.Vector3(1, 0, 0), yAxis = new THREE.Vector3(0, 1, 0);

  function draw(p, t) {
    // Globe orientation: idle spin, then turn Boston to face the camera.
    const turn = smooth(0, 0.14, p);
    const target = -rad(BC.lon);
    const idle = target + 0.75 + t * 0.05;
    const d = Math.atan2(Math.sin(idle - target), Math.cos(idle - target));
    qy.setFromAxisAngle(yAxis, target + d * (1 - turn));
    qx.setFromAxisAngle(xAxis, lerp(0.32, rad(BC.lat), turn));
    globe.quaternion.copy(qx).multiply(qy);

    camera.clearViewOffset();

    // One zoom variable from orbit to campus.
    const logS = Math.log(S_MAP) * smooth(0, 0.34, p) + Math.log(S_CAMPUS / S_MAP) * smooth(0.44, 0.58, p);
    const S = Math.exp(logS);
    globe.scale.setScalar(S);
    globe.position.z = 1 - S;
    const globeA = 1 - smooth(0.21, 0.26, p);
    globe.visible = globeA > 0.001;
    landMat.opacity = globeA; coreMat.opacity = globeA; seaMat.opacity = 0.22 * globeA; markerMat.opacity = globeA * (0.6 + 0.4 * Math.sin(t * 4));
    starMat.opacity = 0.18 * (1 - smooth(0, Math.log(8), logS));
    starField.rotation.y = t * 0.004;

    // Hold the regional map at viewport scale during the covered handoff, then
    // resume the geographic zoom toward Chestnut Hill once the map has resolved.
    const mapScale = Math.max(1, S / S_MAP) * (mapW / boston.w);
    map.scale.setScalar(mapScale);
    map.position.set(0, 0, 1);
    const mapA = smooth(0.25, 0.28, p) * (1 - smooth(Math.log(S_CAMPUS * 0.45), Math.log(S_CAMPUS * 0.85), logS));
    map.visible = mapA > 0.001;
    const pinA = mapA * (1 - smooth(Math.log(S_MAP * 1.6), Math.log(S_MAP * 2.6), logS));
    mapMat.opacity = mapA; pinMat.opacity = pinA;
    const pulse = (t * 0.7) % 1;
    ring.scale.setScalar(1 + pulse * 2.4); ringMat.opacity = pinA * (1 - pulse);

    const bridgeA = smooth(0.16, 0.22, p);
    bridge.visible = p > 0.16 && p < 0.37;
    bridgeMat.opacity = bridgeA;
    if (bridge.visible) {
      const dx = visW / bridgeCols, dy = visH / bridgeRows;
      const gap = lerp(0.9, 0.985, bridgeA);
      for (let i = 0; i < bridge.count; i++) {
        const col = i % bridgeCols, row = Math.floor(i / bridgeCols);
        // A gentle outward reveal keeps the destination centered, with enough
        // variation that the coastline emerges as pixels rather than a wipe.
        const radius = Math.hypot((col + 0.5) / bridgeCols - 0.5, (row + 0.5) / bridgeRows - 0.5);
        const delay = radius * 0.045 + hash(i + 51) * 0.012;
        const reveal = smooth(0.275 + delay, 0.325 + delay, p);
        dummy.position.set((col + 0.5) * dx - visW / 2, visH / 2 - (row + 0.5) * dy, 1);
        dummy.quaternion.identity();
        dummy.scale.set(dx * gap * (1 - reveal), dy * gap * (1 - reveal), 1);
        dummy.updateMatrix();
        bridge.setMatrixAt(i, dummy.matrix);
      }
      bridge.instanceMatrix.needsUpdate = true;
    }

    // Campus: rises, tilts, orbits, then becomes the book.
    const campusScale = S / S_CAMPUS * (campusW / campus.w);
    const morph = smooth(0.8, 0.93, p);
    // Fit the table: the longest bar spans the space between the HTML columns.
    const cell = campusW / campus.w, c = cols(), barPx = Math.max(60, W - c.left - c.right - c.pad * 2), pxWorld = visW / W;
    const framing = lerp(1, (barPx * pxWorld / table.L) / cell, morph);
    campusGroup.scale.setScalar(campusScale * framing);
    const campusA = smooth(Math.log(S_CAMPUS * 0.3), Math.log(S_CAMPUS * 0.7), logS);
    campusGroup.visible = campusA > 0.001;
    // Bars start just right of the label column; the table sits a little below center (the header overlaps the figure top).
    const gx = (c.left + c.pad + barPx / 2 - W / 2) * pxWorld, gy = -(H * (mobile ? 0.04 : 0.05)) * (visH / H);
    campusGroup.position.set(morph * gx, morph * gy, 1);
    const tilt = lerp(smooth(0.52, 0.68, p) * 0.98, 0, morph);
    const orbit = smooth(0.55, 0.8, p) * 0.55 * (1 - morph) + Math.sin(t * 0.15) * 0.03 * (1 - morph);
    campusGroup.rotation.set(-tilt, 0, orbit);
    const swap = smooth(0.92, 0.95, p); // blocks hand off to crisp HTML bars
    own.material.opacity = campusA * (1 - swap); other.material.opacity = campusA * (1 - smooth(0.79, 0.87, p)); waterMat.opacity = other.material.opacity;
    other.visible = water.visible = other.material.opacity > 0.001;

    const rise = smooth(0.5, 0.7, p);
    const front = rise * (maxDist + 30);
    for (let i = 0; i < otherBase.length && other.visible; i++) {
      const v = otherBase[i];
      const grow = clamp01((front - v.dist) / 30);
      dummy.position.set(v.x, v.y, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.9, 0.9, Math.max(0.02, v.h * grow)); dummy.updateMatrix();
      other.setMatrixAt(i, dummy.matrix);
    }
    other.instanceMatrix.needsUpdate = true;
    const wantPortfolio = morph > 0.55;
    for (let i = 0; i < ownBase.length; i++) {
      const v = ownBase[i], tg = targets[i];
      const grow = clamp01((front - v.dist) / 30);
      const local = clamp01((morph - (i % 97) / 97 * 0.2) / 0.8);
      const e = local * local * (3 - 2 * local);
      const z = lerp(0, tg.z, e) + Math.sin(Math.PI * e) * 9;
      dummy.position.set(lerp(v.x, tg.x, e), lerp(v.y, tg.y, e), z);
      dummy.rotation.set(0, 0, 0);
      const slab = tg.hidden ? 0.001 : 1;
      dummy.scale.set(lerp(0.9, 0.96 * slab, e), lerp(0.9, 0.96 * slab, e), lerp(Math.max(0.02, v.h * grow), 0.6 * slab, e));
      dummy.updateMatrix();
      own.setMatrixAt(i, dummy.matrix);
    }
    own.instanceMatrix.needsUpdate = true;
    if (wantPortfolio !== colorsArePortfolio) {
      colorsArePortfolio = wantPortfolio;
      ownBase.forEach((v, i) => own.setColorAt(i, wantPortfolio ? targets[i].color : v.color));
      own.instanceColor.needsUpdate = true;
    }

    renderer.render(scene, camera);
    scene.updateMatrixWorld();

    // Labels.
    mapLabels.forEach(l => {
      const a = mapA * smooth(0.32, 0.38, p) * (l.home ? 1 : 1 - smooth(Math.log(S_MAP * 1.4), Math.log(S_MAP * 3), logS));
      if (a > 0.004) { const [x, y] = project(l.x, l.y, 0, map); place(l.el, x, y, a); } else place(l.el, 0, 0, 0);
    });
    const gassonA = smooth(0.6, 0.66, p) * (1 - smooth(0.76, 0.8, p));
    if (gassonA > 0.004) { const [lx, ly] = project(gassonTop.x, gassonTop.y, gassonTop.z * rise + 2, campusGroup); place(gassonLabel, lx, ly, gassonA); } else place(gassonLabel, 0, 0, 0);
    topicTags.forEach(({ el, v }, i) => {
      const a = smooth(0.6 + i * 0.016, 0.635 + i * 0.016, p) * (1 - smooth(0.76, 0.8, p));
      // Tags clamp to the figure: one whose building is off screen hides instead of hanging at the edge.
      if (a > 0.004) { const [x, y] = project(v.x, v.y, v.h * rise + 1.5, campusGroup); place(el, x, y, x < 0 || x > W || y < 0 || y > H ? 0 : a); } else place(el, 0, 0, 0);
    });
    const labelA = smooth(0.91, 0.96, p);
    // Table cells follow their rows.
    setStyle(tableEl, "opacity", labelA.toFixed(2));
    setStyle(tableEl, "--st-left", `${c.left}px`);
    setStyle(tableEl, "--st-right", `${c.right}px`);
    setStyle(tableEl, "--st-pad", `${c.pad}px`);
    if (labelA > 0) {
      const at = y => project(-table.L / 2, y, 0.6, campusGroup)[1];
      rowEls.forEach((el, i) => { el.style.transform = `translateY(${at(rows[i].y).toFixed(1)}px)`; });
      barEls.forEach((bar, i) => {
        const r = rows[i];
        const [x0, y0] = project(-table.L / 2, r.top, 0.6, campusGroup), [x1, y1] = project(-table.L / 2 + r.len, r.top - r.T, 0.6, campusGroup);
        bar.style.left = `${Math.round(x0)}px`; bar.style.top = `${Math.round(y0)}px`;
        bar.style.width = `${Math.max(2, Math.round(x1 - x0))}px`; bar.style.height = `${Math.max(2, Math.round(y1 - y0))}px`;
        bar.style.opacity = smooth(0.92, 0.95, p).toFixed(2);
      });
      if (headEl) headEl.style.transform = `translateY(${(at(table.height / 2) - 22).toFixed(1)}px)`;
      if (totalEl) totalEl.style.transform = `translateY(${(at(-table.height / 2) + 30).toFixed(1)}px)`;
    }
  }

  // ---------- Scroll, chapters, loop ----------
  const chapters = [...section.querySelectorAll(".chapter")];
  const rail = [...section.querySelectorAll(".story-rail li")];
  const figLabel = section.querySelector(".story-fig-label");
  const FIGURES = ["Fig. 1 · Earth", "Fig. 2 · Greater Boston", "Fig. 3 · Chestnut Hill, 42.3355° N", "Fig. 4 · Boston College", "Fig. 5 · DormDAO portfolio, live"];
  function progress() {
    const rect = section.getBoundingClientRect();
    // The stage is already pinned below the header at page top. Count the first
    // scroll pixel, and use its actual height for mobile browser chrome changes.
    return clamp01((stickyTop - rect.top) / Math.max(1, rect.height - stage.clientHeight));
  }
  function syncChapters(p) {
    chapters.forEach(c => c.classList.toggle("is-active", p >= Number(c.dataset.from) && p < Number(c.dataset.to)));
    const idx = p < 0.08 ? 0 : p < 0.34 ? 1 : p < 0.5 ? 2 : p < 0.8 ? 3 : 4;
    rail.forEach((li, i) => li.classList.toggle("is-current", i === idx));
    if (figLabel && figLabel.dataset.idx !== String(idx)) { figLabel.dataset.idx = idx; figLabel.textContent = FIGURES[idx]; }
    section.style.setProperty("--story-progress", p.toFixed(4));
    section.style.setProperty("--rail", p > 0.06 && p < 0.84 ? "1" : "0");
  }

  let dirty = true, pSmooth = 0, running = false, visible = true, raf = 0, tick = 0, drawnAt = -1;
  const t0 = performance.now();
  // Once the reader stops scrolling, only slow ambient motion is left (the globe's spin, the pin's
  // pulse, the campus drift), so idle frames draw at half rate. The finished portfolio has no ambient
  // motion at all, so it draws once and then waits for the next scroll or resize.
  const STATIC_FROM = 0.95;
  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const target = progress();
    const settled = Math.abs(target - pSmooth) < 0.0002;
    pSmooth = settled ? target : pSmooth + (target - pSmooth) * 0.2;
    if (settled && !dirty) {
      if (pSmooth >= STATIC_FROM && drawnAt === pSmooth) return;
      if (++tick & 1) return;
    }
    dirty = false; drawnAt = pSmooth;
    syncChapters(pSmooth);
    draw(pSmooth, (now - t0) / 1000);
  }
  function play() { if (!running && visible && !document.hidden) { running = true; raf = requestAnimationFrame(frame); } }
  function pause() { running = false; cancelAnimationFrame(raf); }

  if (reduce) {
    // Reduced motion: no scrubbing. Render one still per chapter from the same scene.
    section.classList.add("story-static");
    resize();
    await Promise.race([window.FOBCBook?.catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
    // The portfolio still is taken at .92: bars fully formed from blocks, before the HTML swap (p ≥ .92),
    // since that HTML layer is removed in this mode.
    [[0, 0.03], [2, 0.46], [3, 0.8], [4, 0.92]].forEach(([c, p]) => {
      draw(p, 0);
      const img = new Image();
      img.src = canvas.toDataURL("image/png");
      img.alt = "";
      img.className = "chapter-still";
      chapters[c]?.prepend(img);
    });
    stage.querySelector(".story-labels")?.remove();
    canvas.remove();
    return;
  }

  section.classList.add("story-live");
  addEventListener("resize", resize);
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  document.fonts?.ready.then(() => { dirty = true; }); // the table's columns are measured from text
  resize();
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visible ? play() : pause(); }).observe(section);
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  pSmooth = progress();
  const still = (p = progress()) => { pSmooth = p; syncChapters(p); draw(p, (performance.now() - t0) / 1000); };
  still();
  // If animation frames are throttled (background tab, some embedded views), scrolling still redraws.
  addEventListener("scroll", () => { if (!running) still(); }, { passive: true });
  section.classList.add("story-ready");
  play();
  window.FOBCStory = { draw: still, get running() { return running; } };
}

main().catch(error => console.warn("FOBC story unavailable:", error));
