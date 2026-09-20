# FOBC — typography, geometry, and motion

Approved direction: warm white, oversized type, FOBC maroon, and an abstract
pixel field on desktop. Below 768px, the approved pocket guide prioritizes
the next event, meeting materials, and joining across all pages.
Home introduces the club and sends students to the next meeting.
The other pages prioritize reading, registration, and finding materials.

## Visual system

- Paper #fffcf8; secondary surface #f3ede7; ink #211c1d.
- FOBC maroon #8c2232 matches the supplied logo; deep maroon #641724.
- Gold #c5a572 is confined to sparse geometric accents and hover feedback.
- Karla is the primary face. Newsreader is occasional editorial emphasis.
  Both are local WOFF2 files; only Karla is preloaded.
- Content width: 1280px maximum. Phone gutters are at least 20px and accommodate
  the left and right safe-area insets.
- Square controls, flat surfaces, quiet dividers; no decorative drop shadows.
- Display type reaches 96px on desktop. Body text is 18px, 17px on mobile.
- Preserve the supplied logo's square viewBox and original proportions.

## Composition

Desktop Home: compact header; viewport-height introduction and square clusters;
scroll invitation; pixel handoff into a centered maroon Next up event;
learning beside a maroon Holdings panel; balanced alumni strip; separate footer.

The desktop handoff shares one CSS variable between its reserved space and pixel
layer, with a 120px maximum. Next up uses 64px desktop vertical padding, a 56px
maximum title, and two desktop columns.
The hero uses geometry and a concise scroll cue; campus photography is not part of Home.

On desktop, the entire event inner wrapper rises by half the pixel layer's height over the
same timeline. This centers it within the final combined maroon region, not
just the section below the wave. Content remains readable throughout. Without
motion, the spacer is absent and the event uses ordinary symmetric padding.

Learning occupies the complete left column, including its heading, introduction,
and two topics. Holdings is the only element in the right column: one flat maroon
panel with warm-white text, a pricing note, and all seven assets. Columns use a
46/54 ratio with a 48px gap and stack below 1000px. Desktop retains the table;
below 768px, Holdings opens through a disclosure and shows an asset list with
value, units, price, and total. Both presentations use the seven semantic fallback
rows in Home as their holdings source and render the same price response.
Prices load near view on desktop and when Holdings is expanded on mobile.
Missing prices remain dashes; a failed request keeps units and shows a retry note.
Without JavaScript, the expanded semantic table remains available.

The alumni strip has eleven marks (Circle omitted, asset retained). At 1200px+
they occupy one distributed row; intermediate widths use centered six/five
rows; mobile uses four/four/three. Logo proportions and the disclaimer remain.

The desktop hero artwork is semantic-free SVG geometry. The three offset clusters
use solid maroon, paler maroon cells, and three gold accents. Below 768px the
artwork, scroll cue, pixel boundary, and handoff spacer are hidden. The mobile
hero has natural content height, a short maroon/gold rule, a compact headline,
introductory copy, and a Join link. Text remains actual HTML.

Mobile Home runs from this compact identity into Next up, a catch-up link to
meeting materials, learning, expandable Holdings, the alumni strip, and footer.
Next up uses 28px top / 26px bottom padding and a 30–40px title. Its month/day
badge is derived from the existing event time element's date, with the complete
date still readable in the content. Details, description, and full-width actions
follow the title. The catch-up entry is maintained in HTML alongside the archive.

Alumni content has 64px vertical padding on desktop and 32px on mobile. It ends
without a second recruitment section or bottom rule. The Home footer is a
distinct full-width paper-deep surface with 40px desktop padding and the same
content alignment. All mobile footers use 28px vertical padding. Body bottom
padding reserves 74px plus the bottom safe-area inset for the fixed navigation;
scroll padding includes additional clearance.

Decorative link cues use inline 18px SVGs, a 1.6px rounded stroke, currentColor,
and no fill. Internal destinations use a right arrow; external destinations use
an up-right arrow. Icons cannot shrink and are hidden from assistive technology.
Labels and icons share a non-wrapping flex group while the label itself can wrap.
Standalone text-link controls have a minimum 44px height. Never use Unicode
arrows or emoji as link icons.

Events use a consistent date/content/mark hierarchy. Materials group files by
meeting, newest first: a lazy slide preview beside title, date, description,
and ruled resource links for slides, recording, and transcript. File-type labels
help students choose; a separate folder link opens the complete meeting archive.
On mobile, resource details and links precede a Preview slides disclosure;
the embed loads only when that preview is expanded in the active Materials view.
Desktop previews load when Materials is opened. Without JavaScript, preview
containers remain expanded and direct slide links provide access.
Only available resources are listed. Drive hosts the files; static HTML lists
the meetings, with no automatic folder scanning or embedded audio/video downloads.
Team portraits use 4:5 wells. Mobile officers use compact rows with an 84px by
105px portrait, name, role, links, and a Read biography disclosure; biographies
remain expanded without JavaScript and on desktop.
Join retains its existing field names and payload.
About topic labels alternate clear and maroon surfaces in reading order.
Join keeps optional field notes inline with their labels. Full-time undergraduate
eligibility remains stated in the introduction, but is assumed in the form;
the payload always sends `full_time: "yes"` without an extra checkbox.

## Motion and accessibility

Only Home loads GSAP and ScrollTrigger. On desktop, cells assemble once over 650ms,
then the bottom-to-top scroll wave and event rise share the hero-to-event handoff.
The transition cannot cover headline or controls.

On desktop the hero plus measured header fills at least one small viewport height
and grows with its content. Mobile uses natural content height. The desktop scroll cue
is a real anchor with two SVG chevrons, moving
6px for three 1.3-second cycles. Its click uses native smooth scrolling and
focuses the event; reduced motion jumps immediately. No scroll pinning is used.

Supporting interactions are short CSS state changes. There is no continuous
marquee, parallax, smooth-scroll replacement, or animated page loading gate.
Reduced motion removes the enhancement; script failure leaves useful HTML.

Navigation shares Home, About, Team, Events, Chat, and Join across pages, with
a primary landmark, visible focus, and an expandable mobile menu with Escape
and focus-out handling. Upcoming and Materials support hash navigation,
arrow keys, Home/End, browser history, and a no-JavaScript fallback.

Below 768px, every page also has a fixed Home / Events / Materials / Join quick
navigation bar. The header menu retains all six destinations. Quick navigation
uses maroon text and a top rule for the active destination; Events and Materials
track the current hash and history, and the thank-you page marks Join active.
The bar respects bottom and side safe areas and hides while an input, select,
textarea, or editable element has focus, keeping form entry clear.

Mobile disclosure buttons communicate their expanded state and controlled
content, with 48px minimum height. Main mobile
buttons are at least 50px high; resource rows are at least 56px. The identity rule
reveals once over 500ms and is static with reduced motion. Enhancements apply
only below 768px; returning to desktop restores expanded content and the existing
desktop presentation.
