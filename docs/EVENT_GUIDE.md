# Publishing an FOBC event

Use this guide when adding, changing, or finishing an event. This site is static:
edit the HTML, preview it, and publish the folder. No generator or build is required.

The only website directory is `public/`. Website filenames and asset paths in
this guide are relative to that folder; for example, `events.html` means
`public/events.html`. HTML link destinations in the templates should remain
relative as shown. The backend is separate at the repository's `sheet/Code.gs`.

### Link icon convention

For a link with a directional cue, wrap its text in `span.link-label` and use
an inline `svg.link-icon`. Icons are decorative, 18px, and use the shared stroke
style. Use the right-arrow path for internal links and the up-right path for
external sites; never paste a Unicode arrow or emoji.

```html
<a class="text-link" href="events.html"><span class="link-label">Events &amp; materials</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
<a class="text-link" href="REPLACE_EXTERNAL_URL" target="_blank" rel="noopener noreferrer"><span class="link-label">REPLACE_LINK_LABEL</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a>
```

**Events is the complete upcoming list. Home highlights only the earliest
confirmed upcoming event. Materials contains resources from completed meetings.**

### Current publishing state (October 13, 2026)

- **Thursday, October 15, 5:30–6:30 PM ET: "AI and Blockchain: Markets, Overlap, and
  Careers"** (FOBC general meeting) is the one upcoming event, on Events
  (`#event-ai-blockchain-2026-10-15`, form `#ai-blockchain-rsvp`) and in Home's Learn column.
  **The room is pending:** when it is booked, replace "Room pending" in `events.html`, the
  calendar `location` in both Google Calendar URLs.
- Its form sends `data-source` = the Vishal Karir route (so the current deployment files it in
  the **Vishal Karir RSVP** tab; tell meetings apart by timestamp) **and** `data-event`.
  Once the updated `sheet/Code.gs` is deployed, every form with `data-event` files into its own
  tab named after the event, with no further code changes.
- October 5's **LLMs on Your Mac** slides remain the newest Materials entry.

## 1. Collect the information

| Required field | What to provide |
| --- | --- |
| Title | Official event name; use the same wording on Home and Events |
| Type | Speaker conversation, workshop, pitch session, or another accurate format |
| Date | Weekday, month, day, and year; ISO date for the HTML `datetime` attribute |
| Time | Start, end, and timezone, normally `America/New_York` |
| Attendance | In person, virtual, or hybrid |
| Location | Building and room for in-person events; access instructions for virtual events |
| Speaker/host | Correct name, role, organization, and approved attribution |
| Description | Two brief sentences for Events; one shorter sentence for Home |
| Registration | Owner (FOBC or external organizer) and working RSVP destination |
| Calendar | Matching title, start/end, timezone, location, and description |
| Visual | Speaker portrait, partner mark, or the typographic fallback below |
| Event ID | Unique fragment such as `event-solana-2026-09-17` |

Only call an event “confirmed” when its date, time, and attendance details are
ready to publish. If a room is still pending, explicitly say “Room pending” in
both locations; do not invent an address. Virtual events should explain how
registrants receive their meeting link.

Describe sponsorship, partnerships, incentives, or payments only as approved.
Do not infer sponsorship from the use of a logo.

### Images

- Put local images in `assets/events/` with descriptive filenames. Compress
  photographs to WebP; use an existing SVG partner mark where possible.
- A speaker portrait uses `program-visual is-portrait`. The frame crops to 4:5;
  it never stretches the photograph. Check the face is not cut off.
- A partner mark uses `program-visual`. Keep the original width/height ratio;
  leave clear space around the mark.
- Supply meaningful alt text, such as the speaker’s name or “Solana.”
- Without an image, use `program-visual is-type`. Its FOBC lettering is
  decorative and hidden from screen readers because the event title already
  identifies the content.

## 2. Add the event to Events

In `events.html`, find `#upcoming-panel`, then its `ol.program-list`.
Insert one `li.program-entry` in ascending date/time order. Do not duplicate the
tab buttons, panel headings, or “More dates soon” message.

Replace **every** `REPLACE_...` value in these templates before publishing.
Do not add manual line breaks to event titles: let the layout wrap them.
The descriptive format label belongs in the speaker/host line.

