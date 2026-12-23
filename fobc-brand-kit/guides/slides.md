# Slides

Two templates in [`slides/`](../slides/):

| File | Use |
| --- | --- |
| `FOBC-Master-Template.pptx` | Every layout once, with bracketed guidance. Start every deck here. |
| `FOBC-Event-Promo-Template.pptx` | Four slides to promote one event (cover, details, speaker, close) |

## Make a deck (no code)

1. Install the fonts (see the [README](../README.md#fonts)). In Google Slides, add
   them under Font → More fonts.
2. **Copy** the template (File → Save a copy / Make a copy). Never edit the template itself.
3. Duplicate the layouts you need, delete the rest, and replace every `[bracket]`.
   The speaker notes on each slide explain its rules.
4. Keep the chrome: logo, running head, footer rule, page number.
5. Export a PDF for sharing. Upload meeting materials to the website through the
   website's event guide, not by email attachment.

## Layouts

All slides are paper except the closing, which is night, like the website's Index.

| Layout | When |
| --- | --- |
| Cover | First slide: title, maroon accent line, the pixel Earth |
| Agenda | Up to six items, numbered I, II, III… |
| Section | Divider with a Roman numeral and the Index bar |
| Content | One claim and up to three points; optional margin note |
| Two column | Compare two things; optional takeaway bar |
| Stats | Two to four big figures, each with a source |
| Table | Figures; values starting with + or − turn green or red |
| Allocation | The portfolio as block bars, from bcfintech.org/portfolio on the day |
| Statement | One sentence worth pausing on |
| Speaker | Approved portrait (4:5), name, role, topic, short bio |
| Quote | A short, approved quote |
| Closing | Call to action, QR code, the four Index columns |

## Rules

- One claim per title, three bullets maximum, every number sourced.
- Emphasis is maroon color, never italics or underline.
- No stock photos, clip art, or screenshots of private chats or spreadsheets.
- Portfolio and market slides follow [compliance §2](compliance.md#2-money-and-markets):
  dated figures and “Educational portfolio. Not investment advice.”
- Speaker decks: send the speaker the slide about them for approval first.

## Build decks with code (optional)

For a deck with many data slides, write a short script against the theme:

```js
// my-deck.mjs (place it in src/ while working; don't commit one-off decks)
import { createDeck } from './slide-theme.mjs';
const deck = createDeck({ title: 'LLMs on Your Mac', series: 'Workshop', date: 'October 5, 2026' });
deck.cover({ title: 'LLMs on Your Mac', accent: 'Run one yourself.', meta: 'October 5, 2026 · [Presenter]' });
deck.content({ kicker: 'Why local', title: 'Local models trade size for privacy.', body: ['…', '…'] });
deck.closing({ cta: 'bcfintech.org/events', qr: 'slides/assets/events-qr.png' });
await deck.save('exports/LLMs-on-Your-Mac.pptx');
```

```bash
mkdir -p exports && node src/my-deck.mjs
```

Run it from the `fobc-brand-kit` folder. `exports/` is ignored by Git.

`slides/assets/events-qr.png` resolves to https://bcfintech.org/events.
