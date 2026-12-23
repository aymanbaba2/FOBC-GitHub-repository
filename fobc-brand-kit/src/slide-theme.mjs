// FOBC slides: Boston College in the register of a fund letter, with the logo adopted in December 2026.
// Every new deck imports this module instead of hard-coding colors, fonts, or chrome.
// Tokens come from brand/palette.json; the pixel Earth and bar glyphs from ./motif.mjs.
//
//   import { createDeck } from './slide-theme.mjs';
//   const deck = createDeck({ title: 'LLMs on Your Mac', series: 'Workshop', date: 'October 5, 2026' });
//   deck.cover({ title: 'LLMs on Your Mac', accent: 'Run one yourself.' });
//   deck.content({ title: 'Why local models', body: ['…'] });
//   await deck.save('out.pptx');
//
// Paper carries everything except the closing slide, which is night, like the site's Index.
// Emphasis is color, never italics: maroon on paper, gold on night.
import { createRequire } from 'node:module';
import { palette, globe, indexBars, steps, roman, LOGO } from './motif.mjs';

const require = createRequire(import.meta.url);
const pptxgen = require('pptxgenjs');
const hex = value => value.replace('#', '').toUpperCase();

export const C = Object.fromEntries(Object.entries(palette.colors).map(([k, v]) => [k, hex(v)]));
// Google Slides offers all three families; desktop PowerPoint needs them installed
// (see guides/slides.md) and otherwise substitutes the fallback listed in palette.json.
export const F = { serif: palette.fonts.serif.family, sans: palette.fonts.sans.family, mono: palette.fonts.mono.family };
export const W = 13.333, H = 7.5, M = 0.72;

