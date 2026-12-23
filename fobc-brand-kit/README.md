# FOBC brand kit

Everything a Fintech of Boston College officer needs to make on-brand, accurate posts, graphics, and
slides. The club adopted this version, and its new logo, on December 23, 2026.

![The whole kit on one sheet](v5/design/overview.png)

## I want to…

| | |
| --- | --- |
| Get today's posts, drawn and written | Start the [morning program](cmo/README.md): `npm run posts` |
| Post something that isn't in the plan | *Make one now*, on the morning program's page |
| Set a profile picture or a group icon | [`v5/design/logo/`](v5/design/logo/README.md): Instagram, X, and both Telegram groups |
| Set a header or a highlight cover | [`v5/design/elements/`](v5/design/elements/) |
| Fill Instagram's highlights | [`v5/posts/2026-12-23-highlights/`](v5/posts/2026-12-23-highlights/README.md): 26 stories, and how to post them |
| Put the logo on something | [`v5/design/logo/README.md`](v5/design/logo/README.md): which file, how small, and what not to do |
| Make slides | Copy a template from [`slides/`](slides/). Read [slides](guides/slides.md) |
| Write a caption myself | [`captions/`](captions/README.md), and [voice and claims](guides/voice-and-claims.md) |
| Check a post before it goes out | [The checklist](guides/checklist.md). Every post needs a second officer |
| See what is planned, and why | [The playbook](v5/strategy/PLAYBOOK.md) |

New here? Read [compliance](guides/compliance.md) once. It is short, and it covers the mistakes that
cause real problems: wrong facts, investment claims, implied university endorsement, and personal data.

## What's inside

```text
fobc-brand-kit/
├── guides/        Brand, voice and claims, compliance, social, slides, and the checklist
├── v5/
│   ├── design/    The look: logo, post templates, headers, covers, flyer (start with BRAND.md)
│   ├── strategy/  What to post and when: the playbook, and the same plan as numbers
│   ├── posts/     Posts made by hand for one occasion, each with its captions
│   └── fixtures/  One example of every kind of post, as data
├── cmo/           The program that prepares each day's posts on your Mac
├── slides/        The master slide template and the event deck, for PowerPoint or Google Slides
├── social/        Six plain templates to edit in Figma or Canva, if you can't run the program
├── captions/      Caption starters for posts you write yourself
├── brand/         palette.json and the fonts
└── src/           What builds slides/ and social/
```

## This repository is public

Anyone can read everything here, so never add member lists, private chats, investment memos, or photos
without permission. Git leaves these out, and they stay on the club's own computer:

- `cmo/state/` and photos in `cmo/photos/`: what was posted, and pictures of members.
- `campaigns/`: last fall's campaigns, which include mailing-list emails.
- The recruiting deck for employers, which isn't final.

## Fonts

Install **Source Serif 4**, **Geist**, and **Geist Mono** (all free on
[Google Fonts](https://fonts.google.com)) before editing slides or the templates in `social/`. Without
them, your editor substitutes defaults and the result stops looking like FOBC. Posts from the morning
program need no fonts installed.

## Changing the kit

You need [Node](https://nodejs.org) 22 or newer and Google Chrome. From this folder:

```bash
npm install
npm test
npm run build
```

- **Posts, headers, and the logo:** [`v5/design/README.md`](v5/design/README.md) lists the commands.
- **Slides:** `src/slide-theme.mjs` holds the layouts, and `src/build-slides.mjs` the two templates.
- **The plain templates:** `src/build-social.mjs`. `src/motif.mjs` draws the pixel Earth and the Index bars.
- **Colors:** `brand/palette.json` mirrors the website's `public/styles.css`. Change both together.
- **The link preview** is a copy of the website's `public/assets/brand/og.png`. The website's README says
  how to change it.

`npm run build` overwrites `slides/` and `social/`. Open a pull request, so another officer can look at
the result before it replaces what everyone uses.
