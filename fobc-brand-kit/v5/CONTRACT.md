# v5: what every template and every caption has to fit

Status: **in force** since December 23, 2026, when the club adopted v5 and its logo. The writing and compliance guides in `guides/` still apply.

## What this is for

Each morning a small program on Ayman's Mac prepares that day's social posts for Fintech of
Boston College (FOBC): the finished graphics and the text for Instagram and X. A Claude agent
decides what to post and writes the words. Code fills the template and exports the image. Ayman
checks it and posts it by hand. So a template has to look right with any reasonable input, with no
designer in the loop, and a caption rule has to be something a program can follow and check.

## Post types

One JSON fixture per type, all of it real club or market data. These are the exact shapes the program will send.

| Type | Fixtures | What it does |
| --- | --- | --- |
| `event` | `event`, `event-speaker`, `event-long` | Announce a meeting or a speaker about a week ahead |
| `reminder` | `reminder` | Tonight or tomorrow |
| `change` | `change` | Moved, canceled, or a new room |
| `recap` | `recap` | What a meeting covered, sometimes with a photo |
| `portfolio` | `portfolio` | The whole book: value, return in ETH, allocation |
| `asset` | `asset`, `asset-down` | One holding's return in ETH, with 30 days of its price in ETH. Never ETH itself |
| `movers` | `movers` | Every holding's last seven days, against ETH |
| `explainer` | `explainer` | One idea or process in steps |
| `people` | `people` | An officer, with a portrait |
| `recruit` | `recruit` | Join, or open board seats |
| `notice` | `notice` | A plain statement |

- Every figure has `value` (for drawing) and `text` (for printing). Print `text` as given. Never compute, round, or reword a figure in a template.
- `null` means the fact does not exist. Leave the space out cleanly. Never print a placeholder.
- `rank` is `null` unless BC is in the top five.
- Titles run from about 10 to 75 characters. `positions` can hold 4 to 12 rows. Returns can be strongly positive or strongly negative, and both have to look equally deliberate.
- **Any type can carry `disclaimer`.** Print it, legibly, wherever it is present and on every format: a Story shows no caption, so the graphic has to say it. `asset`, `portfolio` and `movers` always carry it, and print the `asOf` date too.
- An `asset` post always shows the whole book's return as well, so one winner is never presented alone.

### Every return is measured in ETH

Ayman decided this on December 23, 2026: the book was started with 40 ETH and its mandate is to
outperform ETH, so ETH is what it is measured in.

- `since`, `week`, `month` and `sinceEntry` are returns **in ETH**, up or down. There is no dollar percentage anywhere.
- Dollars appear only as a value: what the book is worth (`nav.usd`, `start.usd`) and what a token costs (`price`).
- **Say so on the graphic.** The words "in ETH" stand with the main percentage and in any legend. Someone who takes +38.1% for a gain in dollars has been misled. `portfolio` also prints the book's value both ways, `nav.text` and `nav.usd.text`, and the dollar value never without `start.usd.text` beside it: the two go together or not at all.
- `cost` and `worth` are what a position cost and what it is worth now, both in ETH. When DormDAO's sheet leaves a cost blank, that row's `cost` and `sinceEntry` are `null`: it is neither up nor down, and it is not the benchmark either. An `asset` post is never made from such a row. `start` and `nav` are the same pair for the whole book: 40 ETH became 55.25 ETH.
- `benchmark: true` marks ETH itself. Its percentages are 0.0% by definition. It is neither up nor down, so it takes neither color: it is the line the others are measured from.
- `line`, `span` and `price.eth` are in ETH per token.
- `rank` follows DormDAO's own leaderboard, which ranks by return in ETH.

## Formats

| Id | Pixels | Notes |
| --- | --- | --- |
| `feed` | 1080 × 1350 | Instagram feed. The profile grid crops it to 3:4, so keep essentials in the middle 1012 px of width. May have several pages (a carousel) |
| `story` | 1080 × 1920 | Keep essentials out of the top and bottom 250 px |
| `x` | 1600 × 900 | Shown at about 500 px wide on a phone |

## Template code

`design/templates/index.mjs`, plain ES modules that run in Node and in a browser, with no dependencies:

```js
export const FORMATS  // { feed: { w, h }, story: { w, h }, x: { w, h } }
export const TEMPLATES // { [type]: { label, formats: ["feed", "story", "x"], pages(data, format) -> number } }
export function render(data, { format, page = 1, base }) // -> a complete HTML document, exactly w × h, as a string
```

- `base` is a URL prefix for fonts, the logo, and portraits. Use nothing from the network.
- Same input, same output: no dates, no randomness.
- Chromium turns the HTML into a PNG. **Do not use `page.setContent()` with `file://` fonts.** Chromium blocks them silently and falls back to Georgia and Courier, which is exactly what happened to every graphic made with version 4. Write the HTML to a file and open it by URL, or serve the folder, then check `document.fonts`.

## Rules that do not change

- **The logo** is the one in `design/logo/`, adopted on December 23, 2026. Never redraw, stretch, or recolor it, and never join it to Boston College's eagle, seal, or athletics letters (`design/logo/README.md`).
- `guides/compliance.md` and `guides/voice-and-claims.md` apply in full. No other DormDAO school's name or results. No advice, hype, or price prediction.
- No Instagram handle on any graphic (it is not confirmed yet). `bcfintech.org` is fine.
- No stock photos, no AI-generated people or places, no invented figures, names, quotes, or charts.
