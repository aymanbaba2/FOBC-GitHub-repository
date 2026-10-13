# Partners page (held until Student Involvement confirms)

Not deployed: Vercel serves only `public/`. Publish only after the Office of Student
Involvement confirms the rules for co-hosting employer recruiting events
(Gate 0 in the Growth & Recognition Playbook).

To publish:
1. Move `partners.html` and `partners.js` into `public/`.
2. Add `["Partner with us", "partners.html"]` to the Join column in `public/site.js` (INDEX),
   the same link in Home's Join column, and a "Partner with us" text link in the footer CTA.
3. Add `/partners` to `public/sitemap.xml` and a `/partners → /partners.html` rewrite in `vercel.json`.
4. Bump the `?v=` asset date. The page offers recruiting partnerships only: FOBC raises no money outside BC.

Its styles (`.steps-5`) are already in `public/styles.css` and `mobile.css`, and the
Apps Script routes `kind: "partner"` submissions to the Partners sheet.