### Speaker conversation

```html
<li class="program-entry" id="event-REPLACE_UNIQUE_ID">
  <time class="program-date" datetime="REPLACE_YYYY-MM-DD">
    <span>REPLACE_MONTH</span><strong>REPLACE_DAY</strong><span>REPLACE_WEEKDAY</span>
  </time>
  <article class="program-details">
    <div class="program-title">
      <h3>REPLACE_EVENT_TITLE</h3>
      <figure class="program-visual is-portrait">
        <img src="assets/events/REPLACE_PORTRAIT.webp"
             alt="REPLACE_SPEAKER_NAME" width="480" height="600" loading="lazy">
      </figure>
    </div>
    <p class="program-role">Speaker conversation · REPLACE_NAME, REPLACE_ROLE at REPLACE_ORGANIZATION</p>
    <p>REPLACE_TWO_SENTENCE_DESCRIPTION</p>
    <p class="program-location">REPLACE_START–REPLACE_END PM ET · REPLACE_BUILDING · REPLACE_ROOM</p>
    <div class="program-actions">
      <a class="btn btn-primary" href="REPLACE_RSVP_URL"><span class="link-label">RSVP for this event</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
      <a class="text-link" href="REPLACE_CALENDAR_URL"
         target="_blank" rel="noopener noreferrer"><span class="link-label">Add to Google Calendar</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a>
    </div>
  </article>
</li>
```

For an external RSVP URL, add `target="_blank" rel="noopener noreferrer"`.
For a FOBC RSVP form, replace the RSVP link with the form described in step 3
only after its backend routing is ready.

### Partner workshop

```html
<li class="program-entry" id="event-REPLACE_UNIQUE_ID">
  <time class="program-date" datetime="REPLACE_YYYY-MM-DD">
    <span>REPLACE_MONTH</span><strong>REPLACE_DAY</strong><span>REPLACE_WEEKDAY</span>
  </time>
  <article class="program-details">
    <div class="program-title">
      <h3>REPLACE_EVENT_TITLE</h3>
      <figure class="program-visual">
        <img src="assets/events/REPLACE_MARK.svg"
             alt="REPLACE_ORGANIZATION" width="REPLACE_WIDTH" height="REPLACE_HEIGHT">
      </figure>
    </div>
    <p class="program-role">Workshop · REPLACE_APPROVED_HOST_ATTRIBUTION</p>
    <p>REPLACE_TWO_SENTENCE_DESCRIPTION</p>
    <p class="program-location">REPLACE_START–REPLACE_END PM ET · REPLACE_BUILDING · REPLACE_ROOM</p>
    <div class="program-actions">
      <a class="btn btn-primary" href="REPLACE_PARTNER_RSVP_URL"
         target="_blank" rel="noopener noreferrer"><span class="link-label">RSVP on REPLACE_PLATFORM</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a>
      <a class="text-link" href="REPLACE_CALENDAR_URL"
         target="_blank" rel="noopener noreferrer"><span class="link-label">Add to Google Calendar</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a>
    </div>
    <p class="event-note">Registration and updates are managed by REPLACE_REGISTRATION_OWNER.</p>
  </article>
</li>
```

Without photography or a partner mark, replace the entire figure with:

```html
<figure class="program-visual is-type" aria-hidden="true"><span>FOBC</span></figure>
```

## 3. Connect RSVP and Calendar

### External registration

Use the organizer’s actual event URL as the primary action. Solana uses
`https://luma.com/djbe7um0`. Do not display a second FOBC form for the same
partner event. Home must link to that same registration destination.

### FOBC registration into the club Sheet

The existing browser handler in `events.js` listens for
`.event-rsvp-form`. It posts `name`, `email`, and the form’s `data-source`
alongside the existing fixed payload fields. Preserve those names.

**A new source string does not automatically create a new event tab.**
The repository backend in `sheet/Code.gs` currently recognizes these prefixes:

| Source prefix | Sheet tab |
| --- | --- |
| `Event RSVP — Kevin Johnson, Coinbase` | Kevin Johnson RSVP |
| `Event RSVP — Solana Across Campuses` | Solana Across Campuses RSVP |
| `Event RSVP — DeFi Yield Strategies` | DeFi Yield Strategies RSVP |
| `Event RSVP — Vishal Karir — September 24, 2026` (exact match) | Vishal Karir RSVP |

