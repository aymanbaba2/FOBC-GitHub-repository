# Publishing an FOBC event

An event is one entry in `site/site.json`. The build turns that entry into the card and RSVP form on
Events, the calendar link and `.ics` file, the "Next" line in the Index and on Home, and the event data
Google reads. When the event ends, all of it disappears from the site on its own. There is nothing to
take down, and a visitor who arrives the next morning never sees "RSVP for tonight".

## Add an event

1. Add an entry to `upcoming` in `site/site.json`. This is a real one:

   ```json
   "upcoming": [
     {
       "id": "pitch-teams",
       "title": "Your Chance to Invest $100K+: Pitch Teams",
       "date": "2026-10-19",
       "start": "17:30",
       "end": "18:30",
       "room": "Devlin 026",
       "role": "FOBC general meeting · DormDAO",
       "description": "What our portfolio can invest in, how each segment works, and the team you will pitch with. Open to every BC student.",
       "note": "Educational portfolio. Not investment advice."
     }
   ]
   ```

2. Stamp the pages and check them:

   ```sh
   node scripts/build-site.mjs && node scripts/check-site.mjs
   ```

   A missing or mistyped field stops the build and names itself.

3. Look at it: `node scripts/serve.mjs`, then http://localhost:4173/events. **Forms are live even
   here:** submitting one adds a real row to the club Sheet.

4. Commit and push. Vercel publishes `main`.

Entries can go in any order; the pages sort them by date.

| Field | Needed | What it is |
| --- | --- | --- |
| `id` | yes | Short name for links, lowercase with hyphens: `pitch-teams` |
| `title` | yes | The official title. Used everywhere, word for word |
| `date` | yes | `YYYY-MM-DD` |
| `start`, `end` | yes | 24-hour Boston time: `17:30` |
| `room` | yes, in person | `Devlin 026`. Not set yet? Write `Room to be announced`; never guess |
| `role` | yes | The line under the title: `Speaker conversation · Name, Role at Organization` |
| `description` | yes | One or two sentences, or a list of paragraphs |
| `attendance` | no | `In person` unless you say `Virtual` or `Hybrid` |
| `note` | no | Small print under the form. Pitch nights carry the not-investment-advice line here |
| `rsvp` | no | Leave out for our own form. An `https://` link sends people to the organizer's page. `false` means no RSVP |
| `rsvpLabel` | no | Button text. Left out, it says "RSVP for Monday", then "tomorrow", then "tonight" by itself |
| `rsvpOwner` | with a link | Who runs the registration page: `Solana Across Campuses` |
| `visual` | no | A portrait or mark: `{ "src", "alt", "width", "height", "portrait": true }`. Or lettering: `{ "text": "DORMDAO" }`. Left out, it says FOBC |
| `calendar` | no | `details` and `location`, if the calendar entry should say more than the card |
| `sheet` | no | A shorter name for the RSVP tab, if the title is long |
| `cancelled` | no | One sentence. See below |

Only publish what is confirmed. Names, roles, and organizations go exactly as the speaker approved them,
and a logo never implies sponsorship. Portraits belong in `public/assets/events/` as WebP, about 480 × 600.

## If something changes

- **New time or room:** edit the entry and build again. The RSVP tab is named after the title and date, so
  a new date starts a new tab; the first tab keeps the people who already signed up. Tell them.
- **Cancelled:** add `"cancelled": "One sentence on what happened."` The card stays up, marked Cancelled,
  with the form gone, until the event would have ended.
- **Finished entries** can stay in the file. Delete them when you tidy up.

## Where RSVPs go

Each event gets its own tab in the FOBC Join spreadsheet, named `Title — Month Day, Year` and created by
the first RSVP. Publishing an event needs no backend change. The form sends the event's name twice, as
`event` and inside `source` (`Event RSVP — Title — Month Day, Year`), and the deployed script files by it.

The backend is Google Apps Script; `sheet/Code.gs` is its source, and pushing to GitHub does not deploy it.
When it changes: open the spreadsheet → Extensions → Apps Script, paste the file, bump `VERSION`, then
Deploy → Manage deployments → pencil → New version → Deploy. The address stays the same. Opening that
address (`SHEETS_WEBAPP_URL` in `public/events.js`) shows the version that is live.

Never delete old RSVP tabs when an event leaves the site.

## After the meeting: publish its materials

Do this when there are slides, a recording, or a transcript to share. A meeting without materials needs nothing.

1. **Files.** Keep one Drive folder per meeting, named like `2026-09-14 — Opening the semester with
   Coinbase`. Get the speaker's permission before sharing a recording or transcript. Set what is public to
   **Anyone with the link: Viewer**, and open each link in a signed-out window. A slide deck can also be a
   PDF in `public/assets/materials/`.
2. **Cover.** Export the title slide at 1280 × 720 as WebP, named
   `public/assets/materials/fobc-<meeting>-<date>.webp`.
3. **Entry.** In `public/events.html`, copy the newest `li.material-entry` in `ol.materials-list`, paste it
   above the others, and change everything in it: the `id`, title, both dates, description, links, format
   labels (PDF, Slides, MP3, MP4, DOCX), the cover, and its alt text. The three newest entries are also
   the "Recent" list on Upcoming.
   - A Google Slides deck keeps `data-deck` (the title) and `data-embed` (the `/embed` address) on its
     `a.material-cover`, so it can be read in place. A PDF has neither and opens in a new tab.
   - No slides? Leave out `div.material-preview` and add the class `is-text` to the entry.
   - Remove rows for files you don't have. Never leave a dead link.
4. **Calendar.** Add one line to `ol.semester-log` above the list:
   `<li><time datetime="2026-10-26">Oct 26</time> Pitch Review: Bring Your Team’s Idea</li>`. At the start
   of a semester, start the list over and set `data-from`, `data-to`, and the label on `figure.semester`.
5. Build and check, as above.

## Between semesters

With nothing in `upcoming`, three things in `site/site.json` speak for the club:

| Setting | Where it shows | Now (December 2026) | During a semester |
| --- | --- | --- | --- |
| `meetings.line` | Footer, Join | New meeting times for spring are coming soon | Mondays during the semester · 5:30 PM · Devlin 026 |
| `meetings.pending` | The "Soon" panel on Events | `title` and `text` | The same: it shows only while no event is listed |
| `index[0]` → `label`, `detail` | Index and Home, under Learn | Spring semester / New meeting times are coming soon | Workshops & speakers / Every meeting’s slides, recordings, and transcripts |

**When spring's times are set:** change `meetings.line` to the new day, time, and room, change the two
`index[0]` lines, add the first event, and build. The old values above are from fall 2026, so use spring's
own day and room.

The seven topics on Home's campus are the hidden `ul.topic-source` list in `public/index.html`. Keep them short.

The portfolio updates itself. After the club adds or exits a position, run
`node scripts/build-site.mjs --refresh-snapshot`, so the figures that paint first match, and add any new
ticker to `TICKERS` in `api/_lib/book-source.js`.

## Before you push

- The date, weekday, time, and room match what the room booking says.
- "Add to Google Calendar" opens with the right details.
- The card reads well on a phone.
- Materials links open in a signed-out window.
