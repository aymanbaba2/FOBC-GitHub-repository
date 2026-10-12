# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS, and JavaScript; self-hosted GSAP/ScrollTrigger on Home.
Cloudflare Pages hosts `public/` directly. That folder is both the editable
website and the upload directory. No build, frontend framework, or application server.
Join and club-owned RSVP submissions use a separately deployed Google Apps
Script backend; `sheet/Code.gs` is its maintained source.

## Users and purpose

Boston College students discovering FOBC, finding the next event, accessing
meeting materials, and joining the organization. Secondary readers include
alumni, industry guests, and university advisors.

The primary path is Home → Events/RSVP or Join. Events contains Upcoming and
Materials views. Navigation is the Index (Learn, Invest, People, Join) on every
screen size; there is no separate phone bar.

Home features the earliest confirmed upcoming event; publishers update the two
pages and Home's Learn column together using EVENT_GUIDE.md. There is no
automatic rollover. The mobile event badge derives its month and day from the
existing event date's time element; it is not a second editorial date source.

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

Brand system v4: Boston College maroon and gold on ivory paper, set like a fund letter;
Source Serif 4, Geist, and Geist Mono. The logo is always the full-color artwork.
Home opens with a scroll story (pixel Earth → Boston → Chestnut Hill campus →
the live book as bars), followed by a four-column index (Learn, Invest, People, Join) that doubles as the
site navigation. The live book (DormDAO sheet composition, CoinGecko prices) is
on `portfolio.html`. Mobile keeps the same
order with compact type and the pocket-guide navigation.
See DESIGN.md for layout details.

Destinations: Home, Events, Portfolio, Team, Chat, Join (About was folded into
Events and Join). Keep keyboard access, visible focus, reduced motion, and useful
no-script fallbacks (the header's plain link list). Biography, Holdings, and slide-preview disclosures progressively
enhance mobile content; without JavaScript, their content remains expanded and
direct resource links stay usable.

Load portfolio prices near view on desktop and when Holdings opens on mobile.
The seven semantic holdings rows in Home are the shared source for desktop and
mobile rendering; preserve quantities, totals, and unavailable-price feedback.
Load Slides when Materials opens on desktop, and only when the individual
preview opens in the active Materials view on mobile. Private club materials
must not enter the public bundle.

The mobile implementation is scoped below 768px. Desktop geometry was unchanged
in 16 comparison cases during verification. Real-phone testing remains outstanding;
browser checks do not establish physical-device keyboard or safe-area behavior.