October 5 AI general meeting (and the October 1 pitch session): the organizer chose to reuse the existing Vishal
Karir RSVP route and tab without redeploying Apps Script. The visible event and
Google Calendar details now say “Getting Started with AI,” but every new
Sheet row is labeled “From Wall Street to Digital Assets: Vishal Karir, CFA —
September 24, 2026” by the backend. Use each row’s timestamp to identify
each meeting’s RSVPs. The same limitation applies to notification emails.
Correcting the row and email labels later requires an Apps Script update;
changing only `data-source` on the website would send responses to Join.

**Generic route (in `sheet/Code.gs`, live after the next deployment):** a form with
`data-event="Event title — Month Day, Year"` and a `data-source` starting with
`Event RSVP` is filed in a tab named after `data-event`. Until that deployment, keep a
known `data-source` (as the October 15 form does) so RSVPs are not lost.

An unrecognized source currently falls through to the Join sheet. Reusing an
old prefix for a different date also routes to the old event and its old name.
Solana’s legacy backend route exists, but its current public registration is Luma.

Before enabling a new FOBC form, the developer maintaining Apps Script must:

1. Assign a unique event-source prefix and an event-specific Sheet tab name.
2. Add that prefix to `doPost` routing, including the correct event name,
   event-row shape, and call to `eventRsvpSheet_(newTabName)`.
3. Preserve existing Join and event routes.
4. Update the actual Apps Script deployment: Manage deployments → edit →
   New version → Deploy. Editing the repository alone does not update it.
5. Confirm an authorized test reaches the intended tab. Until then, do not
   publish the form as working.

Website edits do not change the deployed backend.

Form markup after routing is confirmed:

```html
<form class="event-rsvp-form"
      data-source="REPLACE_EXACT_CONFIGURED_SOURCE"
      data-calendar-url="REPLACE_CALENDAR_URL">
  <div class="form-panel">
    <label>Full name <input name="name" autocomplete="name" required></label>
    <label>Email <input name="email" type="email" autocomplete="email" required></label>
    <button class="btn btn-primary span-2" type="submit">RSVP for this event</button>
    <p class="form-status span-2" role="status" aria-live="polite" hidden></p>
  </div>
</form>
```

Home should link to `events.html#event-REPLACE_UNIQUE_ID` for a club-run form.
The form’s calendar URL opens a ready-to-save Google Calendar event; the
attendee must save it. The website cannot silently create a calendar reminder.

### Google Calendar links

Use the existing pattern, replacing every event detail together:

```text
https://calendar.google.com/calendar/render?action=TEMPLATE
&text=URL_ENCODED_TITLE
&dates=YYYYMMDDTHHMMSS/YYYYMMDDTHHMMSS
&ctz=America/New_York
&details=URL_ENCODED_DESCRIPTION
&location=URL_ENCODED_LOCATION
```

Join those lines into one URL. Use 24-hour local start and end timestamps,
including the correct end date if the event crosses midnight. Do not append
`Z` to local times. Percent-encode each parameter value; in an HTML attribute
write separators as `&amp;`. Check the opened Calendar page displays the intended
date, time, and location. A changed room or rescheduled event requires updating
the visible copy, calendar URL, and registration service together.

## 4. Update the Home feature

If this is the earliest confirmed upcoming event, replace the entire
`#next-up` section in `home/index.html` using this structure. Keep this section directly
(Home no longer hosts a Next up card; see “Keep Home current” below.)
Keep `.next-event-inner` (with its `data-reveal` attribute) around all event
content, including its heading; it is the card surface. Edit the copy and links,
not its padding or styling.

