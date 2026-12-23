# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS, and JavaScript with no framework or library. Home's scroll story is
plain WebGL2. Vercel serves `public/` as it stands; one script stamps the shared header,
footer, and events into the pages before a commit. One serverless function, `/api/book`,
feeds the portfolio. Join and club-owned RSVP submissions use a separately deployed
Google Apps Script backend; `sheet/Code.gs` is its maintained source.

## Users and purpose

Boston College students discovering FOBC, finding the next event, accessing
meeting materials, and joining the organization. Secondary readers include
alumni, industry guests, and university advisors.

The primary path is Home → Events/RSVP or Join. Events contains Upcoming and
Materials views. Navigation is the Index (Learn, Invest, People, Join) on every
screen size; there is no separate phone bar.

Home and the Index feature the earliest confirmed upcoming event. An event is one entry
in `site/site.json`; its card, RSVP form, and every mention leave the site by themselves
when it ends (EVENT_GUIDE.md).

## Product truth

Fintech of Boston College is a recognized undergraduate organization exploring
finance, technology, and digital assets through education, conversations, and
an experiential portfolio. Anyone may pitch; the Investment Committee and
Executive Board vote on the book. Portfolio values are educational, not advice.

Preserve actual officer names, event details, registration destinations, and
form payloads. Do not invent partnerships, compensation, employment outcomes,
or investment claims. Employer marks indicate alumni connections and career
interests, not sponsorship. Club-owned event forms require explicit Sheet routing.

## Brand and interaction commitments

Boston College maroon and gold on ivory paper, set like a fund letter; Source Serif 4,
Geist, and Geist Mono. The club adopted brand v5 and its block-letter logo on December 23,
2026; the logo is never redrawn, recolored, or joined to Boston College's own marks.
Home opens with a scroll story (pixel Earth → Boston → Chestnut Hill campus →
the live book as bars), followed by a four-column index (Learn, Invest, People, Join) that doubles as the
site navigation. The live book (DormDAO sheet composition, CoinGecko prices) is
on `portfolio.html`. Mobile keeps the same order with compact type.
See DESIGN.md for layout details.

Destinations: Home, Events, Portfolio, Team, Chat, Join (About was folded into
Events and Join). Keep keyboard access, visible focus, reduced motion, and useful
no-script fallbacks (the header's plain link list). Biography and slide-preview disclosures
progressively enhance mobile content; without JavaScript, their content remains expanded and
direct resource links stay usable.

Portfolio figures always say how old they are. The page paints the last saved figures with
their date and replaces them when live ones arrive; a slow source never leaves a blank or an
undated number. Slides load only when someone opens them. Private club materials must not
enter the public bundle.

The mobile implementation is scoped below 768px. Real-phone testing remains outstanding;
browser checks do not establish physical-device keyboard or safe-area behavior.
