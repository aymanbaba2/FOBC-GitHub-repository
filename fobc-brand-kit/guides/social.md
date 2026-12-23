# Social

## Official channels

| Channel | Account | Use |
| --- | --- | --- |
| Website | [bcfintech.org](https://bcfintech.org) | Source of truth for events, the portfolio, and joining |
| X | [@Fintech_BC](https://x.com/Fintech_BC) | Event announcements, recaps, club news |
| Telegram | The club channel linked from [bcfintech.org/chat](https://bcfintech.org/chat) | Meeting reminders and updates for members |
| Email | The campus mailing list | Weekly or event announcements; include an unsubscribe line |
| Instagram | **[Add the verified handle]** | Not yet confirmed. Don't put a handle in a graphic until it is |
| Contact | contact@bcfintech.org | Replies, speaker and partner inquiries |

## Make the picture

**The morning program makes the posts.** It draws them in the club's look, writes the captions, and
checks both: see [`cmo/README.md`](../cmo/README.md). For something that isn't in the plan, use
**Make one now** on its page. Posts made by hand for one occasion are in [`v5/posts/`](../v5/posts/).
Headers, highlight covers, and profile pictures are in [`v5/design/`](../v5/design/README.md). The stories
inside Instagram's highlights are in [`v5/posts/2026-12-23-highlights/`](../v5/posts/2026-12-23-highlights/README.md).

**If you can't run the program,** edit one of these six templates in Figma, Canva, or Illustrator. They
carry the club's logo and colors in a plainer layout.

| Need | File | Size |
| --- | --- | --- |
| Instagram feed | `social/event-feed.svg`, `social/club-feed.svg` | 1080 × 1350 (4:5) |
| Instagram Story or Reel cover | `social/event-story.svg`, `social/club-story.svg` | 1080 × 1920 (9:16) |
| X, LinkedIn, Telegram image | `social/event-x.svg`, `social/club-x.svg` | 1600 × 900 (16:9) |

`event` announces one event. `club` introduces FOBC (recruitment, the start of a semester).

## Edit and export

1. Install the three fonts (see the [README](../README.md#fonts)).
2. Open the SVG in **Figma** (drag it onto the canvas), **Inkscape**, or **Illustrator**.
   Canva also imports SVG; check that the text stays editable and the fonts match.
3. Replace every `[bracketed]` placeholder. Don't move the logo, the Earth, or the rules.
   If a title runs long, shorten the words before shrinking the type.
4. Export **PNG at 1×** the canvas size (sRGB). Name it
   `YYYY-MM-DD-event-name-format.png`. Keep exports out of this repository; store them
   in the club drive.
5. Open the PNG on your phone. Check the crop, the spelling, and that nothing sits under
   Instagram's controls.

Need a layout that isn't here? Ask the kit maintainer to add it to `src/build-social.mjs`,
so everyone gets it, instead of making a one-off.

## Captions

Start from [`captions/`](../captions/). Each template has Instagram, X, Telegram,
and email versions.

- **Instagram:** lead with the event and date in the first line (the rest is cut off).
  Put the link in the bio and say so.
- **X:** one post, under 280 characters, with the link. No threads for announcements.
- **Telegram:** short, bold the title and the time, and include the link.
- **Email:** subject line under 60 characters with the day; facts block; RSVP link;
  sign-off with name and role; unsubscribe line.

## Alt text

Describe what matters, in one or two sentences:

> Graphic: FOBC event announcement for “[Event title]” on [Thursday, October 15],
> 6:30–7:30 PM ET, [245 Beacon Street, Room 205], with a pixel globe of Earth.

## Hashtags

Two or three at most, at the end: `#BostonCollege` `#Fintech` and one topical tag.
No trending or unrelated tags.

## Timing

Announce an event about a week ahead, remind the day before or the morning of, and
post a recap within two days. Post cancellations as soon as they're decided.