```html
<section class="next-event" id="next-up" aria-labelledby="next-event-heading" tabindex="-1">
  <div class="next-event-inner">
  <h2 id="next-event-heading">Next up</h2>
  <div class="next-event-layout">
    <h3 class="next-event-title">REPLACE_EVENT_TITLE</h3>
    <div class="next-event-details">
      <p class="next-event-date"><time datetime="REPLACE_YYYY-MM-DD">REPLACE_WEEKDAY_MONTH_DAY</time></p>
      <p class="next-event-time">REPLACE_START–REPLACE_END PM ET</p>
      <p class="next-event-place">REPLACE_BUILDING · REPLACE_ROOM</p>
    </div>
    <div class="next-event-summary">
      <p>REPLACE_ONE_SENTENCE_DESCRIPTION</p>
      <p class="next-event-host">REPLACE_APPROVED_HOST_ATTRIBUTION</p>
    </div>
    <div class="next-event-actions">
      <a class="btn btn-light" href="REPLACE_RSVP_DESTINATION"><span class="link-label">REPLACE_RSVP_LABEL</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
      <a class="text-link" href="events.html"><span class="link-label">Events &amp; materials</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
    </div>
  </div>
  </div>
</section>
```

For external registration, add `target="_blank" rel="noopener noreferrer"`
to the RSVP link and use the external icon path `M6 18 18 6M6 6h12v12`.
Use the same title, date, timezone, time, location,
attribution, and RSVP owner on both pages. The Home description may be shorter,
but must not omit an important qualifier or promise something different.

Home has one featured event. Other confirmed events remain in Events.
There is no automatic date-based rollover: the publisher changes Home manually.

## 5. Finish a meeting and publish its materials

1. Remove the completed event from `#upcoming-panel .program-list`.
2. Promote the next confirmed event to Home.
3. Add available slides or links to `#materials-panel .materials-list`, newest
   meeting first. A completed event without materials does not need an archive entry.
4. Keep archived RSVP Sheet tabs and their data; removing a website entry is not
   permission to delete registrations.

### Drive storage and meeting entries

