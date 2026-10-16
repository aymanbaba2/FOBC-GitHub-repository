# Deploy FOBC to Cloudflare Pages

`public/` is both the editable source and the complete upload folder.
No build command, Node.js installation, dependency installation, or packaging
step is needed for manual upload.

## 1. Check the public folder

Preview with `node scripts/serve.mjs` (clean URLs, like production). Edit files directly
inside `public/`; Home is `public/index.html`. After editing `site/site.json` or any CSS/JS,
run `node scripts/build-site.mjs`, then `node scripts/check-site.mjs`.

`sheet/`, `docs/`, and `club-materials/` are outside the website and must stay out
of the upload. **Do not deploy the repository root.**

## 2. Choose your deployment method

### Direct Upload — quickest from this computer

1. Log into Cloudflare and open **Workers & Pages**.
2. For a new project, choose **Create application → Pages → Upload assets**.
   For an existing Direct Upload project, open it and create a new deployment.
3. Select the `public/` folder. Its contents must be at the deployment
   root: `index.html`, `assets/`, and the remaining public files.
4. Deploy and test the supplied `pages.dev` URL before attaching your domain.

Direct Upload does not automatically deploy Git changes. A Direct Upload project
cannot later be switched to Git integration; that requires a new project.
See [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/).

### Git integration — automatic deployments after pushes

No Git remote was configured in this checkout when these instructions were
prepared. Create/select your actual GitHub or GitLab repository, add its remote,
and commit/push the intended website files. Review changes before committing;
do not indiscriminately add club drafts or confidential materials.

For this initialized Git repository, the following stages the website moves,
documentation, and tracked changes for review. Replace `YOUR_REPOSITORY_URL` with the real URL
from GitHub or GitLab; add the remote only if `git remote -v` is still empty.

```sh
git add -u
git add -- public docs README.md .gitignore
git diff --cached
git commit -m "Make approved FOBC site canonical"
git remote add origin YOUR_REPOSITORY_URL
git push -u origin HEAD
```

The first command also stages tracked-file removals caused by organizing the
site. It may include pre-existing edits to tracked files such as `sheet/Code.gs`.
Review every staged change and use `git restore --staged -- PATH` to unstage
anything you do not intend to include. This does not discard working files.
Do not commit until the staged review contains only intended changes.

Connect that repository in Cloudflare Pages and use:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Root directory | Leave blank (repository root) |
| Build command | `exit 0` |
| Build output directory | `public` |
| Production branch | The branch you intentionally publish from |
| Environment variables | None required |

The current local branch at setup time was `cursor/fobc-static-site`. Select that
only if it is the branch you pushed and want to publish; do not assume `main`.
For an existing Git-connected Pages project, update its build settings to the
values above. Do not leave an older output-directory setting in place.

Use branch/PR previews to review changes before production. See
[Cloudflare Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/)
and [static HTML build settings](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/).

## 3. Check the deployed site

- `/` serves Home; `/home/` redirects to `/`; Home navigation works from every page.
- `/events` and `/events.html#materials` work, including tab changes and slides.
- Fonts, FOBC artwork, speaker/team imagery, and alumni marks load.
- Check Home at desktop and phone widths; test scrolling and reduced motion.
- Verify Luma, Google Calendar, Telegram, and Slides destinations.
- Confirm an unknown URL displays the 404 page.
- Verify private paths such as `/sheet/Code.gs` and `/email/fall-kickoff-rsvp.html`
  return 404, not source documents.
- Test form validation; use only an authorized real registration to test the
  live Sheet, then verify the intended destination. Do not blast test submissions.
- Check production load performance on a throttled mobile connection.

Cloudflare provides extensionless HTML routes. `_redirects` maps the old `/home/` URLs
to `/`; `404.html` prevents a catch-all single-page-app fallback.
No Worker, Pages Function, API key, or server is needed for the website.

## 4. Connect the domain

After the `pages.dev` deployment passes checks, open the Pages project's
**Custom domains** and add `bcfintech.org`, following Cloudflare's DNS instructions.
If the domain is already connected to your existing project, update that project
instead of creating a competing DNS record. Review any existing redirect rules
if the domain behaves differently from `pages.dev`.

See [Cloudflare custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).
Domain and DNS changes must be performed in your Cloudflare account; this repo
does not make them automatically.

## 5. Updates and rollback

Edit files inside `public/`, follow [EVENT_GUIDE.md](EVENT_GUIDE.md), and deploy.
For Git integration, push to the selected branch after review. For Direct Upload,
upload the same `public/` folder again. No rebuild or second copy is involved.

If a production release has a problem, use the Pages deployment history to roll
back to a known working production deployment, then correct the source before
deploying again. See [Cloudflare rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/).

Apps Script is separate: changing `sheet/Code.gs` in Git does not change the live
backend. Deploy its new version through Google Apps Script when intentionally
changing routes. Existing website endpoint URLs are already configured.
