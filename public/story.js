// FOBC Home scroll story: pixel Earth → Boston → Chestnut Hill campus → the live book.
// One log-scale dive through three pixel layers. A field of maroon pixels covers the hand-off from
// the globe to the map, so the route to Gasson Hall reads as one camera move, and at the end the
// campus blocks rebuild themselves as the portfolio table.
//
// Drawn with WebGL2 directly, no library: everything here is a flat square or a box, and all the
// movement is worked out in the vertex shaders, so a frame sends a few numbers and nothing else.
// story.css lays the chapters beside the figure. Three ways to read it:
//   normal            pinned, scrubbed by scrolling
//   reduced motion    the chapters as plain pages, each with a still of its own (styles.css)
//   no WebGL          the same plain pages, without pictures
// Map data: Natural Earth (public domain); © OpenStreetMap contributors (ODbL).

const section = document.querySelector(".story");
const stage = section.querySelector(".story-stage");
const canvas = section.querySelector(".story-canvas");
const layer = section.querySelector(".story-labels");
const chapters = [...section.querySelectorAll(".chapter")];
const pinned = document.getElementById("story-css");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(max-width: 767px)");
window.FOBCStory = {}; // tells site.js this file ran; otherwise it takes the pinned layout off

// ---------- Numbers ----------
const rad = d => d * Math.PI / 180;
const clamp01 = v => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const hash = i => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const bits = text => { const s = atob(text); return i => (s.charCodeAt(i >> 3) >> (i & 7)) & 1; };

// ---------- Colors ----------
// Mixed in linear light, stored as ordinary sRGB bytes. Printed on paper: maroon and BC gold on
// ivory, ink for fine detail.
const toLinear = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toScreen = c => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const hex = n => [n >> 16, n >> 8, n].map(v => toLinear((v & 255) / 255));
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const bytes = c => c.map(v => Math.round(toScreen(v) * 255));
const C = {
  maroon: hex(0x8c2232), deep: hex(0x641724), signal: hex(0xc8394f), gold: hex(0xb29d6c),
  ink: hex(0x1a1416), sea: hex(0xece4d6), stone: hex(0xcfc3b2), water: hex(0xd3dadb),
  "is-gain": hex(0xe3c47a), "is-loss": hex(0x8c2232), "is-eth": hex(0xcdc2b0), // a position, as in styles.css
};

// ---------- Places ----------
const BC = { lon: -71.1685, lat: 42.3355 };
const LABELS = [
  { name: "Boston", lon: -71.0589, lat: 42.3601 },
  { name: "Cambridge", lon: -71.1097, lat: 42.3736 },
  { name: "Chestnut Hill", ...BC, home: true },
];
const sphere = (lon, lat) => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
const load = name => fetch(`assets/data/${name}.json`).then(r => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r.json(); });

