# The five Instagram highlights

26 stories, made on December 23, 2026 to fill Next, Book, How, Who, and Join. Each highlight answers one
question. `draw.mjs` draws them, and `book.json` holds the portfolio figures they print.

## Before you post

- **Ask the four other officers.** `who-2` shows all five portraits, and `who-4` to `who-7` show one each.
- **Is a vote open on HYPE or GRASS?** Then leave out `book-4` or `book-5` until the result is public.
- **A second Executive Board member** reads the Book stories, as the kit's rules ask.

## Post them

1. AirDrop the pictures to your phone.
2. Post them as stories: Next, Book, How, Who, then Join, each from 1 up. You can pick several at a time.
3. Add a link sticker to these seven. Keep its text to one word, and put it on the white strip, to the
   right of the address, so it doesn't cover the line under it.

   | Story | Link | Sticker text |
   | --- | --- | --- |
   | `next-1` | bcfintech.org/chat | Chat |
   | `next-3` | bcfintech.org/events | Slides |
   | `book-6` | bcfintech.org/portfolio | Live |
   | `how-6` | bcfintech.org/events | Slides |
   | `who-2` | bcfintech.org/team | Team |
   | `join-1` | bcfintech.org/join | Join |
   | `join-4` | bcfintech.org/chat | Chat |

4. On your profile, make the highlights in this order: **Join, Who, How, Book, Next**. Instagram puts the
   newest on the left, so Next ends up first. For each one, pick its stories, type the name, and choose its
   cover from your camera roll. The covers are `highlight-*.png` in [`../../design/elements/`](../../design/elements/).

## Keep them fresh

- **Next:** when spring dates are set, add each event's story and take out `next-1`.
- **Book:** `book-3` to `book-6` print the date and that day's figures. Replace them about once a month:
  `node v5/posts/2026-12-23-highlights/draw.mjs --live --only book`
- **Who:** add the guest speakers' story from [`../2026-12-24-guest-speakers/`](../2026-12-24-guest-speakers/).
  When a seat is filled, edit the lists at the top of `draw.mjs`.
- **Order:** Instagram puts the highlight you changed last on the left. So the speakers' story moves Who to the
  front on December 24. On December 28, add the winter-break story to Next, and Next is first again.