export function createDeck({ title, series = 'Fintech of Boston College', date = '', author = 'Fintech of Boston College' }) {
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = author;
  pptx.company = 'Fintech of Boston College';
  pptx.title = title;
  pptx.lang = 'en-US';
  pptx.theme = { headFontFace: F.serif, bodyFontFace: F.sans, lang: 'en-US' };
  const S = pptx.ShapeType;
  let page = 0;

  const box = (s, x, y, w, h, color, extra = {}) => s.addShape(S.rect, { x, y, w, h, line: { type: 'none' }, fill: { color, ...extra } });
  const rule = (s, x, y, w, color, pt = 0.75) => s.addShape(S.line, { x, y, w, h: 0, line: { color, width: pt } });
  const text = (s, value, x, y, w, h, o = {}) => s.addText(value, {
    x, y, w, h, margin: 0, valign: 'top', fontFace: F.sans, fontSize: 18, color: C.ink, fit: 'shrink', ...o,
  });
  const mono = (s, value, x, y, w, h, o = {}) => text(s, String(value).toUpperCase(), x, y, w, h, { fontFace: F.mono, fontSize: 10, charSpacing: 2, ...o });
  const serif = (s, value, x, y, w, h, o = {}) => text(s, value, x, y, w, h, { fontFace: F.serif, charSpacing: -0.5, ...o });
  const notes = (s, value) => value && s.addNotes(value);

  // The club's logo, `size` inches tall: with the name beside it, or the symbol alone on inner slides.
  function lockup(s, x, y, size, { dark = false, name = true } = {}) {
    const tone = dark ? 'dark' : 'light', { w, h, up } = LOGO.box, altText = 'Fintech of Boston College';
    if (name) s.addImage({ path: LOGO.full[tone], x, y: y - up * size, w: w * size, h: h * size, altText });
    else s.addImage({ path: LOGO.symbol[tone], x, y, w: size, h: size, altText });
  }

  // Paper chrome: lockup and running head, hairline; footer hairline, date, folio.
  function chrome(s) {
    page += 1;
    s.background = { color: C.paper };
    lockup(s, M, 0.34, 0.34, { name: false });
    mono(s, series, M + 0.52, 0.42, 6.2, 0.22, { fontSize: 8.5, color: C.inkMuted });
    mono(s, title, W - M - 5.6, 0.42, 5.6, 0.22, { fontSize: 8.5, color: C.inkMuted, align: 'right' });
    rule(s, M, 0.86, W - M * 2, C.line);
    rule(s, M, H - 0.62, W - M * 2, C.line);
    mono(s, date || 'Fintech of Boston College', M, H - 0.48, 6, 0.22, { fontSize: 8.5, color: C.inkMuted });
    mono(s, String(page).padStart(2, '0'), W - M - 1, H - 0.48, 1, 0.22, { fontSize: 8.5, color: C.maroon, align: 'right' });
  }

  // Masthead: maroon mono kicker, 2pt ink rule, serif title (as on every inner page of the site).
  function masthead(s, kicker, t, { w = W - M * 2, size = 32 } = {}) {
    if (kicker) mono(s, kicker, M, 1.12, w, 0.24, { fontSize: 10, color: C.maroon });
    rule(s, M, 1.45, w, C.ink, 2);
    serif(s, t, M, 1.62, w, 0.95, { fontSize: size, color: C.ink, valign: 'top' });
  }

  // Serif headline; the optional accent line takes the brand color (maroon, or gold on night).
  function headline(s, value, accent, x, y, w, size, dark = false) {
    const runs = [{ text: value, options: { color: dark ? C.nightText : C.ink, breakLine: !!accent } }];
    if (accent) runs.push({ text: accent, options: { color: dark ? C.nightGold : C.maroon } });
    serif(s, runs, x, y, w, size / 72 * 1.1 * (accent ? 2 : 1) + 0.25, { fontSize: size, charSpacing: -1, lineSpacingMultiple: 0.95 });
  }

  // The website's pixel Earth, turned toward Boston (gold). `d` is the diameter in inches.
  function earth(s, x, y, d, { cols = 34, lat, lon, dark = false } = {}) {
    const unit = d / cols;
    for (const c of globe(cols, { lat, lon })) {
      const cx = x + c.i * unit, cy = y + c.j * unit;
      if (c.boston) { box(s, cx - unit * 0.1, cy - unit * 0.1, unit * 1.06, unit * 1.06, dark ? C.nightGold : C.gold); continue; }
      if (c.land) box(s, cx, cy, unit * 0.86, unit * 0.86, C.maroon, { transparency: Math.round(c.rho ** 4 * 45) });
      else box(s, cx + unit * 0.32, cy + unit * 0.32, unit * 0.22, unit * 0.22, dark ? '3A2A2E' : C.lineStrong);
    }
  }

  // Bar glyphs, bottom-aligned in a w × h box: the Index (current bar risen) or rising steps.
  function bars(s, list, x, y, w, h, { gap = 0.12, dark = false } = {}) {
    const bw = (w - gap * (list.length - 1)) / list.length;
    list.forEach(b => box(s, x + b.k * (bw + gap), y + h * (1 - b.h), bw, h * b.h, b.on ? C.maroon : (dark ? C.nightSurface : C.raised)));
  }

  // Kept from v2 for older builders: a scatter of maroon squares with gold sparks.
  function field(s, x, y, cols, rows, unit, { seed = 1, density = 1 } = {}) {
    const hash = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); };
    const clusters = [{ x: .55, y: .32, r: .34 }, { x: .3, y: .7, r: .28 }, { x: .8, y: .78, r: .24 }];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const nx = (i + .5) / cols, ny = (j + .5) / rows;
      let d = 0;
      for (const c of clusters) d = Math.max(d, 1 - Math.hypot(nx - c.x, ny - c.y) / c.r);
      const r = hash(i + seed * 17, j + seed * 31);
      if (!(d > .4 ? r > .1 : d > 0 ? r < d * 1.3 * density : r < .015)) continue;
      const gold = r > .965;
      box(s, x + i * unit, y + j * unit, unit * .86, unit * .86, gold ? C.gold : C.maroon, { transparency: gold ? 0 : Math.round((1 - Math.min(1, .45 + d)) * 70) });
    }
  }

  const signed = v => /^[+−-]\s?\$?\d/.test(String(v).trim());
  const tone = v => (String(v).trim().startsWith('+') ? C.up : C.down);

  return {
    pptx, C, F, box, rule, text, mono, serif, earth, bars, field, lockup,

    // Paper cover, like the site's hero: headline left, the pixel Earth right.
    cover({ title: t = title, accent, kicker = series, meta = date, figure = 'Fig. 1 · Earth, facing Boston', note } = {}) {
      const s = pptx.addSlide(); page += 1;
      s.background = { color: C.paper };
      lockup(s, M, 0.5, 0.5);
      earth(s, 7.55, 1.0, 5.0, { cols: 42 });
      if (figure) mono(s, figure, 7.55, 6.18, 5, 0.22, { fontSize: 8.5, color: C.inkFaint });
      mono(s, kicker, M, 2.3, 6.3, 0.3, { fontSize: 10.5, color: C.maroon });
      rule(s, M, 2.68, 6.3, C.ink, 2);
      headline(s, t, accent, M, 2.9, 6.4, 48);
      rule(s, M, H - 1.05, 2.4, C.gold, 1.25);
      mono(s, meta, M, H - 0.85, 6.4, 0.3, { fontSize: 10, color: C.inkMuted });
      notes(s, note); return s;
    },

    // Section divider: a large Roman numeral and the Index glyph with its bar risen.
    section({ number = 1, title: t, accent, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      serif(s, roman(number), M, 1.35, 5, 2.2, { fontSize: 150, color: C.maroon, charSpacing: -4, fit: 'none' });
      mono(s, `Section ${roman(number)}`, M, 3.75, 5, 0.26, { fontSize: 10, color: C.maroon });
      rule(s, M, 4.1, 7.2, C.ink, 2);
      headline(s, t, accent, M, 4.3, 7.6, 40);
      bars(s, indexBars(((number - 1) % 4) + 1), 9.3, 1.6, 3.3, 4.6);
      notes(s, note); return s;
    },

    statement({ text: t, accent, attribution, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      box(s, M, 1.95, 0.06, 3.0, C.maroon);
      headline(s, t, accent, M + 0.45, 1.9, 11.2, 40);
      if (attribution) mono(s, attribution, M + 0.45, 5.4, 10, 0.3, { fontSize: 10, color: C.inkMuted });
      notes(s, note); return s;
    },

    // One claim and up to three points; `aside` is a gold-ruled margin note on the right.
    content({ title: t, kicker, body = [], aside, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      masthead(s, kicker, t);
      const items = (Array.isArray(body) ? body : [body]).map((b, i, a) => ({ text: b, options: { bullet: a.length > 1 ? { code: '25A0', indent: 20 } : false, breakLine: i < a.length - 1, paraSpaceAfter: 12 } }));
      text(s, items, M, 2.85, 7.6, 3.7, { fontSize: 19, lineSpacingMultiple: 1.18 });
      if (aside) {
        rule(s, 9.2, 2.92, W - M - 9.2, C.gold, 1.25);
        mono(s, 'Note', 9.2, 3.08, 3, 0.22, { fontSize: 8.5, color: C.goldInk });
        serif(s, aside, 9.2, 3.4, W - M - 9.2, 2.6, { fontSize: 17, color: C.inkMuted, charSpacing: 0, lineSpacingMultiple: 1.15 });
      }
      notes(s, note); return s;
    },

    twoColumn({ title: t, kicker, left, right, takeaway, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      masthead(s, kicker, t);
      const colW = (W - M * 2 - 0.6) / 2;
      [left, right].forEach((col, i) => {
        const x = M + i * (colW + 0.6);
        rule(s, x, 2.85, colW, i ? C.maroon : C.ink, 1.5);
        mono(s, col.label, x, 3.02, colW, 0.24, { fontSize: 9.5, color: i ? C.maroon : C.inkMuted });
        text(s, col.body, x, 3.42, colW, 2.2, { fontSize: 17, lineSpacingMultiple: 1.18 });
      });
      if (takeaway) {
        box(s, M, 5.85, W - M * 2, 0.66, C.raised);
        text(s, [{ text: 'TAKEAWAY   ', options: { fontFace: F.mono, fontSize: 9.5, color: C.maroon, charSpacing: 2 } }, { text: takeaway, options: { fontFace: F.serif, fontSize: 19 } }],
          M + 0.25, 5.97, W - M * 2 - 0.5, 0.42, { valign: 'middle' });
      }
      notes(s, note); return s;
    },

    // Large serif figures; the first in maroon. Every number cites a source.
    stats({ title: t, kicker, items = [], source, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      masthead(s, kicker, t);
      const colW = (W - M * 2) / items.length;
      items.forEach((it, i) => {
        const x = M + i * colW, ix = x + (i ? 0.35 : 0);
        if (i) s.addShape(S.line, { x, y: 3.0, w: 0, h: 2.6, line: { color: C.gold, width: 0.75 } });
        serif(s, it.value, ix, 2.95, colW - 0.5, 1.35, { fontSize: 68, charSpacing: -2, color: i === 0 ? C.maroon : C.ink });
        text(s, it.label, ix, 4.45, colW - 0.6, 1.0, { fontSize: 15, color: C.inkMuted });
      });
      if (source) mono(s, `Source: ${source}`, M, 6.4, 11, 0.24, { fontSize: 8.5, color: C.inkMuted, charSpacing: 1 });
      notes(s, note); return s;
    },

    // Mono figures, an ink header rule, hairline rows; signed values (+/−) take the up/down colors.
    // Text tables pass `align` (per column) and `colW` (inches); `footnote` prints under it without a "Source:" label.
    table({ title: t, kicker, head = [], rows = [], note, source, footnote, align, colW } = {}) {
      const s = pptx.addSlide(); chrome(s);
      masthead(s, kicker, t);
      const textual = Array.isArray(align);
      const cell = (v, i, header) => ({ text: String(v), options: {
        fontFace: header ? F.mono : (i === 0 || textual) ? F.sans : F.mono, fontSize: header ? 9 : 13,
        color: header ? C.inkMuted : (i && signed(v) ? tone(v) : C.ink), bold: !header && i === 0,
        align: textual ? align[i] ?? 'left' : i === 0 ? 'left' : 'right', charSpacing: header ? 1.5 : 0,
        border: [{ type: 'none' }, { type: 'none' }, { pt: header ? 1.5 : 0.75, color: header ? C.ink : C.line }, { type: 'none' }],
        margin: [6, 4, 6, 4], valign: 'middle',
      } });
      s.addTable([head.map((h, i) => cell(String(h).toUpperCase(), i, true)), ...rows.map(r => r.map((v, i) => cell(v, i, false)))],
        { x: M, y: 2.8, w: W - M * 2, rowH: 0.46, ...(colW ? { colW } : {}) });
      if (source) mono(s, `Source: ${source}`, M, 6.4, 11, 0.24, { fontSize: 8.5, color: C.inkMuted, charSpacing: 1 });
      if (footnote) mono(s, footnote, M, 6.4, 11, 0.24, { fontSize: 8.5, color: C.inkMuted, charSpacing: 1 });
      notes(s, note); return s;
    },

    // The portfolio as the website draws it: one row per position, a bar of blocks sized by weight.
    allocation({ title: t = 'The portfolio', kicker = 'II · Invest', rows = [], total, source, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      masthead(s, kicker, t);
      const sorted = [...rows].sort((a, b) => b.weight - a.weight);
      const max = Math.max(...sorted.map(r => r.weight), 1), unit = 0.13, barX = 3.4, barW = 5.6;
      const rowH = Math.min(0.5, 3.2 / Math.max(sorted.length, 1)), y0 = 3.05;
      ['Position', 'Value', 'Weight', 'ROI (ETH)'].forEach((h, i) => mono(s, h, i ? [9.3, 10.5, 11.61][i - 1] : M, 2.68, i ? 1.0 : 2, 0.22, { fontSize: 8.5, color: C.inkMuted, align: i ? 'right' : 'left' }));
      rule(s, M, 2.95, W - M * 2, C.ink, 1.5);
      sorted.forEach((r, k) => {
        const y = y0 + k * rowH, mid = y + rowH / 2;
        mono(s, r.ticker, M, mid - 0.12, 0.9, 0.24, { fontSize: 11, color: C.ink, charSpacing: 1, bold: true });
        text(s, r.name ?? '', M + 0.95, mid - 0.13, 1.7, 0.26, { fontSize: 12, color: C.inkMuted });
        const n = Math.max(1, Math.round(r.weight / max * (barW / unit)));
        const color = /^[−-]/.test(String(r.roi ?? '').trim()) ? 'C98E97' : C.maroon;
        for (let b = 0; b < n; b++) box(s, barX + b * unit, mid - unit * 0.43, unit * 0.86, unit * 0.86, color);
        [r.value, `${r.weight}%`, r.roi].forEach((v, i) => mono(s, v ?? '', [9.3, 10.5, 11.61][i], mid - 0.12, 1.0, 0.24,
          { fontSize: 11, charSpacing: 0, align: 'right', color: i === 2 && signed(v) ? tone(v) : C.ink }));
        rule(s, M, y + rowH, W - M * 2, C.line);
      });
      if (total) {
        const y = y0 + sorted.length * rowH + 0.1;
        mono(s, 'Net asset value', M, y, 3, 0.24, { fontSize: 9.5, color: C.maroon });
        mono(s, total, 9.3, y, 1.0, 0.24, { fontSize: 11, charSpacing: 0, align: 'right', bold: true });
      }
      if (source) mono(s, `Source: ${source}`, M, 6.4, 11, 0.24, { fontSize: 8.5, color: C.inkMuted, charSpacing: 1 });
      notes(s, note); return s;
    },

    // Numbered I–IV like the site's Index, beside Join's rising steps.
    agenda({ title: t = 'Agenda', items = [], note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      serif(s, t, M, 1.4, 3.6, 0.9, { fontSize: 36 });
      bars(s, steps(Math.min(Math.max(items.length, 2), 6)), M, 3.6, 2.6, 2.4, { gap: 0.14 });
      items.forEach((it, i) => {
        const y = 1.55 + i * 0.86;
        rule(s, 4.6, y - 0.1, W - M - 4.6, i ? C.line : C.ink, i ? 0.75 : 2);
        mono(s, roman(i + 1), 4.6, y + 0.16, 0.7, 0.3, { fontSize: 11, color: C.maroon });
        serif(s, it, 5.35, y + 0.06, W - M - 5.4, 0.5, { fontSize: 22, charSpacing: -0.3 });
      });
      notes(s, note); return s;
    },

    speaker({ name, role, org, bio, topic, image, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      if (image) s.addImage({ path: image, x: M, y: 1.25, w: 4.0, h: 5.0, sizing: { type: 'cover', w: 4.0, h: 5.0 } });
      else { box(s, M, 1.25, 4.0, 5.0, C.raised); mono(s, '[Approved portrait 4:5]', M, 3.6, 4.0, 0.3, { fontSize: 9, color: C.inkMuted, align: 'center' }); }
      mono(s, 'Speaker', 5.4, 1.3, 6, 0.24, { fontSize: 10, color: C.maroon });
      rule(s, 5.4, 1.62, 7.2, C.ink, 2);
      serif(s, name, 5.4, 1.78, 7.2, 0.9, { fontSize: 40, charSpacing: -1 });
      text(s, `${role}, ${org}`, 5.4, 2.72, 7.2, 0.45, { fontSize: 17, color: C.inkMuted });
      if (topic) {
        rule(s, 5.4, 3.35, 7.2, C.gold, 1.25);
        serif(s, topic, 5.4, 3.55, 7.2, 0.9, { fontSize: 24, color: C.maroon });
      }
      text(s, bio, 5.4, 4.6, 7.2, 1.7, { fontSize: 15, lineSpacingMultiple: 1.18 });
      notes(s, note); return s;
    },

    quote({ quote: q, name, role, note } = {}) {
      const s = pptx.addSlide(); chrome(s);
      serif(s, '“', M - 0.05, 1.0, 1.5, 1.6, { fontSize: 150, color: C.gold, fit: 'none' });
      serif(s, q, M + 1.0, 2.05, 10.4, 2.9, { fontSize: 34, color: C.ink, lineSpacingMultiple: 1.05 });
      rule(s, M + 1.0, 5.2, 1.6, C.maroon, 1.5);
      mono(s, `${name}${role ? ' · ' + role : ''}`, M + 1.0, 5.38, 10, 0.3, { fontSize: 10, color: C.maroon });
      notes(s, note); return s;
    },

    // Night closing, like the site's Index: four columns as bars, Join filled maroon.
    closing({ title: t = 'Start with a meeting.', accent = 'Bring your questions.', cta = 'bcfintech.org/events', secondary = 'contact@bcfintech.org', qr,
      columns = [['Learn', 'Workshops and speakers'], ['Invest', 'The DormDAO portfolio'], ['People', 'Officers and alumni'], ['Join', 'bcfintech.org/join']], note } = {}) {
      const s = pptx.addSlide(); page += 1;
      s.background = { color: C.night };
      lockup(s, M, 0.5, 0.42, { dark: true });
      headline(s, t, accent, M, 1.5, 8.6, 46, true);
      mono(s, cta, M, 3.42, 8, 0.3, { fontSize: 13, color: C.nightText, charSpacing: 1 });
      mono(s, secondary, M, 3.8, 8, 0.26, { fontSize: 9.5, color: C.nightMuted });
      if (qr) { box(s, W - M - 2.0, 1.5, 2.0, 2.0, C.paper); s.addImage({ path: qr, x: W - M - 1.9, y: 1.6, w: 1.8, h: 1.8, altText: `QR code for ${cta}` }); }
      const colW = (W - M * 2 - 0.36) / 4, top = 4.55, h = 2.25;
      columns.forEach(([name, detail], k) => {
        const x = M + k * (colW + 0.12), fill = (k + 1) / 4;
        box(s, x, top, colW, h, C.nightSurface);
        box(s, x, top + h * (1 - fill), colW, h * fill, C.maroon, { transparency: k === 3 ? 0 : 82 - k * 14 });
        mono(s, roman(k + 1), x + 0.2, top + 0.18, 1, 0.22, { fontSize: 9, color: C.nightGold });
        serif(s, name, x + 0.2, top + h - 0.95, colW - 0.4, 0.45, { fontSize: 24, color: C.nightText });
        mono(s, detail, x + 0.2, top + h - 0.42, colW - 0.4, 0.22, { fontSize: 8, color: k === 3 ? C.nightText : C.nightMuted, charSpacing: 1 });
      });
      notes(s, note); return s;
    },

    async save(file) { await pptx.writeFile({ fileName: file }); return file; },
  };
}
