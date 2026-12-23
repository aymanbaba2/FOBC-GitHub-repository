// Winter break, and next semester:  node v5/posts/2026-12-28-winter-break/draw.mjs
// What is coming stands tall, on top of what is over, pressed flat. To use it again in May, change
// the words below. Instagram's feed and LinkedIn take the same upright picture.
import path from 'node:path';
import { launch, BASE } from '../../design/lib/browser.mjs';
import { check, LIMITS } from '../../design/lib/check.mjs';
import { C, rect, text, lines, blk, lying, page } from '../../design/templates/page.mjs';
import { fit, wrap, cap, under } from '../../design/templates/text.mjs';
import { frame, head, strip } from '../../design/templates/frame.mjs';

const LEFT = 'From the club', RIGHT = 'Winter break', TITLE = 'Enjoy the break. Spring is next.', LINE = 'Speakers, workshops, and pitch sessions return next semester.';
const NEXT = 'SPRING', OVER = 'FALL', FACT = 'New meeting times are coming soon', URL_ = 'bcfintech.org/chat', NOTE = 'Join the chat to hear first';
const SERIF = { cut: 'serif400', lead: .95, track: -.022 };

// The coming word fills the room; the finished one lies under it, and the fact closes the band.
function floors(x, y, w, bottom, { size, flat }) {
  const f = wrap(FACT, { cut: 'sans600', size, w, lead: 1.16 }), fy = bottom - f.height, base = fy - size * .95 - flat;
  return blk(NEXT, x, y, w, base - 14 - y, C.deep) + blk(OVER, x, base, w, flat, C.deep, lying(OVER, w, flat / 5)) + lines(f, x, fy, { fill: C.ink });
}
function tall(F, base) {
  const { M, IN, end, pad, story } = F, h = head(F, LEFT, RIGHT, C.lit), f = fit(TITLE, { ...SERIF, w: IN, max: 150, lines: 2 });
  let y = h.y + 50, b = h.svg + lines(f, M, y, { fill: C.paper }); y += f.height;
  if (story) { const p = wrap(LINE, { cut: 'sans400', size: 44, w: IN, lead: 1.32 }); y += under(f, 44); b += lines(p, M, y, { fill: C.paper }); y += p.height + pad + 6; } else y += under(f, pad + 6);
  y = Math.round(y);
  return rect(0, 0, F.w, y, C.maroon) + rect(0, y, F.w, end - y, C.lit) + b + floors(M, y + pad, IN, end - pad, { size: 54, flat: story ? 64 : 56 }) + strip(F, base, URL_, { note: NOTE });
}
function wide(F, base) {
  const { M, top, end, pad } = F, cut = 740, tw = cut - M - 52, dx = cut + 52, dw = F.w - M - dx, h = head(F, LEFT, RIGHT, C.lit, { w: tw });
  const p = wrap(LINE, { cut: 'sans400', size: F.body, w: tw, lead: 1.32 }), f = fit(TITLE, { ...SERIF, w: tw, h: end - pad - p.height - 60 - h.y - 52, max: 160 });
  return rect(0, 0, cut, end, C.maroon) + rect(cut, 0, F.w - cut, end, C.lit) + h.svg + lines(f, M, h.y + 52, { fill: C.paper }) + lines(p, M, end - pad - p.height, { fill: C.paper })
    + floors(dx, top, dw, end - pad, { size: 46, flat: 52 }) + strip(F, base, URL_, { note: NOTE });
}

const out = path.dirname(new URL(import.meta.url).pathname), chrome = await launch(); let bad = 0;
for (const [format, draw, file] of [['feed', tall, 'instagram-linkedin.png'], ['story', tall, 'story.png'], ['x', wide, 'x.png']]) {
  const F = frame(format), { problems } = await chrome.shoot(page({ w: F.w, h: F.h, base: BASE, title: TITLE, body: draw(F, BASE) }), { w: F.w, h: F.h, out: path.join(out, file), also: p => check(p, LIMITS[format]) });
  console.log(file, problems.length ? '\n  ' + problems.join('\n  ') : 'no problems found'); bad += problems.length;
}
await chrome.close(); process.exitCode = bad ? 1 : 0;
