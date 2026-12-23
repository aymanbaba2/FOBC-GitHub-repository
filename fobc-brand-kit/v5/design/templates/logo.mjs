// The club's logo. Posts, flyers, slides, covers and every file in logo/ take it from here.
//
// To put the old full-color BC artwork back in the whole kit, change 'fobc' to 'bc' on the next
// line and draw everything again. The morning program has a setting for it, and calls useLogo.
export let LOGO = 'fobc';
export const useLogo = which => { LOGO = which; };

// The logo, adopted December 23, 2026: four letters sharing one square, on squared paper, 16 by 16.
// One square is 4 units. The outline fills its 64 by 64 exactly, with no margin.
export const MARK = { side: 64, d: 'M0 0h24v12h-12v12h8v12h-8v28h-12zM32 0h28v2h2v2h2v8h-2v2h-2v2h-28v-2h-2v-2h-2v-8h2v-2h2zM40 4v8h12v-8zM28 20h34v2h2v6h-2v4h2v6h-2v2h-34zM40 24v4h12v-4zM40 32v4h12v-4zM32 44h32v4h-24v12h24v4h-32v-2h-2v-2h-2v-12h2v-2h2z' };

// The same letters for a 16 px browser tab, redrawn on 14 squares so every edge lands on a pixel.
export const TINY = { side: 14, d: 'M0 0h5v3h-2v2h1v3h-1v6h-3zM7 0h6v1h1v1h-1v1h-6v-1h-1v-1h1zM8 1v1h4v-1zM6 4h7v1h1v1h-1v1h1v1h-1v1h-7zM8 5v1h4v-1zM8 7v1h4v-1zM7 10h7v1h-6v2h6v1h-7v-1h-1v-2h1z' };

// The old artwork. Its file has empty space around the drawing: x, y, w and h are where the
// drawing itself sits, as parts of the file's width.
export const OLD = { src: 'assets/fobc-original.svg', x: .191, y: .113, w: .642, h: .732 };
