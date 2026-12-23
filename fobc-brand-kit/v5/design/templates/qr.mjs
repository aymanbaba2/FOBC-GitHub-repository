// A QR code for a web address, drawn from the same square cells as the alphabet.
// Holds up to 106 characters. The size and the strength are chosen for you.

// Per version (1 to 6): error-correction bytes per block, then the data bytes of each block.
const TABLE = {
  L: [[7, [19]], [10, [34]], [15, [55]], [20, [80]], [26, [108]], [18, [68, 68]]],
  M: [[10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]]],
  Q: [[13, [13]], [22, [22]], [18, [17, 17]], [26, [24, 24]], [18, [15, 15, 16, 16]], [24, [19, 19, 19, 19]]],
  H: [[17, [9]], [28, [16]], [22, [13, 13]], [16, [9, 9, 9, 9]], [22, [11, 11, 12, 12]], [28, [15, 15, 15, 15]]],
};
const LEVEL = { L: 1, M: 0, Q: 3, H: 2 };
const sum = a => a.reduce((s, v) => s + v, 0);

// Arithmetic in the field the code's error correction uses.
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
function correction(data, n) {
  let gen = [1]; for (let i = 0; i < n; i++) { const next = Array(gen.length + 1).fill(0); gen.forEach((g, k) => { next[k] ^= g; next[k + 1] ^= mul(g, EXP[i]); }); gen = next; }
  const rest = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = rest[i]; if (f) for (let k = 0; k < gen.length; k++) rest[i + k] ^= mul(gen[k], f); }
  return rest.slice(data.length);
}

const MASKS = [(r, c) => (r + c) % 2 === 0, r => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => (r * c) % 2 + (r * c) % 3 === 0,
  (r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0];

// Returns { n, on(row, col) }: an n × n square of cells, without its quiet margin.
export function qr(value) {
  const bytes = [...new TextEncoder().encode(value)];
  // The smallest code that holds the address with medium correction, then the strongest
  // correction that still fits that size.
  const v = [1, 2, 3, 4, 5, 6].find(k => sum(TABLE.M[k - 1][1]) - 2 >= bytes.length);
  if (!v) throw new Error(`Too long for a QR code: ${bytes.length} characters, 106 at most.`);
  const level = ['H', 'Q', 'M'].find(l => sum(TABLE[l][v - 1][1]) - 2 >= bytes.length), [ec, blocks] = TABLE[level][v - 1], room = sum(blocks);

  const bits = []; const put = (x, k) => { for (let i = k - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8));
  put(0, Math.min(4, room * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let i = 0; data.length < room; i++) data.push(i % 2 ? 17 : 236);

  let at = 0; const parts = blocks.map(k => data.slice(at, at += k)), fix = parts.map(p => correction(p, ec)), out = [];
  for (let i = 0; i < Math.max(...blocks); i++) for (const p of parts) if (i < p.length) out.push(p[i]);
  for (let i = 0; i < ec; i++) for (const f of fix) out.push(f[i]);

  const n = v * 4 + 17, cell = Array.from({ length: n }, () => Array(n).fill(null)); // null = still free
  const eye = (r, c) => { for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) if (cell[r + y]?.[c + x] !== undefined) { const d = Math.max(Math.abs(y - 3), Math.abs(x - 3)); cell[r + y][c + x] = d !== 2 && d < 4; } };
  eye(0, 0); eye(0, n - 7); eye(n - 7, 0);
  if (v > 1) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) cell[n - 7 + y][n - 7 + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1;
  for (let i = 8; i < n - 8; i++) cell[6][i] = cell[i][6] = i % 2 === 0;
  const spots = [[], []]; // the two copies of the format bits
  for (let i = 0; i < 15; i++) {
    spots[0].push(i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i]);
    spots[1].push(i < 8 ? [8, n - 1 - i] : [n - 15 + i, 8]);
  }
  for (const [r, c] of spots.flat()) cell[r][c] = false;
  cell[n - 8][8] = true;

  const free = []; // where data goes: two columns at a time, up and down, from the right
  for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; for (const x of [c, c - 1]) if (cell[r][x] === null) free.push([r, x]); } }
  const stream = out.flatMap(b => [7, 6, 5, 4, 3, 2, 1, 0].map(i => b >> i & 1));

  let best = null;
  MASKS.forEach((mask, m) => {
    const g = cell.map(r => [...r]); free.forEach(([r, c], i) => { g[r][c] = Boolean(stream[i] ?? 0) !== mask(r, c); });
    let f = LEVEL[level] << 3 | m, rem = f << 10; for (let i = 14; i >= 10; i--) if (rem >> i & 1) rem ^= 0x537 << (i - 10);
    f = (f << 10 | rem) ^ 0x5412;
    for (const copy of spots) copy.forEach(([r, c], i) => { g[r][c] = Boolean(f >> i & 1); });
    const cost = penalty(g, n); if (!best || cost < best.cost) best = { g, cost };
  });
  return { n, on: (r, c) => best.g[r][c] };
}

// How hard a pattern is to scan: long runs, solid squares, false eyes, uneven ink.
function penalty(g, n) {
  let cost = 0, dark = 0; const line = [g, g[0].map((_, c) => g.map(r => r[c]))];
  for (const rows of line) for (const r of rows) {
    for (let i = 0, j; i < n; i = j) { for (j = i; j < n && r[j] === r[i]; j++); if (j - i >= 5) cost += j - i - 2; }
    const s = r.map(x => x ? 1 : 0).join(''); for (const p of ['10111010000', '00001011101']) for (let i = s.indexOf(p); i >= 0; i = s.indexOf(p, i + 1)) cost += 40;
  }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { if (g[r][c]) dark++; if (r && c && g[r][c] === g[r - 1][c] && g[r][c] === g[r][c - 1] && g[r][c] === g[r - 1][c - 1]) cost += 3; }
  return cost + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}

// The code as an SVG path that fills a size × size square.
export function qrPath(value, x, y, size, fill) {
  const { n, on } = qr(value), u = size / n, r2 = v => Math.round(v * 100) / 100; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n;) { if (!on(r, c)) { c++; continue; } let e = c; while (e < n && on(r, e)) e++; d += `M${r2(c * u)} ${r2(r * u)}H${r2(e * u)}V${r2((r + 1) * u)}H${r2(c * u)}Z`; c = e; }
  return `<path data-qr="" transform="translate(${r2(x)} ${r2(y)})" d="${d}" fill="${fill}" shape-rendering="crispEdges"/>\n`;
}
