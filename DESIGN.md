---
name: Fintech of Boston College
description: Chestnut Hill viewbook — maroon field over Gasson stone, paper and ink.
colors:
  maroon: "#8c1515"
  maroon-deep: "#5c0e0e"
  gold: "#c5a572"
  paper-bright: "#fffcf8"
  paper: "#f4f1ed"
  ink: "#1a1210"
  ink-soft: "#4a3a36"
typography:
  display:
    fontFamily: "Bodoni Moda, Iowan Old Style, Palatino, serif"
    fontSize: "clamp(2.4rem, 6vw, 4rem)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Bodoni Moda, Iowan Old Style, Palatino, serif"
    fontSize: "clamp(1.8rem, 3.5vw, 2.5rem)"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Bodoni Moda, Iowan Old Style, Palatino, serif"
    fontSize: "1.45rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Source Serif 4, Iowan Old Style, Georgia, serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Karla, Gill Sans, Calibri, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.08em"
rounded:
  none: "0"
spacing:
  sm: "0.7rem"
  md: "1.05rem"
  lg: "2.4rem"
  xl: "4.5rem"
  gutter: "clamp(1.25rem, 4vw, 3.5rem)"
components:
  button-primary:
    backgroundColor: "{colors.maroon}"
    textColor: "{colors.paper-bright}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.95rem 1.6rem"
  button-primary-hover:
    backgroundColor: "{colors.maroon-deep}"
    textColor: "{colors.paper-bright}"
  button-on-maroon:
    backgroundColor: "{colors.paper-bright}"
    textColor: "{colors.maroon}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.95rem 1.6rem"
  button-on-maroon-hover:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
  chip-topic:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.4rem 0.7rem"
  input:
    backgroundColor: "{colors.paper-bright}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.7rem 0.75rem"
  cta-band:
    backgroundColor: "{colors.maroon}"
    textColor: "{colors.paper-bright}"
    rounded: "{rounded.none}"
    padding: "2.4rem 2rem"
  nav-link:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
  nav-link-current:
    textColor: "{colors.maroon}"
---

# Design System: Fintech of Boston College

## Overview

**Creative North Star: "Maroon Field over Gasson Stone"**

This is a Chestnut Hill viewbook, not a product landing. The first surface is a photograph of Gasson Hall, full-bleed, with the club lockup sitting in the sky and a single maroon Join control. Interior pages are laid paper and iron ink: Bodoni Moda for the voice of the hall, Source Serif 4 for the charter, Karla for the chrome that must be scanned. Maroon arrives as a field — bands, buttons, the thin mobile home bar — not as a SaaS accent chip.

Density is editorial. Long measures, hairline rules, and generous gutters. Motion is one slow alumni rail under the hero; everything else is still. Gold is metal from the eagle, used on photography and as the invert-button hover, never as a second page color.

Confirmed rejections: dark crypto dashboards, rounded card grids, offset drop shadows on paper, extra marquees, and system sans as display.

**Key Characteristics:**
- Full-bleed Gasson photography with a maroon-to-ink scrim; lockup in the sky
- Bright laid paper interiors ruled in warm iron ink
- Bodoni Moda display, Source Serif 4 reading, Karla uppercase chrome
- Maroon as a field; gold as lockup metal
- One 42-second alumni rail, paused on hover and for reduced motion
- Square stock: no corner radius on buttons, fields, chips, or bands

## Colors

A warm academic palette: BC maroon as the committed field, eagle gold as metal, laid paper and iron ink as the page.

### Primary
- **Chestnut Maroon** (`maroon`): The field. Primary buttons on paper, prose links, agenda dates, successful form status, and the current-page underline on interior nav. Its job is to feel like the school color laid down as cloth, not a UI tint.
- **Chapel Maroon** (`maroon-deep`): Hover on primary buttons and links, error form status, and the solid home header bar below 720px. Darker cloth, same cloth.

### Secondary
- **Eagle Gold** (`gold`): The stylized eagle in the lockup, current/hover nav on the hero photograph, and the invert-button hover on maroon bands. Metal on stone or metal on cloth — never a page fill.

### Neutral
- **Bright Laid Paper** (`paper-bright`): The site ground, alumni rail, form fields, skip link, and the invert button sitting on maroon. Interior pages live here.
- **Warm Paper** (`paper`): The light lockup drawn over Gasson (`BC` and `FINTECH` in the light mark). Slightly duskier than the page so the lockup reads as printed paper in the sky, not as UI white.
- **Iron Ink** (`ink`): Body text, solid footer and figure rules, and the mixing base for hairlines (12–28% ink over paper).
- **Umber Ink** (`ink-soft`): Credits, roster offices, agenda blurbs, form notes. Secondary reading, still warm.

