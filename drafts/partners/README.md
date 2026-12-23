# Partners page (held until Student Involvement confirms)

Not deployed: Vercel serves only `public/`. Publish only after the Office of Student
Involvement confirms the rules for co-hosting employer recruiting events
(Gate 0 in the Growth & Recognition Playbook).

To publish:
1. Move `partners.html` and `partners.js` into `public/`. The page already carries the markers the
   others have, so step 3 gives it the current header, footer, logo, and link preview. Until then it
   opens without them.
2. Add `["Partner with us", "/partners"]` to the Join column's `links` in `site/site.json`, and a
   "Partner with us" text link in the footer (`site/shell/footer.html`).
3. Run `node scripts/build-site.mjs && node scripts/check-site.mjs`. It adds the page to the sitemap
   and the content hashes; `/partners` needs no rewrite.
4. The page offers recruiting partnerships only: FOBC raises no money outside BC.

Its styles (`.steps-5`) are already in `public/styles.css` and `mobile.css`, and the
Apps Script routes `kind: "partner"` submissions to the Partners sheet.
