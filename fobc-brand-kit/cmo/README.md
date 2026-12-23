# Morning posts

A program on your Mac that prepares the club's posts. Every morning at 8:00, Boston time, it reads
the club's website and portfolio, decides what the plan calls for today, draws the graphics, and
writes the captions. You check them and post by hand. It never publishes anything itself.

Most weeks have one to three posts. On a day with none, it says so and tells you what is next.

## Start it

In Terminal, from the `fobc-brand-kit` folder:

    npm install          once
    npm run posts        then open http://127.0.0.1:4180

It works for as long as that window is open. To have macOS start it by itself whenever you log in:

    node cmo/cmo.mjs install        (node cmo/cmo.mjs uninstall undoes it)

macOS may ask whether "node" may use files in your Desktop folder. Click Allow: the program and the
posts are both there. If the Mac is asleep at 8:00, the posts are made when it wakes.

## Each morning

1. Open http://127.0.0.1:4180. Read the post, change what you like, and look at the graphics.
2. Press **Copy for the second reader** and send it to another officer. Every post needs two people.
   For portfolio posts the other one has to be on the Executive Board.
3. Post it around noon, then press **Mark as posted**. That is how the program knows what comes
   next, so also press **Don't use it** when you skip one.

**From a computer:** copy the caption and each picture from the page. *Open X with this text* fills
in the post on X; you add the picture and press Post.

**From your phone:** the same files are in the folder `FOBC posts` on your Desktop, which reaches
your iPhone through iCloud Drive (Files app, iCloud Drive, Desktop). Use the phone for Stories, so
you can add the link sticker. Add the alt text everywhere.

## When it says Wait

The red box says why and what clears it. The usual reasons:

- **The website is behind.** A portfolio post links to the Portfolio page, so both have to show the
  same figures, in ETH. If the page's live prices aren't answering, press *Check again* later, or publish
  the website with fresh figures.
- **A meeting has no room or time** on the Events page.
- **A vote is open** on that holding, or an officer hasn't agreed to be introduced.
- **Your edit broke a rule.** The note under the text says which one.

If something may already be out and wrong, follow section 4 of `guides/compliance.md`.

## What it posts

The plan is `../v5/strategy/PLAYBOOK.md`: which posts, on which days, and why. In short, a changed
meeting comes first, then tonight's meeting, a new meeting, the monthly portfolio report, and last
week's recap. Thursdays are for the portfolio, and Wednesdays for the club when nothing else is due.
Finals and Easter are quiet. On December 24 and 28 the post is one made by hand, and the page says where
it is.

**Make one now** makes any kind of post on request. The same checks apply.

You keep these up to date under **Settings**:

- **The logo.** Posts carry the FOBC logo. If the club ever goes back to the old BC artwork, pick it here
  and today's posts are drawn again.
- Holdings with a vote open or planned. No post is made about them.
- Officers who agreed to be introduced, and the Investment Committee deadline.
- **Hold everything** stops all posts except schedule changes, for the days when posting would be wrong.

## Where the facts come from

| | From |
| --- | --- |
| Meetings, recaps, officers, open seats | The live website. Change it there and the posts follow |
| Portfolio figures | The live Portfolio page. If its service is down, the club's sheet and CoinGecko, worked out the way the website does it |
| Price history | CoinGecko |
| Recaps | The slides linked on the Events page, and a photo if you put one in `photos/` |
| What each holding is | `library/holdings.json`: one checked sentence each. **A new holding needs one** |
| Explainers and notices | `library/explainers.json` and `library/notices.json` |

Every return is in ETH, because the portfolio began with ETH and its mandate is to outperform it.
Dollars are only what something is worth. ETH itself is always at 0.0%, so it gets no
post of its own. Other schools' names and figures are never read into a post.

## Who writes it

Claude, through the Claude Code on this Mac, with the playbook and the club's rules in front of it.
It counts toward your Claude plan's limits, not the paid API, so it costs nothing extra unless you
have turned on extra usage for your plan and gone past those limits. A post usually takes under a
minute.

Claude gets only the day's facts, with no tools, files or web. A program then checks the text: every
figure, sign, date, room, name and link has to match the facts, every return has to say "in ETH", and
the words the club avoids are refused. A text that fails goes back once; what still fails is replaced
by plain wording.

If Claude can't be reached, you get the plain wording and a note that says so. To always use that,
delete the `claude` part of `config.json`.

## If something is off

- **The page doesn't open.** Start it with `npm run posts` and read what it prints. If macOS starts
  it for you, look in `~/Library/Logs/fobc-posts.log`. If that says "Operation not permitted", allow
  "node" under System Settings, Privacy & Security, Files & Folders.
- **"Claude Code is not signed in."** Run `claude` in Terminal once and sign in.
- **It stopped after you updated Node.** Run `node cmo/cmo.mjs install` again.
- **No notification at 8:00.** macOS shows it as coming from Script Editor; allow notifications for
  that app, or bookmark the page and skip them.

## For maintainers

    npm test                                      no network, browser or Claude needed
    node cmo/cmo.mjs plan 60                      the next 60 days
    node cmo/cmo.mjs today --date 2027-01-14      any day, as a rehearsal (add --plain to skip Claude)
    node cmo/cmo.mjs make how-it-works membership

A rehearsal writes to the real folders. To keep it apart, set `CMO_STATE` and `CMO_OUTPUT` to other
folders first.

| | |
| --- | --- |
| `config.json` | The hour, the folder, the port, the model |
| `plan.json` | The fixed dates. **Needs a new version before August 31, 2027** |
| `lib/calendar.mjs` | What is due on a day |
| `lib/facts.mjs`, `lib/build.mjs` | Reading the facts, and shaping them for the graphics (`../v5/CONTRACT.md`) |
| `lib/writer.mjs`, `lib/check.mjs`, `lib/fallback.mjs` | The request to Claude, the checks, the plain wording |
| `lib/render.mjs` | Drawing, with the templates in `../v5/design` |
| `lib/pack.mjs`, `lib/server.mjs`, `page/` | The morning, the page, and the clock |
| `state/` | What was made, posted and set on this Mac. Git ignores it; back it up if you move Macs |

The page answers only this Mac: other computers can't reach it, and other websites can't use it.
