# October 12, 2026 release audit

Implementation integrity: **Pass.** The static site consistently uses the approved FOBC paper, maroon, gold, serif, and Index system. Home's geographic story, DormDAO portfolio, officer board, materials, and membership paths are product-specific. Only `public/` is deployed; the Apps Script backend is unchanged.

## Health score

| Dimension | Score | Evidence and limits |
| --- | --- | --- |
| Accessibility | 3/4 | Labels, alt attributes, landmarks, keyboard tabs, focus return, isolated modal background, and static alternatives verified. Not a full WCAG certification. |
| Performance | 3/4 | Self-hosted compressed assets, lazy slide previews, paused offscreen/background rendering. Physical-device frame rate and throttled Core Web Vitals remain unmeasured. |
| Responsive design | 3/4 | Eight page templates at 1440×900 and 375×812 without page overflow. Some header controls are 40px tall; physical iOS testing remains outstanding. |
| Theming | 3/4 | Consistent shared tokens and intentional dark Index. A few illustration/surface colors remain literal values. |
| Implementation integrity | 4/4 | Coherent implementation, correct deployment boundary, unchanged form/backend schema, working internal resources. |
| **Total** | **16/20 — Good** | No known task-blocking issue after fixes. |

## Issues corrected before publication

- **P1 — Secondary text contrast.** `public/styles.css`, `--fg-faint`: the former light value was 3.46:1 on paper, below WCAG 1.4.3 for small text. Darkened to `#706568`; the dark-scope value is now `#9b8d8f`. Design documentation updated.
- **P1 — Mobile navigation without JavaScript.** The mobile stylesheet hid the plain header navigation unconditionally. It now hides only after Index enhancement, with wrapped links and 44px fallback targets. Six primary destinations remain available when scripts are absent.
- **P1 — Modal background access.** `public/site.js`: Index trapped Tab but left background content exposed to assistive navigation. It now saves and restores background inert state, exposes `aria-controls`, and resets on back/forward cache restoration. Native accessibility inspection confirmed only the dialog is exposed while open; Escape returns focus to Index.
- **P2 — Native Materials anchors.** `public/events.html`: `#materials` and `#upcoming` were interpreted by JavaScript without matching HTML targets. Headings now own those IDs; hash links also work without JavaScript.

## Remaining findings

- **P2 — Mobile target comfort.** `public/mobile.css`, `.index-toggle, .header-join`: header buttons are 40px high. They meet the WCAG 2.5.8 24px minimum, but fall short of the 44px enhanced target. Consider increasing them during a mobile comfort pass (`$impeccable adapt`).
- **P2 — Graphics performance needs device measurement.** `public/story.js`, `frame`: Home redraws continuously while visible, including settled scenes. This supports the globe's ambient motion but carries a battery/frame-time cost. Test a representative lower-end phone before tuning idle rendering (`$impeccable optimize`).
- **P3 — Layout animation.** `public/styles.css`, `.weight-bar i`: width transitions can trigger layout on portfolio updates. These are bounded and occur on data changes, not every frame; a transform would be cheaper (`$impeccable optimize`).

The detector returned seven warnings: two font-family warnings and three accent-rule warnings are consistent with the explicitly approved brand system and are not release defects. The padding warning concerns the 38px logo tile; the width warning is described above. No generic visual redesign was performed.

## Verification

- All eight templates: one h1, no missing image alt attributes, no unlabeled form inputs, no broken loaded images, no horizontal page overflow at desktop and phone widths.
- JavaScript syntax and diff whitespace checks pass.
- Local HTML/CSS references checked across 199 links/assets. The only initial findings were Materials anchors, corrected above.
- Home: WebGL story renders; reduced-motion mode generates four stills and stacked readable chapters; disabled WebGL retains readable static content; no-script mobile navigation wraps without overflow.
- Index: open/close, modal accessibility isolation, Escape, and focus restoration verified.
- Events: direct Materials hash, arrow-key tab switching, history restoration, and mobile slide lazy loading verified. Only the opened preview acquired a source URL.
- Join: required-field rejection, mocked server failure, retry, and thank-you navigation pass. No live form submissions. `public/join.js` and `sheet/Code.gs` are unchanged.
- Home and Portfolio loaded live data successfully during the audit, with snapshot content present first.
- Main scripts/styles/HTML and Three.js total roughly 206KB gzip, excluding fonts, maps, images, and remote data. This is an asset estimate, not a measured initial transfer or Core Web Vitals result.

## Release validation

Preview and production URLs, commit, HTTP routes, cache/security headers, and private-source exclusion are recorded in `VERCEL_DEPLOYMENT.md` after deployment verification.

Real-phone/iOS checks, throttled performance measurement, and a full assistive-technology audit remain follow-up work. For the optional improvements above, run `$impeccable adapt`, `$impeccable optimize`, then `$impeccable polish`.