// ---------- Shaders ----------
// The camera sits at (0, 0, distance) looking down -z. gl_VertexID 0–3 are a square's corners.
const HEAD = `#version 300 es
precision highp float;
uniform vec3 uCamera; // focal length over aspect, focal length, distance
uniform mat4 uModel;
uniform float uAlpha;
flat out vec4 vColor;
vec4 place(vec3 p) {
  vec3 w = (uModel * vec4(p, 1.)).xyz;
  float away = uCamera.z - w.z;
  return vec4(uCamera.xy * w.xy, away * 1.0005 - .2001, away); // near .1, far 400
}
vec2 corner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1) - .5; }
`;
// Tiles lying on the globe, each squared up to its local east and north.
const GLOBE = `
layout(location=0) in vec3 at;
layout(location=1) in vec3 color;
uniform vec2 uTile; // size, distance from the center
void main() {
  vec2 c = corner() * uTile.x;
  vec3 east = normalize(vec3(at.z, 0., -at.x));
  gl_Position = place(at * uTile.y + east * c.x + cross(at, east) * c.y);
  vColor = vec4(color, uAlpha);
}`;
// Single points (sea, stars) and the globe's body, a disc.
const POINTS = `
layout(location=0) in vec3 at;
uniform vec3 uColor;
uniform float uSize;
void main() { gl_Position = place(at); gl_PointSize = uSize; vColor = vec4(uColor, uAlpha); }`;
// Flat rectangles: the map, its pin, the reservoir.
const FLAT = `
layout(location=0) in vec4 box; // center, size
layout(location=1) in vec3 color;
uniform float uLift;
void main() { gl_Position = place(vec3(box.xy + corner() * box.zw, uLift)); vColor = vec4(color, uAlpha); }`;
// The field of pixels between globe and map: opens outward from the center, a little unevenly,
// so the coastline emerges as pixels rather than behind a wipe.
const FIELD = `
layout(location=0) in float seed;
layout(location=1) in vec3 color;
uniform vec4 uGrid; // columns, rows, visible width and height
uniform vec2 uOpen; // progress, how much of its cell a pixel fills
void main() {
  int columns = int(uGrid.x);
  vec2 at = (vec2(gl_InstanceID % columns, gl_InstanceID / columns) + .5) / uGrid.xy - .5;
  float delay = length(at) * .045 + seed * .012;
  float size = uOpen.y * (1. - smoothstep(.275 + delay, .325 + delay, uOpen.x));
  gl_Position = place(vec3((at * vec2(1., -1.) + corner() * size / uGrid.xy) * uGrid.zw, 1.));
  vColor = vec4(color, uAlpha);
}`;
// Campus blocks: they grow outward from Gasson Hall, then lift off and land as the table's bars,
// losing the sunlight on the way so they arrive in exactly the bars' color.
const BLOCKS = `
layout(location=0) in vec3 at;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 here;   // x, y, height, distance from Gasson Hall
layout(location=3) in vec4 there;  // x, y, head start, 1 (0: no place in the table)
layout(location=4) in vec3 hereColor;
layout(location=5) in vec3 thereColor;
uniform vec2 uBuild; // the growing edge, how far along the rebuild is
const vec3 SUN = vec3(-.3586, .5976, .7171);
vec3 toLinear(vec3 c) { return pow((c + .055) / 1.055, vec3(2.4)); }
vec3 toScreen(vec3 c) { return 1.055 * pow(c, vec3(1. / 2.4)) - .055; }
void main() {
  float grown = clamp((uBuild.x - here.w) / 30., 0., 1.);
  float e = smoothstep(there.z, there.z + .8, uBuild.y);
  vec3 size = mix(vec3(.9, .9, max(.02, here.z * grown)), vec3(.96, .96, .6) * there.w, e);
  gl_Position = place(vec3(mix(here.xy, there.xy, e), sin(3.14159 * e) * 9.) + at * size);
  float light = .45 + .61 * max(dot(normalize(mat3(uModel) * normal), SUN), 0.);
  vec3 color = mix(toLinear(hereColor), toLinear(thereColor), e) * mix(min(light, 1.), 1., e);
  vColor = vec4(toScreen(color), uAlpha);
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
flat in vec4 vColor;
out vec4 color;
void main() { color = vColor; }`;

// Rotate about x, then y, then z; scale; move.
function matrix(x, y, z, scale, mx, my, mz) {
  const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  return [
    c * e, a * f + b * e * d, b * f - a * e * d, 0,
    -c * f, a * e - b * f * d, b * e + a * f * d, 0,
    d, -b * c, a * c, 0,
  ].map(v => v * scale).concat(mx, my, mz, 1);
}

