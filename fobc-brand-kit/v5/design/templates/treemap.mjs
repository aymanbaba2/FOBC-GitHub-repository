// A squarified treemap: each block's area is its share. Blocks hold words, and words are
// wider than tall, so blocks aim for `wide` times as wide as tall instead of square.
export function treemap(values, x, y, w, h, wide = 1.7) {
  const out = squarify(values, x, 0, w, h * wide).map(r => r && { x: r.x, y: y + r.y / wide, w: r.w, h: r.h / wide }), a = out.at(-2), b = out.at(-1);
  // A last sliver standing at the right edge would lose its name to the margin, so it lies down under its neighbor.
  if (a && b && b.w < w * .1 && b.x > a.x && Math.abs(a.y - b.y) + Math.abs(a.h - b.h) < .1) { const low = a.h * b.w / (a.w + b.w); if (low >= 30) { a.w += b.w; a.h -= low; Object.assign(b, { x: a.x, y: a.y + a.h, w: a.w, h: low }); } }
  return out;
}
function squarify(values, x, y, w, h) {
  const full = w;
  const total = values.reduce((a, v) => a + Math.max(0, v), 0) || 1, scale = w * h / total;
  const items = values.map((v, i) => ({ i, a: Math.max(0, v) * scale })), out = Array(values.length);
  const worst = (row, side) => { const s = row.reduce((a, r) => a + r.a, 0); return Math.max(...row.map(r => Math.max(side * side * r.a / (s * s), s * s / (side * side * r.a)))); };
  let i = 0;
  while (i < items.length) {
    const side = Math.min(w, h), tall = w >= h; let row = [items[i]], j = i + 1;
    while (j < items.length && worst([...row, items[j]], side) <= worst(row, side)) row.push(items[j++]);
    const s = row.reduce((a, r) => a + r.a, 0), depth = s / side; let p = 0;
    if (!tall && row.at(-1).a / depth < full * .14) row.reverse(); // a sliver never takes the page edge
    for (const r of row) { const len = r.a / depth; out[r.i] = tall ? { x, y: y + p, w: depth, h: len } : { x: x + p, y, w: len, h: depth }; p += len; }
    if (tall) { x += depth; w -= depth; } else { y += depth; h -= depth; }
    i = j;
  }
  return out;
}