### Named Rules
**The Maroon Field Rule.** Maroon is cloth. Use it as buttons, full bands, and the mobile home bar. Do not sprinkle it as small accent chips. Gold is metal: lockup, photo-nav, invert hover — never a second field.

**The Paper-and-Ink Rule.** Interior surfaces are bright laid paper with iron ink. Do not invert the site into a dark dashboard.

## Typography

**Display Font:** Bodoni Moda (Iowan Old Style, Palatino)
**Body Font:** Source Serif 4 (Iowan Old Style, Georgia)
**Label/Mono Font:** Karla (Gill Sans, Calibri)

**Character:** High-contrast Didone for the hall; a readable old-style for the charter; a quiet gothic for wayfinding. Optical sizing is on. Display tracking is tight (−0.03em). Labels are small, heavy, and widely tracked.

### Hierarchy
- **Display** (500, `clamp(2.4rem, 6vw, 4rem)` on inner page heroes, line-height 1.05, max ~16ch): The page title. Home hero display is the same face at `clamp(2.1rem, 5.4vw, 3.65rem)`, line-height 1.08, sitting over the photograph after the lockup.
- **Headline** (500, `clamp(1.8rem, 3.5vw, 2.5rem)`, line-height 1.15): Section titles on paper. CTA-band headlines sit slightly smaller (`clamp(1.7rem, 3vw, 2.3rem)`) in paper-bright on maroon.
- **Title** (500, 1.35–1.7rem): Split columns, agenda event names, roster names. The alumni-rail heading is the same face at 1.05rem. The figure-line after the proof paragraphs is display italic-adjacent (roman, `clamp(1.35rem, 2.6vw, 1.85rem)`) over a solid ink rule.
- **Body** (400, 1.125rem, line-height 1.55, measure 68ch): Charter prose. Lede is the same face at 1.22rem. Strong is 600. Checkbox copy stays in this face at 1.05rem, not in Karla.
- **Label** (600, 0.78–0.8rem, 0.06–0.12em, uppercase): Nav, buttons (0.12em), form labels (0.06em), agenda times (0.08em, maroon), roster offices (0.06em, umber). Topic chips use Karla at 0.78rem / 0.04em but stay sentence case — they are tags, not chrome.

### Named Rules
**The Three-Voice Rule.** Bodoni Moda speaks; Source Serif 4 reads; Karla only labels, navigates, and submits. Never set a headline in Karla. Never set a paragraph in Bodoni except the figure-line and the italic rail note.

## Layout

Pinned, not rolled. Home is a 100svh Gasson viewport (minus the 4.5rem maroon bar below 720px), copy locked to the lower left (`max-width: 52rem`, padding `6rem` / gutter / `2.5rem`), then the alumni rail, then a single prose section and a maroon CTA band. Inner pages: paper header, page-hero, then content. No card masonry.

Horizontal rhythm is one gutter: `clamp(1.25rem, 4vw, 3.5rem)`. Vertical rhythm is section `4.5rem` top / `2rem` bottom, band padding `2.4rem 2rem`, form rows `1.05rem`. Reading measure is 68ch; join form caps at 38rem; CTA copy caps at 48ch; page titles cap at 16ch.

Splits become two columns at 840px (`gap: 4rem`). Agenda becomes date / title / note at 700px (`8.5rem / 1fr / 12rem`). Roster is `auto-fill` at `minmax(220px, 1fr)` with 4:5 portrait wells. Footer is a 1px ink rule, then two wrapping clusters.

### Named Rules
**The Pinned-Hero Rule.** The first viewport is Gasson, lockup, one-line offer, maroon Join. Do not restack it into a SaaS hero with a product shot, three bullets, and dual CTAs.

**The One-Rail Rule.** One alumni rail, locked under the home hero. Do not add a second marquee, a logo cloud, or a partner grid on inner pages.

## Elevation & Depth

Depth is photographic and tonal, not cast. The hero uses object-positioned Gasson plus a three-stop scrim (chapel maroon 28% at the sky, ink 18% through the stone, ink 72% at the copy). Home header is a 45% ink wash that dies out. Paper surfaces are flat. Hairlines are ink mixed at 12–28%. The only drop shadows are on the lockup and light brand mark against the photograph (`0 2px 12px` / `0 1px 8px` at 35–40% ink) so the eagle reads in the sky — they are not a card vocabulary.

