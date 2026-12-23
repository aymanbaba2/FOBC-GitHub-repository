# FOBC brand kit, version 5

For officers who make, check or approve posts. You don't need to be a designer.

The club adopted this version and its logo on December 23, 2026. `guides/compliance.md` and
`guides/voice-and-claims.md` apply to every post. To see the whole kit on one sheet, open
[`overview.png`](overview.png). To draw a post, see [`README.md`](README.md).

## The idea

**The words are the chart.** Sentences take the room they need. Dates, figures, tickers and names
are set in our own stretching letters and fill whatever is left. So every post is exactly full, and
every shape says something: a ticker is as big as its share of the book, and a date stands tall
while it is coming up and lies flat once it is over.

Three things make a post ours even with the logo covered:

1. **Block letters** from margin to margin, cut from small squares like the campus on our website.
2. **Flat bands of color** that run edge to edge and stack like floors.
3. **One quiet serif sentence** beside one very loud word.

## The posts

| ![Event](renders/event-feed.png) | ![Reminder](renders/reminder-feed.png) | ![Change](renders/change-feed.png) | ![Recap](renders/recap-feed.png) |
| --- | --- | --- | --- |
| **Upcoming event.** The date fills the gold. A speaker gets a dark band | **Tonight, Tomorrow.** The word, the time, the room | **Schedule change.** The new date stands on the old one | **What we covered.** A short list, and a photo if there is one |

| ![The book](renders/portfolio-feed-1.png) | ![A gain](renders/asset-feed-1.png) | ![A loss](renders/asset-down-feed-1.png) | ![The week](renders/movers-feed.png) |
| --- | --- | --- | --- |
| **The book.** The map, what 40 ETH became, then every position | **One position, up.** Gold: it gained on ETH | **One position, down.** The same post in maroon | **Week in the book.** Gains and losses on one scale |

| ![Explainer](renders/explainer-feed-1.png) | ![People](renders/people-feed.png) | ![Join](renders/recruit-feed-1.png) | ![Notice](renders/notice-feed.png) |
| --- | --- | --- | --- |
| **How it works.** A page per step. The floor rises as you swipe | **Who runs this.** A portrait and a name | **Join.** Open seats are empty frames | **From the club.** A plain statement |

**Photos** must be real, with permission from the people in them. The kit turns them black and white so
that every room matches. Send the original file, at least 1080 px wide, with faces near the middle.

## How a post is built

- **One loud thing.** One date, figure or word is far bigger than the rest. If two things compete,
  use another page or another post.
- **Bands.** Each holds one kind of thing. No boxes inside boxes, rounded corners, shadows,
  gradients or icons.
- **Margins.** Sentences start at the left margin. Block letters reach both margins.
- **The paper strip** signs every post: logo, name, address, one short note. An arrow in it means
  there is another page.

| | Size in pixels | Margin | Smallest text | Keep clear |
| --- | --- | --- | --- | --- |
| Feed | 1080 × 1350 | 60 | 30 | 34 on each side, which the profile grid crops |
| Story | 1080 × 1920 | 60 | 30 | 250 at the top and bottom, which Instagram covers |
| X | 1600 × 900 | 64 | 34 | |

**The logo** is a tall F with O, B and C stacked beside it. The kit adds it to every post. Files, sizes
and rules are in [`logo/README.md`](logo/README.md).

## Letters

| Typeface | Use it for | Never |
| --- | --- | --- |
| **FOBC Block** | Dates, figures, tickers, names, and single words such as TONIGHT | A sentence |
| **Source Serif 4** | Titles and sentences | Bold, italic, or stretched |
| **Geist** | Facts: time, room, address, labels | Anything loud |

FOBC Block is drawn by our code, so there is no font to install. A name with a letter it doesn't have
is set in the serif. Our own headlines are in sentence case ("See you in January"); event titles keep
their official capitals.

## Color

| | Hex | Means |
| --- | --- | --- |
| Gold | `#e3c47a` | **Gained on ETH.** Also dates and names |
| Maroon | `#8c2232` | **Lost to ETH.** Also the band behind a title |
| Stone | `#cdc2b0` | **ETH itself,** and what we started with |
| Paper | `#f6f2ea` | Lists, explainers, and the strip that signs every post |
| Night | `#120a0c` | Tonight, canceled, the week in the book |

Helpers: deep maroon `#5e1420` for block letters on gold, oxblood `#3d0c15` behind a speaker, signal red
`#c8394f` for a loss on night, and ink `#1a1416` for small text.

In portfolio posts these meanings never change, and ETH is never gold or maroon. The plus or minus sign
is always printed too, because some readers can't tell the colors apart. This gold is lighter than the
website's `#b29d6c`, which turns brown when it fills half a phone screen.

## How the numbers are drawn

**Every return is measured in ETH.** The book was started with 40 ETH and has to beat ETH, so ETH is
the ruler. The same book can be up in ETH and down in dollars, so a return never stands alone: IN ETH
is set beside it in the same letters. Dollars appear only as a value, and the book's two dollar values,
then and now, always go together.

| Post | What the shape means |
| --- | --- |
| The book | A ticker's **area** is its share. A tiny one is drawn larger than its share, so its name can be read |
| One position | The letters' **height** is the price in ETH, day by day, from zero, so a small move looks small |
| Week in the book | A ticker's **width** is its 7-day move. All of them start from a stone line, and that line is ETH |
| Any date | **Tall** is coming up, **flat** is over |

Figures are printed exactly as the data gives them, with the date and "Educational portfolio. Not
investment advice." One position never appears without the whole book's return. ETH never gets a post as
a position, because it is what the others are measured from.

## Motifs

There are four, and each one says something. Don't add decoration beyond them.

- **The stack.** A small word beside or on a big one: O, B and C beside the F, IN ETH beside a return.
- **The floors.** Bands and steps stand on each other.
- **The empty frame.** Nothing there yet: an open seat, or a position without a return.
- **The globe.** A word cut to a circle, like the Earth on our Home page. Only for highlight covers.

## Everything else (`elements/`)

- **Headers** for X, the LinkedIn page and a LinkedIn profile. They spell out the name. All the words stay
  in the part that every app and phone shows, clear of the profile picture.
- **Link preview.** The picture people see when someone sends a link to the website. It is the website's
  `public/assets/brand/og.png`.
- **Highlight covers.** Next, Book, How, Who and Join.
- **Campus flyer.** US Letter, with a code that opens the address beside it. **Ask the Office of Student
  Involvement before printing it:** the name says "Boston College".
- **Slides.** A title slide with the date beside the talk, and a last slide with what is next.

## Please don't

- Set a sentence in block letters, or stretch anything that isn't block letters.
- Print a return without "in ETH", or work one out in dollars.
- Swap gold and maroon in a portfolio post, shrink a minus sign, or round a figure.
- Make a logo out of block letters. There is one logo, and it is in `logo/`.
- Name another DormDAO school, give advice, or predict a price.
- Add an Instagram handle until the club confirms one.
- Use stock photos, or people and places made by AI.