Use one Drive folder per meeting, named with a sortable date and title, for example
`2026-09-14 — Opening the semester with Coinbase`. Store the slides, recording
(MP3 audio or MP4 video), transcript, and any additional resources together.
The current September 14 folder is:
[September 14 meeting folder](https://drive.google.com/drive/folders/1i9VK3PDQ7uBPh_jaDCau57GVqRRawxge?usp=sharing).

Before publishing, confirm permission to share the speaker recording and transcript.
Set intended public resources to **Anyone with the link: Viewer**, then test each
link in a signed-out browser. Do not place private rosters, contact details, or
internal notes in a publicly shared meeting folder. The website does not change
Drive permissions, and connected-account access does not prove public access.

Adding files to an existing folder makes them available through its Open meeting
folder link. **New meeting folders and direct resource links do not automatically
appear on the site.** Copy the entry below into `public/events.html` under
`#materials-panel .materials-list`, newest first, replace every placeholder,
and deploy the updated `public/` folder. No API key, backend, or build is needed.

### Meeting-material entry

```html
    <li class="material-entry">
      <article class="material-details">
        <h3>REPLACE_MEETING_TITLE</h3>
        <p class="material-date"><time datetime="REPLACE_YYYY-MM-DD">REPLACE_FULL_DATE</time> · REPLACE_EVENT_TYPE</p>
        <p>REPLACE_BRIEF_DESCRIPTION</p>
        <ul class="material-resources" aria-label="REPLACE_MEETING_TITLE resources">
          <li><a class="material-resource" href="https://docs.google.com/presentation/d/REPLACE_DECK_ID/view?usp=sharing" target="_blank" rel="noopener noreferrer"><span class="link-label">View slides</span><span class="material-format">Slides</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a></li>
          <li><a class="material-resource" href="https://drive.google.com/file/d/REPLACE_RECORDING_ID/view?usp=sharing" target="_blank" rel="noopener noreferrer"><span class="link-label">Listen to the recording</span><span class="material-format">MP3</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a></li>
          <li><a class="material-resource" href="https://drive.google.com/file/d/REPLACE_TRANSCRIPT_ID/view?usp=sharing" target="_blank" rel="noopener noreferrer"><span class="link-label">Read the transcript</span><span class="material-format">DOCX</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a></li>
        </ul>
        <a class="text-link" href="https://drive.google.com/drive/folders/REPLACE_MEETING_FOLDER_ID?usp=sharing" target="_blank" rel="noopener noreferrer"><span class="link-label">Open meeting folder</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></a>
        <p class="event-note">Files open in Google Drive. If the preview is unavailable, use View slides above.</p>
      </article>
      <div class="material-preview">
        <iframe title="Preview of REPLACE_MEETING_TITLE slides" data-src="https://docs.google.com/presentation/d/REPLACE_DECK_ID/embed?start=false&amp;loop=false&amp;delayms=3000" loading="lazy" allowfullscreen></iframe>
        <noscript><p>Use View slides to open the presentation.</p></noscript>
      </div>
    </li>
```

Use `data-src`, not `src`. Desktop loads the preview when Materials is selected;
mobile waits until the student opens Preview slides. The disclosure is added
automatically from `.material-preview`; do not add a second iframe or button.
Use the same deck ID in the preview and View slides URL. Omit the preview wrapper
if there are no slides; add the `is-text` class to that entry.
Remove unavailable resource rows rather than showing dead links. For an MP4,
change “Listen to the recording” to “Watch the recording” and “MP3” to “MP4”.
Update the transcript format label if it is a PDF or Google Doc. Use Drive viewer
links for recordings and documents; do not embed or auto-download large media.
The folder link is the fallback for extra resources and preview failures.

### Keep Home current

Home and Events have one shared version of each event's markup across screen
sizes. Update the Home feature as above; do not create a separate mobile event.
The mobile date stamp is derived from `.next-event-date time[datetime]`; use a
complete `YYYY-MM-DD` date, and keep its visible date text synchronized.
The hero canvas and scroll reveals never depend on event content.

After adding meeting materials, update Home's **Learn** column by hand: in
`home/index.html`, the first `li.index-col` has a `p.index-detail` whose `<span>`
reads `Latest · Mon D, YYYY` and whose `<strong>` holds the meeting title. When an
event is confirmed, use `Next · Mon D` and the event title instead. Nothing else on
Home lists events; Events is the full program.

When a meeting's materials are published, also add it to the semester calendar at the
top of the Materials tab on Events: one `<li><time datetime="YYYY-MM-DD">Mon D</time> Title</li>` in
`ol.semester-log`. Set `data-from`/`data-to` on `figure.semester` each semester.

Navigation is the Index in `site.js`; there is no phone bottom bar to maintain.

Portfolio updates itself: `book.js` reads the composition from the DormDAO sheet
and prices from CoinGecko on every visit (see DESIGN.md, "Book data rules").
Nothing in the HTML needs editing when positions change. Once or twice a semester,
refresh the `#book-snapshot` JSON and the static table rows in Home so the
no-JS and offline fallback stays close to reality.

### No upcoming event

Keep the Home `#next-up` card, but use:

```html
<section class="next-event" id="next-up" aria-labelledby="next-event-heading" tabindex="-1">
  <div class="next-event-inner">
  <h2 id="next-event-heading">More dates soon.</h2>
  <p>Explore meeting materials and join the chat for the next announcement.</p>
  <div class="next-event-actions">
    <a class="btn btn-light" href="events.html#materials"><span class="link-label">Events &amp; materials</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
    <a class="text-link" href="chat.html"><span class="link-label">Join the Telegram chat</span><svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>
  </div>
  </div>
</section>
```

Remove RSVP, date/location, and calendar controls. Leave Events’ existing
“More dates soon” state and Materials tab available.

## 6. Preview and publish

- [ ] No `REPLACE_` tokens or duplicate event IDs remain.
- [ ] Events are chronological; Home highlights the first confirmed upcoming event.
- [ ] Both pages match on title, date, time, timezone, location, host, and registration.
- [ ] RSVP works; new FOBC routes have been configured and deployed explicitly.
- [ ] Calendar opens with the correct event details.
- [ ] Images load with the right crop and alt text.
- [ ] Check long titles at desktop, tablet, 390px, and 375px: no clipped text or overflow.
- [ ] Check the Home hero, price tape, and keyboard access to every action.
- [ ] Materials preview and full-deck link work while signed out.
- [ ] Review on a separate Cloudflare preview before production publication.

See [DEPLOYMENT.md](DEPLOYMENT.md) for Cloudflare settings. Publish `public/`
directly; never upload the entire repository with its backend code, club
materials, or local drafts. No packaging or build command is required.

### Topics on Home

The seven topics shown as tags on the campus in Home's scroll story come from the
hidden `ul.topic-source` list in chapter IV of `home/index.html`. Edit that list to
change them; keep it to seven short labels.