### Shadow Vocabulary
- **Lockup on stone** (`filter: drop-shadow(0 2px 12px rgb(26 18 16 / 0.4))`): Light lockup over Gasson only.
- **Brand on stone** (`filter: drop-shadow(0 1px 8px rgb(26 18 16 / 0.35))`): Home brand mark (hidden on large home; available if shown).
- **Current-page rule** (`box-shadow: inset 0 -2px 0` maroon on paper, gold on the hero): Nav selected state. Not elevation.

### Named Rules
**The Ink-Rule Rule.** On paper, separate with 1px ink (solid or mixed). Do not lift cards with offset box-shadows.

## Shapes

Right angles. Buttons, fields, topic chips, maroon bands, and roster wells are unrounded (`0`). Silhouettes are rectangular fields and photographic bleeds. Topic chips are hollow rectangles with a 22% ink stroke. Roster wells are 4:5 limestone washes until a photograph fills them. Footer and figure-line use a full-ink 1px rule, heavier than the mixed hairlines.

### Named Rules
**The Square-Stock Rule.** Do not round corners. The viewbook is cut paper, not a software shell.

## Components

### Buttons
Square Karla labels, uppercase, 0.12em tracking. Primary on paper is maroon cloth with paper-bright type (`0.95rem 1.6rem`). Hover deepens to chapel maroon. On a maroon band the button inverts: paper fill, maroon type; hover is eagle gold with iron ink type. Disabled is 55% opacity. Focus-visible is a 2px maroon ring, 3px offset, site-wide.

### Chips
Topic tags on About: hollow, square, 22% ink border, Karla 0.78rem at 0.04em, sentence case. No fill, no selected state in the build. They name a curriculum, they do not filter.

### Cards / Containers
There are no lifted cards. The CTA band is a square maroon field inset by the gutter, paper-bright type, invert button. Roster “cards” are a 4:5 well + Bodoni name + Karla office. Empty wells are a 160° wash from `#ddd4c8` to `#cfc4b6` (limestone, not a brand fill) — replace with photographs; do not reuse the wash as decoration on other surfaces.

### Inputs / Fields
Square, bright paper, 1.05rem Source Serif, `0.7rem 0.75rem`, 28% ink stroke. Labels are Karla uppercase above. Checkboxes use maroon accent and stay in body serif. IC fields disclose under a 16% ink rule. Error status is chapel maroon; success is chestnut maroon. Focus-visible follows the site ring, not a glow.

### Navigation
Karla 0.8rem / 0.08em / 600 / uppercase, wrapping, `1.35rem` gaps. Interior: iron ink on paper, current page in maroon with a 2px inset underline. Home over Gasson: paper-bright type, current/hover in gold with a gold underline. Below 720px the home header becomes a solid chapel-maroon bar, nav right-aligned. Brand lockup is 52px on paper, 64px in the sky; the sky brand is hidden on home because the hero lockup (118px) carries the mark.

### Alumni rail
Signature. Paper-bright band with mixed-ink rules top and bottom. Small Bodoni heading, then a masked track of 22px wordmarks with 3rem gaps, 42s linear marquee, paused on hover. The italic Bodoni “& many more” is part of the track. `prefers-reduced-motion` kills the animation, unwraps the track, and drops the mask.

### Agenda row
Hairline-separated articles. Date in maroon Karla uppercase; title in Bodoni; note in umber serif. Three columns from 700px.

### Figure line
A solid ink rule, then a Bodoni sentence that states the constitutional proof (pitch vs vote, educational not advice). Not a kicker — it closes the section.

## Do's and Don'ts

### Do:
- **Do** pin the home viewport to Gasson, lockup, one offer line, and one maroon Join, with the alumni rail locked underneath.
- **Do** set display in Bodoni Moda 500 and reading in Source Serif 4 at 1.125rem / 68ch.
- **Do** use maroon as a field (button, CTA band, mobile home bar) and gold only as metal.
- **Do** keep corners at 0 and separate paper surfaces with 1px ink rules.
- **Do** pause or unwrap the alumni rail when `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** design a dark fintech dashboard, neon chain aesthetic, or Inter/system-sans display pairing.
- **Don't** add a second marquee, logo cloud, or sponsor grid — the heading is alumni network and career opportunities, and there is one rail.
- **Don't** round buttons, fields, chips, or bands, or lift paper cards with offset shadows.
- **Don't** set headlines in Karla or body copy in Bodoni (except the figure-line and the rail’s italic note).
- **Don't** treat the limestone roster wash as a decorative surface once photographs exist.
