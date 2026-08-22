# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

static HTML/CSS. Shared `styles.css`; `join.js` posts the Join form to a Google Apps Script web app that appends rows to a Google Sheet. No React/Astro. Host on GitHub Pages, Netlify, or Cloudflare Pages.

## Users

Primary: full-time Boston College undergraduates considering the club, often during recruitment, scanning on a phone or laptop. Job: decide whether to join (general membership) and optionally apply to the Investment Committee.

Secondary: alumni, industry guests, and OSI/advisors checking that the public site matches the recognized organization. They are not the conversion audience.

## Product Purpose

Public recruitment and orientation site for Fintech of Boston College (also Fintech or FOBC). Success: a visitor knows who the organization is, believes the educational investment program is real, understands General vs Investment Committee membership, and submits the join form.

## Positioning

BC’s student fintech organization that combines education (workshops, speakers, research) with an experiential portfolio (DormDAO and similar programs, a $100,000 educational portfolio) and an Investment Committee whose leadership includes work on Avant’s $1 billion notional portfolio. General members may pitch; only IC and Executive Board vote. Neighboring finance clubs cannot truthfully copy this combination of fintech curriculum, DormDAO, and those figures.

## Operating Context

Recognized Boston College student organization. General members must appear on the MyBC roster. General meetings at least every two weeks during the academic year (not University holidays), with 48-hour notice when practicable. Executive Board meets weekly. IC applications reviewed at least once per semester by majority vote of the Executive Board. Educational investments are not investment advice or fiduciary services.

## Capabilities and Constraints

- Pages: Home, About, Team, Chat, Join. Chat explains the open Telegram (day-to-day talk, meeting updates, event planning, general fintech) and links out. Events is unpublished for now.
- Join form collects name, BC email, class year, optional major, how they heard, full-time undergrad confirmation, optional Investment Committee interest (no extra questions; a later questionnaire), and optional mailing list. Submissions append to a Google Sheet via Apps Script (`sheet/Code.gs`). The web app URL in `join.js` is empty until deployed; do not silently drop submissions.
- Team names and photos, event dates, and social URLs are placeholders.
- Do not publish the full constitution, impeachment, elections, hazing policy, GPA rules, or advisor text.
- Do not invent partnerships, placement rates, or extra dollar figures.
- Do not claim employer logos as official sponsors; heading is alumni network and career opportunities.
- Terminology: Fintech of Boston College, Fintech, FOBC; General Membership; Investment Committee (IC); Executive Board; President and Co-President (not two Co-Presidents).

## Brand Commitments

- Name lockup: maroon BC with stylized golden eagle and FINTECH, as on the recruitment flyer.
- Visual scene pinned by the flyer and site brief: Chestnut Hill daylight, Gasson Hall, lawn, autumn light. Light paper surface, BC maroon as a committed field, academic-finance serif tone. Not a dark crypto dashboard.
- Voice: professional, precise, constitutional where it describes membership and offices; flyer language for recruitment proof.

## Evidence on Hand

- Recruitment one-pager (hero photo of Gasson Hall, two body paragraphs, alumni logo grid, Interest Form placeholder).
- Constitution of Fintech of Boston College (mission, membership, offices, DormDAO, meeting cadence).
- Partner/alumni SVGs in the repository (Goldman Sachs, Circle, Coinbase, Kraken, Aave, Wellington, plus unidentified `Logo.svg`).
- Club lockup is not present as a clean named SVG; must be authored from the flyer mark.
- Officer names, photos, event calendar, form inbox, and social links are absent — use labeled placeholders, do not fabricate people.

## Product Principles

- Constitutional facts beat flyer org-chart shorthand (President and Co-President; Director of Research coordinates IC meetings).
- Recruitment proof stays specific: $100,000 portfolio, DormDAO, Avant $1 billion notional — labeled as educational, not advice.
- Membership is two tracks; pitching is open, voting is not.
- Keep the site small: static files, compressed hero, SVG logos, almost no JavaScript.
- Placeholders must be obviously replaceable; never look like invented officers or events.

## Accessibility & Inclusion

Public marketing site: semantic HTML, keyboard-reachable Join form and nav, `prefers-reduced-motion` pauses the alumni rail. Constitution non-discrimination clause is organizational policy, not a page of legal text on this site.
