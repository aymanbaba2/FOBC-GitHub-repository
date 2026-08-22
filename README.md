# Fintech of Boston College

Static site for [Fintech of Boston College](index.html) (FOBC). Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Join form

Responses live in a **private Google Sheet** owned by the club Gmail. The website can append a row; it cannot read the sheet. A copy of each submission is also emailed to that same account (or `CLUB_INBOX` in `sheet/Code.gs`).

1. Create a Google Sheet while signed into the club email. **Share → Restricted.** Do not use “Anyone with the link.”
2. **Extensions → Apps Script**. Replace the default file with [`sheet/Code.gs`](sheet/Code.gs). Optionally set `CLUB_INBOX`. Save.
3. **Deploy → New deployment → Web app**. Execute as *Me*. Who has access: *Anyone* (needed so the public form can POST; this is not sheet view access). Authorize mail and spreadsheet scopes.
4. Copy the web app URL into [`join.js`](join.js) as `SHEETS_WEBAPP_URL`.

Do not publish the spreadsheet URL on the site. Do not use Web3Forms or Formsubmit if you want the data only in Google under your account.

Until the web app URL is set, the form validates and explains that the sheet is not connected.

Columns: Timestamp, Name, Email, Year, Major, Heard about, Full-time undergrad, Investment Committee (`yes`/`no`), Mailing list (`yes`/`no`).

## Replace later

- Head of Education and Head of Marketing names and photographs on `team.html`

Hero photograph is the supplied autumn aerial of Gasson Hall, compressed to `assets/hero/gasson.webp`. The tab icon is `assets/brand/logo.svg`.