async function main() {
  // Browsers that don't know the (scripting) media feature need the pinned layout switched on.
  if (!reduce && pinned && !matchMedia("(scripting: enabled)").matches) pinned.media = "all";
  const earth = window.FOBCEarth; // assets/data/earth.js, loaded just before this file
  if (!earth) throw new Error("no globe data");
  const places = Promise.all([load("boston"), load("campus")]);
  places.catch(() => {}); // reported where it is awaited
  await new Promise(painted => requestAnimationFrame(() => setTimeout(painted))); // the headline goes first
  const gl = canvas.getContext("webgl2", { antialias: true });
  if (!gl) return plain();

  // ---------- The GPU, in four helpers ----------
  const made = []; // how to rebuild everything if the browser takes the context away
  const make = build => { const it = {}; const run = () => Object.assign(it, build()); run(); made.push(run); return it; };
  const program = vertex => make(() => {
    const id = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, HEAD + vertex], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(id, shader);
    }
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`story shader: ${gl.getProgramInfoLog(id)}`);
    const at = {};
    for (let i = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) || 0; i--;) { const { name } = gl.getActiveUniform(id, i); at[name] = gl.getUniformLocation(id, name); }
    return { id, at };
  });
  // Attributes are [numbers per item, data, items per instance]; Uint8 data is read as 0–1.
  const mesh = (count, ...attributes) => make(() => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const buffers = attributes.map(([size, data, each = 1], i) => {
      const buffer = gl.createBuffer(), small = data instanceof Uint8Array;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, small ? gl.UNSIGNED_BYTE : gl.FLOAT, small, 0, 0);
      gl.vertexAttribDivisor(i, each);
      return buffer;
    });
    return { vao, buffers, count };
  });
  const paint = (program, mesh, numbers, mode = gl.TRIANGLE_STRIP, vertices = 4) => {
    gl.useProgram(program.id);
    gl.uniform3f(program.at.uCamera, focal * H / W, focal, dist);
    for (const name in numbers) {
      const value = numbers[name], at = program.at[name];
      if (value.length === 16) gl.uniformMatrix4fv(at, false, value);
      else if (value.length) gl[`uniform${value.length}fv`](at, value);
      else gl.uniform1f(at, value);
    }
    gl.bindVertexArray(mesh.vao);
    if (mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLES) gl.drawArraysInstanced(mode, 0, vertices, mesh.count);
    else gl.drawArrays(mode, 0, mesh.count);
  };
  const globeTiles = program(GLOBE), points = program(POINTS), flat = program(FLAT), field = program(FIELD), blocks = program(BLOCKS);
  const floats = rows => new Float32Array(rows.flat());
  const colors = rows => new Uint8Array(rows.flatMap(bytes));

  // ---------- Earth: squares on a Fibonacci sphere ----------
  const set = earth[phone.matches ? "mobile" : "desktop"], isLand = bits(set.land);
  const land = [], sea = [];
  for (let i = 0; i < set.n; i++) {
    const y = 1 - (i + 0.5) / set.n * 2, r = Math.sqrt(1 - y * y), a = Math.PI * (3 - Math.sqrt(5)) * i;
    (isLand(i) ? land : sea).push([r * Math.sin(a), y, r * Math.cos(a)]);
  }
  const tile = Math.sqrt(4 * Math.PI / set.n) * 0.8;
  const landMesh = mesh(land.length, [3, floats(land)], [3, colors(land.map((_, i) => { const r = hash(i); return r > 0.985 ? C.gold : r > 0.86 ? C.deep : r > 0.78 ? C.signal : C.maroon; }))]);
  const seaDots = sea.filter((_, i) => i % 3 === 0).map(v => v.map(n => n * 1.001));
  const seaMesh = mesh(seaDots.length, [3, floats(seaDots), 0]);
  const markerMesh = mesh(1, [3, floats([sphere(rad(BC.lon), rad(BC.lat))])], [3, colors([C.gold])]);
  const rim = Array.from({ length: 160 }, (_, i) => [Math.cos(i / 80 * Math.PI), Math.sin(i / 80 * Math.PI), 0]);
  const discMesh = mesh(rim.length, [3, floats(rim), 0]);
  const stars = Array.from({ length: 1400 }, (_, i) => {
    const u = hash(i * 3) * 2 - 1, a = hash(i * 3 + 1) * Math.PI * 2, r = 40 + hash(i * 3 + 2) * 20, s = Math.sqrt(1 - u * u);
    return [s * Math.cos(a) * r, u * r, s * Math.sin(a) * r - 10];
  });
  const starMesh = mesh(stars.length, [3, floats(stars), 0]);
  const fieldGrid = phone.matches ? [26, 34] : [48, 40];
  const fieldCells = Array.from({ length: fieldGrid[0] * fieldGrid[1] }, (_, i) => i);
  const fieldMesh = mesh(fieldCells.length, [1, new Float32Array(fieldCells.map(i => hash(i + 51)))], [3, colors(fieldCells.map(i => mix(C.maroon, C.deep, hash(i + 21) * 0.3)))]);

  // ---------- Boston and the campus arrive while the globe is on screen ----------
  let ground = null;
  function build([boston, campus]) {
    const isDry = bits(boston.land), [bx, by] = boston.bc;
    const cells = [];
    for (let j = 0; j < boston.h; j++) for (let i = 0; i < boston.w; i++) if (isDry(j * boston.w + i)) cells.push([i - bx, by - j]);
    const mapMesh = mesh(cells.length, [4, floats(cells.map(([x, y]) => [x, y, 0.82, 0.82]))],
      [3, colors(cells.map(([x, y], k) => mix(mix(C.maroon, C.deep, 0.35 + 0.35 * hash(k + 7)), C.stone, clamp01(Math.hypot(x, y) / 110) * 0.7)))]);
    // The pin and the square ring that spreads from it, as four strips.
    const pinMesh = mesh(1, [4, floats([[0, 0, 1.4, 1.4]])], [3, colors([C.ink])]);
    const mid = 1.22, thick = 0.177, ring = [[0, mid, 2 * mid + thick, thick], [0, -mid, 2 * mid + thick, thick], [mid, 0, thick, 2 * mid - thick], [-mid, 0, thick, 2 * mid - thick]];
    const ringMesh = mesh(4, [4, floats(ring)], [3, colors(ring.map(() => C.ink))]);

    // Campus voxels: [x, y, height, kind], kind 1 a BC building, 2 Gasson Hall, 0 anything else.
    const [lon0, lat0, lon1, lat1] = campus.bbox;
    const cx = (BC.lon - lon0) / (lon1 - lon0) * campus.w, cy = (lat1 - BC.lat) / (lat1 - lat0) * campus.h;
    const voxel = ([x, y, h, kind]) => ({ x: x - cx + 0.5, y: cy - y - 0.5, h: h * 1.7, tall: h, kind, dist: Math.hypot(x - cx, y - cy) });
    const all = campus.voxels.map(voxel), own = all.filter(v => v.kind > 0), other = all.filter(v => v.kind === 0);
    const here = list => [4, floats(list.map(v => [v.x, v.y, v.h, v.dist]))];
    const corners = [], normals = [];
    for (const [n, u, v] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        corners.push(n.map((c, i) => (c + u[i] * a + v[i] * b) / 2 + (i === 2 ? 0.5 : 0))); normals.push(n); // standing on z = 0
      }
    }
    const box = [[3, floats(corners), 0], [3, floats(normals), 0]];
    const ownColors = colors(own.map((v, i) => (v.kind === 2 ? C.gold : mix(mix(C.maroon, C.signal, Math.min(0.5, v.tall * 0.08) * hash(i)), C.deep, 0.25 * hash(i + 3)))));
    const otherColors = colors(other.map((_, i) => C.stone.map(v => v * (0.92 + 0.12 * hash(i)))));
    const seat = [4, new Float32Array(own.length * 4)], seatColors = [3, new Uint8Array(own.length * 3)]; // filled by layoutTable
    const ownMesh = mesh(own.length, ...box, here(own), seat, [3, ownColors], seatColors);
    const otherMesh = mesh(other.length, ...box, here(other), [4, new Float32Array(other.length * 4)], [3, otherColors], [3, otherColors]);
    const waterMesh = mesh(campus.water.length, [4, floats(campus.water.map(([x, y]) => [x - cx + 0.5, cy - y - 0.5, 1, 1]))], [3, colors(campus.water.map(() => C.water))]);

    // ---------- Labels, in HTML ----------
    const label = (className, text) => { const el = document.createElement("span"); el.className = className; el.textContent = text; layer.append(el); return el; };
    const [west, south, east, north] = boston.bbox;
    const mapLabels = LABELS.map(l => ({ home: l.home, el: label("map-label" + (l.home ? " is-home" : ""), l.name), x: (l.lon - west) / (east - west) * boston.w - bx, y: by - (north - l.lat) / (north - south) * boston.h }));
    const gasson = own.filter(v => v.kind === 2), mean = key => gasson.reduce((s, v) => s + v[key], 0) / (gasson.length || 1);
    const hall = { el: label("topic-tag is-home", "Gasson Hall"), x: mean("x"), y: mean("y"), h: Math.max(0, ...gasson.map(v => v.h)) };
    // What the club covers, pinned to the tallest BC buildings that stand well apart.
    const topics = [...section.querySelectorAll(".topic-source li")].map(li => li.textContent.trim());
    const tags = [];
    for (const v of own.filter(v => v.kind === 1).sort((a, b) => b.h - a.h)) {
      if (tags.length === topics.length) break;
      if ([...tags, hall].every(t => Math.hypot(t.x - v.x, t.y - v.y) > (W < 720 ? 40 : 30))) tags.push({ el: label("topic-tag", topics[tags.length]), x: v.x, y: v.y, h: v.h });
    }
    const spread = Math.max(...all.map(v => v.dist)) + 30;
    // From north to south, west to east: the order blocks take their seats in the table.
    const queue = own.map((_, i) => i).sort((a, b) => own[b].y - own[a].y || own[a].x - own[b].x);
    ground = { boston, campus, mapMesh, pinMesh, ringMesh, own, ownMesh, otherMesh, waterMesh, seat, seatColors, queue, mapLabels, hall, tags, spread };
    resize();
  }

  // ---------- The portfolio table ----------
  // One row per position, its bar made of campus blocks in proportion to its weight. HTML cells
  // line up with the rows, so the figure ends as a table that can be read.
  const { pct, eth, share } = window.FOBCBook?.fmt || {};
  const tableEl = document.createElement("div");
  tableEl.className = "story-table";
  let table = null;
  // Widths of the columns either side of the bars, and the outer padding.
  const columns = () => (W < 480 ? { left: 78, right: 122, pad: 12 } : W < 720 ? { left: 112, right: 214, pad: 18 } : { left: 168, right: 250, pad: 32 });
  function layoutTable() {
    const book = window.FOBCBook?.current || window.FOBCBook?.snapshot; // the live book once it has arrived
    if (!ground || !book?.positions.length) return;
    const n = ground.own.length, k = book.positions.length, top = book.positions[0].weight || 1;
    const total = book.positions.reduce((a, h) => a + h.weight / top, 0);
    const c = columns(), bar = Math.max(60, W - c.left - c.right - c.pad * 2), room = Math.min(H * 0.57, H - 112);
    // Bars this many blocks thick, as tall as the room allows. Thinner bars are longer ones, and the
    // longest always spans the space between the columns.
    let thick, pitch, lengths, long, height;
    const plan = blocks => {
      thick = blocks; pitch = thick + Math.max(1, Math.round(thick * 0.7));
      lengths = book.positions.map(h => Math.max(1, Math.round(h.weight / top * n / (thick * total))));
      lengths[0] += Math.floor((n - lengths.reduce((a, b) => a + b, 0) * thick) / thick);
      long = Math.max(...lengths); height = k * pitch - (pitch - thick);
      return height * bar / long;
    };
    for (let blocks = 40; plan(blocks) > room * 1.04 && blocks > 1;) blocks--;
    const seats = ground.seat[1], paint = ground.seatColors[1];
    let m = 0;
    const sit = (x, y, color, shown) => { const i = ground.queue[m]; seats.set([x, y, i % 97 / 97 * 0.2, shown], i * 4); paint.set(bytes(color), i * 3); m++; };
    const rows = book.positions.map((h, r) => {
      const y = height / 2 - r * pitch, kind = window.FOBCBook.kind(h);
      for (let x = 0; x < lengths[r]; x++) for (let j = 0; j < thick && m < n; j++) sit(x + 0.5 - long / 2, y - j - 0.5, C[kind], 1);
      return { ...h, top: y, mid: y - thick / 2, end: lengths[r] - long / 2, bottom: y - thick, kind };
    });
    while (m < n) sit(long / 2, -height / 2, C.maroon, 0);
    for (const [i, data] of [[3, seats], [5, paint]]) { gl.bindBuffer(gl.ARRAY_BUFFER, ground.ownMesh.buffers[i]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); }

    const cell = (cls, html) => `<span class="${cls}">${html}</span>`, tint = v => (v == null || pct(v) === "0.0%" ? "" : v > 0 ? " is-up" : " is-down");
    const row = (cls, left, value, weight, roi, sign) => `<div class="st-row${cls}">${cell("st-left", left)}${cell("st-right", cell("st-val", value) + cell("st-w", weight) + cell("st-roi" + tint(sign), roi))}</div>`;
    tableEl.innerHTML = row(" st-head", "Position", "Value, ETH", "Weight", "Return") +
      rows.map(r => row("", `<b>${r.ticker}</b><small>${r.name}</small>`, r.valueEth == null ? "—" : eth(r.valueEth), share(r.weight), r.roi == null ? "—" : pct(r.roi), r.roi) + `<span class="st-bar ${r.kind}"></span>`).join("") +
      row(" st-total", '<b><span class="st-long">Net asset value</span><span class="st-short">NAV</span></b>', book.navEth == null ? "—" : `${eth(book.navEth)} ETH`, "100%", book.ret == null ? "—" : pct(book.ret), book.ret);
    tableEl.classList.toggle("is-narrow", W < 480);
    tableEl.classList.toggle("is-compact", W < 720);
    tableEl.classList.toggle("is-tight", pitch * bar / long < 38);
    if (!tableEl.parentNode) layer.append(tableEl);
    for (const name in c) tableEl.style.setProperty(`--st-${name}`, `${c[name]}px`);
    const lines = [...tableEl.querySelectorAll(".st-row")], bars = [...tableEl.querySelectorAll(".st-bar")];
    table = { long, height, rows, lines, bars };
  }

  // ---------- Sizes ----------
  const SPREAD = rad(0.4) * Math.cos(rad(BC.lat)); // how wide the regional map is on a globe of radius 1
  const focal = 1 / Math.tan(rad(35 / 2));
  let W = 1, H = 1, dist = 4, viewW = 1, viewH = 1, mapW = 1, campusW = 1, toMap = 600, toCampus = 12000, ratio = 1;
  function resize() {
    const frame = reduce ? chapters[0].querySelector(".chapter-figure") : canvas;
    W = frame.clientWidth || 1; H = frame.clientHeight || 1;
    ratio = Math.min(devicePixelRatio || 1, phone.matches ? 1.75 : 2);
    canvas.width = Math.floor(W * ratio); canvas.height = Math.floor(H * ratio);
    dist = Math.max(4.2, 1.3 * focal / Math.min(1, W / H) + 1);
    viewH = 2 * (dist - 1) / focal; viewW = viewH * W / H; // what shows at the depth of the map
    if (ground) {
      // Chestnut Hill sits a third of the way across the map: size it so no edge shows around the pin.
      const { boston, campus } = ground, x = boston.bc[0] / boston.w, y = boston.bc[1] / boston.h;
      mapW = Math.max(viewW / 2 / Math.min(x, 1 - x), viewH / 2 / Math.min(y, 1 - y) * boston.w / boston.h) * 1.03;
      campusW = Math.max(viewW, viewH * campus.w / campus.h) * (phone.matches ? 1.6 : 1.15);
      toMap = mapW / SPREAD;
      toCampus = toMap * campusW / (mapW * (campus.bbox[2] - campus.bbox[0]) / (boston.bbox[2] - boston.bbox[0]));
      layoutTable();
    }
    dirty = true;
  }

  // ---------- One frame ----------
  // Labels are placed every frame: write only what changed, and nothing for one that is hidden or
  // off the figure, so a settled frame costs no style recalculation.
  const write = (el, key, value) => { if (el[`_${key}`] !== value) { el.style.setProperty(key, value); el[`_${key}`] = value; } };
  function put(el, [x, y], alpha) {
    const shown = alpha > 0.004 && x > 0 && x < W && y > 0 && y < H;
    write(el, "opacity", shown ? alpha.toFixed(2) : "0");
    if (shown) write(el, "transform", `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
  }
  const project = (m, x, y, z) => {
    const away = dist - (m[2] * x + m[6] * y + m[10] * z + m[14]);
    return [(1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * focal * H / W / away) / 2 * W, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * focal / away) / 2 * H];
  };

  gl.clearColor(0, 0, 0, 0);
  function draw(p, t) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.CULL_FACE); gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // One zoom from orbit to campus. It rests on the regional map between the two moves.
    const zoom = Math.log(toMap) * smooth(0, 0.34, p) + Math.log(toCampus / toMap) * smooth(0.44, 0.58, p), scale = Math.exp(zoom);

    // The globe drifts, then turns Boston to face the reader.
    const turn = smooth(0, 0.14, p), drift = 0.75 + t * 0.05, globeA = 1 - smooth(0.21, 0.26, p);
    if (globeA > 0.001) {
      const starA = 0.18 * (1 - smooth(0, Math.log(8), zoom));
      if (starA > 0.001) paint(points, starMesh, { uModel: matrix(0, t * 0.004, 0, 1, 0, 0, 0), uColor: C.ink.map(toScreen), uSize: 1.3 * ratio, uAlpha: starA }, gl.POINTS);
      // The body is the circle where sight lines graze the sphere: what lies behind it stays hidden.
      const radius = 0.996 * scale, cos = radius / (scale + dist - 1);
      paint(points, discMesh, { uModel: matrix(0, 0, 0, radius * Math.sqrt(1 - cos * cos), 0, 0, 1 - scale + radius * cos), uColor: C.sea.map(toScreen), uSize: 1, uAlpha: globeA }, gl.TRIANGLE_FAN);
      const globe = matrix(lerp(0.32, rad(BC.lat), turn), Math.atan2(Math.sin(drift), Math.cos(drift)) * (1 - turn) - rad(BC.lon), 0, scale, 0, 0, 1 - scale);
      paint(points, seaMesh, { uModel: globe, uColor: C.ink.map(toScreen), uSize: (phone.matches ? 1.6 : 2) * ratio, uAlpha: 0.22 * globeA }, gl.POINTS);
      paint(globeTiles, landMesh, { uModel: globe, uTile: [tile, 1.002], uAlpha: globeA });
      paint(globeTiles, markerMesh, { uModel: globe, uTile: [tile * (1.4 + 0.12 * Math.sin(t * 2.4)), 1.004], uAlpha: globeA });
    }

    let view = null;
    if (ground) {
      // The map waits at the size of the figure while the field covers it, then the dive goes on.
      const mapA = smooth(0.25, 0.28, p) * (1 - smooth(Math.log(toCampus * 0.45), Math.log(toCampus * 0.85), zoom));
      const map = matrix(0, 0, 0, Math.max(1, scale / toMap) * mapW / ground.boston.w, 0, 0, 1);
      if (mapA > 0.001) {
        const pinA = mapA * (1 - smooth(Math.log(toMap * 1.6), Math.log(toMap * 2.6), zoom)), pulse = t * 0.7 % 1;
        paint(flat, ground.mapMesh, { uModel: map, uLift: 0, uAlpha: mapA });
        if (pinA > 0.001) {
          paint(flat, ground.ringMesh, { uModel: matrix(0, 0, 0, map[0] * (1 + pulse * 2.4), 0, 0, 1), uLift: 0, uAlpha: pinA * (1 - pulse) });
          paint(flat, ground.pinMesh, { uModel: map, uLift: 0.01, uAlpha: pinA });
        }
      }
      // The campus rises, tilts and turns; then its blocks rebuild as the table, square to the reader.
      const campusA = smooth(Math.log(toCampus * 0.3), Math.log(toCampus * 0.7), zoom), rise = smooth(0.5, 0.7, p), morph = smooth(0.8, 0.93, p);
      const c = columns(), bar = Math.max(60, W - c.left - c.right - c.pad * 2), unit = viewW / W, size = campusW / ground.campus.w;
      const swing = smooth(0.55, 0.8, p) * 0.55 + Math.sin(t * 0.15) * 0.03;
      const land = matrix(-smooth(0.52, 0.68, p) * 0.98 * (1 - morph), 0, swing * (1 - morph),
        scale / toCampus * lerp(size, table ? bar * unit / table.long : size, morph), morph * (c.left + c.pad + bar / 2 - W / 2) * unit, morph * 6 * unit, 1);
      if (campusA > 0.001) {
        const build = [rise * ground.spread, morph], othersA = campusA * (1 - smooth(0.79, 0.87, p));
        if (othersA > 0.001) {
          paint(flat, ground.waterMesh, { uModel: land, uLift: 0.01, uAlpha: othersA });
          paint(blocks, ground.otherMesh, { uModel: land, uBuild: [build[0], 0], uAlpha: othersA }, gl.TRIANGLES, 36);
        }
        const ownA = campusA * (1 - smooth(0.93, 0.95, p)); // the crisp HTML bars take over
        if (ownA > 0.001) paint(blocks, ground.ownMesh, { uModel: land, uBuild: build, uAlpha: ownA }, gl.TRIANGLES, 36);
      }
      view = { map, mapA, land, rise };
    }

    const fieldA = smooth(0.16, 0.22, p);
    if (p > 0.16 && p < 0.37) {
      gl.disable(gl.DEPTH_TEST);
      paint(field, fieldMesh, { uModel: matrix(0, 0, 0, 1, 0, 0, 0), uGrid: [...fieldGrid, viewW, viewH], uOpen: [p, lerp(0.9, 0.985, fieldA)], uAlpha: fieldA });
    }
    if (view) annotate(p, zoom, view);
  }

  function annotate(p, zoom, { map, mapA, land, rise }) {
    // Geist Mono sets a fixed number of pixels to the letter, so no label needs measuring.
    for (const l of ground.mapLabels) {
      const at = project(map, l.x, l.y, 0), left = at[0] + l.el.textContent.length * 7.92 + 36 > W;
      if (left !== l.left) l.el.classList.toggle("is-left", l.left = left);
      put(l.el, at, mapA * smooth(0.32, 0.38, p) * (l.home ? 1 : 1 - smooth(Math.log(toMap * 1.4), Math.log(toMap * 3), zoom)));
    }
    [ground.hall, ...ground.tags].forEach(({ el, x, y, h }, i) => {
      const [px, py] = project(land, x, y, h * rise + 1.5);
      put(el, [px, py], py < 40 ? 0 : smooth(0.585 + i * 0.014, 0.62 + i * 0.014, p) * (1 - smooth(0.76, 0.8, p)));
      // Keep the whole tag inside the figure; its stem still points at the building.
      const half = el.textContent.length * 3.78 + 17;
      write(el, "--nudge", `${Math.round(Math.max(half - px, Math.min(0, W - half - px)))}px`);
    });
    if (!table) return;
    const shown = smooth(0.91, 0.96, p);
    write(tableEl, "opacity", shown.toFixed(2));
    if (!shown) return;
    const at = (x, y) => project(land, x, y, 0.6), left = -table.long / 2;
    table.lines.forEach((el, i) => {
      const r = table.rows[i - 1];
      write(el, "transform", `translateY(${(i === 0 ? at(left, table.height / 2)[1] - 22 : r ? at(left, r.mid)[1] : at(left, -table.height / 2)[1] + 30).toFixed(1)}px)`);
    });
    table.bars.forEach((el, i) => {
      const r = table.rows[i], a = at(left, r.top).map(Math.round), b = at(r.end, r.bottom).map(Math.round);
      write(el, "transform", `translate(${a[0]}px, ${a[1]}px)`);
      write(el, "width", `${Math.max(2, b[0] - a[0])}px`);
      write(el, "height", `${Math.max(2, b[1] - a[1])}px`);
      write(el, "opacity", smooth(0.92, 0.95, p).toFixed(2));
    });
  }

  let dirty = true;

  // ---------- Reduced motion: a still for every chapter ----------
  if (reduce) {
    const stills = () => {
      resize();
      chapters.forEach((chapter, i) => {
        const frame = chapter.querySelector(".chapter-figure"), copy = document.createElement("canvas");
        draw([0, 0.13, 0.4, 0.76, 1][i], 0);
        copy.width = canvas.width; copy.height = canvas.height;
        copy.getContext("2d").drawImage(canvas, 0, 0);
        frame.replaceChildren(copy, layer.cloneNode(true));
      });
    };
    build(await places);
    stills();
    addEventListener("fobc:book", stills);
    new ResizeObserver(stills).observe(chapters[0].querySelector(".chapter-figure"));
    return;
  }

  // ---------- Scrolling ----------
  const starts = chapters.map(c => Number(c.dataset.at));
  const rail = [...section.querySelectorAll(".story-rail li")];
  const caption = section.querySelector(".story-fig-label"), bar = section.querySelector(".story-progress");
  let active = 0, stickyTop = 0;
  const travel = () => Math.max(1, section.offsetHeight - stage.offsetHeight);
  // The stage is already pinned under the header at the top of the page, so the first pixel counts.
  const progress = () => clamp01((stickyTop - section.getBoundingClientRect().top) / travel());
  function follow(p) {
    let now = 0;
    starts.forEach((s, i) => { if (p >= s) now = i; });
    if (now !== active) {
      active = now;
      [chapters, rail].forEach(list => list.forEach((el, i) => el.classList.toggle(list === rail ? "is-current" : "is-active", i === now)));
      caption.textContent = chapters[now].dataset.figure;
    }
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
  }
  // Tabbing to a link in a chapter that isn't showing brings the story to it.
  chapters.forEach((c, i) => c.addEventListener("focusin", () => {
    if (i === active) return;
    const p = i === chapters.length - 1 ? 1 : (starts[i] + starts[i + 1]) / 2;
    scrollTo({ top: section.offsetTop - stickyTop + p * travel(), behavior: "instant" });
    show(p); // straight there, without easing through the chapters between
  }));

  let shown = 0, running = false, visible = true, frameId = 0, last = 0, drawnAt = -1;
  const started = performance.now();
  const show = (p = progress(), t = (performance.now() - started) / 1000) => { shown = p; dirty = false; drawnAt = p; follow(p); draw(p, t); };
  // When the reader stops scrolling only slow, ambient motion is left (the drift of the globe, the
  // pulse of the pin), so idle frames draw at half rate. The finished table doesn't move at all:
  // it draws once and waits.
  function frame(now) {
    if (!running) return;
    frameId = requestAnimationFrame(frame);
    const target = progress(), settled = Math.abs(target - shown) < 0.0002, wait = now - last;
    if (settled && !dirty && ((target >= 0.96 && drawnAt === target) || wait < 30)) return;
    last = now;
    show(settled ? target : shown + (target - shown) * (1 - Math.exp(-Math.min(wait, 50) / 75)), (now - started) / 1000);
  }
  const play = () => { if (!running && visible && !document.hidden) { running = true; last = performance.now(); frameId = requestAnimationFrame(frame); } };
  const pause = () => { running = false; cancelAnimationFrame(frameId); };

  const fit = () => { stickyTop = parseFloat(getComputedStyle(stage).top) || 0; resize(); show(running ? shown : undefined); };
  fit();
  section.classList.add("story-ready");
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; visible ? play() : pause(); }).observe(section);
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : play()));
  // Where animation frames are held back (a background tab, some embedded views), scrolling still redraws.
  addEventListener("scroll", () => { if (!running) show(); }, { passive: true });
  addEventListener("fobc:book", () => { layoutTable(); dirty = true; });
  canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); pause(); });
  canvas.addEventListener("webglcontextrestored", () => { made.forEach(run => run()); layoutTable(); dirty = true; play(); });
  play();
  window.FOBCStory = { draw: show };
  build(await places.catch(error => { pause(); throw error; }));
}

// Without WebGL, or if the map data can't be read, the chapters stand as plain pages.
function plain(error) {
  if (error) console.warn("FOBC story unavailable:", error);
  if (pinned) pinned.media = "not all";
  section.classList.add("story-plain");
}
main().catch(plain);
