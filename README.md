# Cambridge Cycling Club Website

Guide for maintaining and updating the Cambridge Cycling Club (CCC)
website.

This is a plain static website (HTML, CSS, and vanilla JavaScript) with **no
build step**. Everything served to visitors lives inside `public_html/`.

---

## How to Update the Website

### 1. Make your changes

All website files are in `public_html/`:

- **Pages**: `public_html/*.html` (e.g. `index.html`, `clubruns.html`,
  `timetrial.html`, `ttresults.html`, `membership.html`, `newsletter.html`,
  `who.html`).
- **Navigation bar**: `public_html/nav.html` is shared across pages and loaded
  client-side via `w3.js` (`w3-include-html="nav.html"`). Edit `nav.html` once
  to update the menu everywhere.
- **Stylesheets**: `public_html/camcc-modern.css`, `public_html/camcc.css`, and
  `public_html/menu.css`.
- **Documents & PDFs**: `public_html/documents/` organised by topic
  (`newsletters/`, `membership/`, `schedules/`, `timetrial/`, `clothing/`,
  `roledefs/`, `rules/`, `sundry/`). When adding a new newsletter, schedule, or
  form, place the file in the appropriate subfolder and link to it from the
  relevant HTML page.
- **Images**: `public_html/images/`.
- **Videos**: `public_html/videos/`. Note that `*.mp4` files are tracked with
  **Git LFS** (`.gitattributes`), so make sure `git-lfs` is installed if you
  are adding or modifying videos.
- **Blog posts**: The news/blog feed on `index.html` is pulled automatically in
  the browser from `https://cambridge-cycling-club.blogspot.com` via
  `public_html/blog-feed.js`. To publish a new blog post, post on Blogger
  rather than editing HTML here.

### 2. Preview locally

Because the navigation bar (`nav.html`) is loaded via JavaScript (`w3.js`),
opening `.html` files directly with `file://` will not load the menu. Serve
`public_html/` over a local HTTP server instead:

```bash
python3 -m http.server --directory public_html 8000
```

Then open `http://localhost:8000` in your browser.

### 3. Commit and push to `current`

The active branch is **`current`** (not `main` or `master`).

```bash
git add public_html/...
git commit -m "Describe your update"
git push origin current
```

### 4. Automatic deployment

Pushing changes under `public_html/**` to `current` automatically triggers the
**Deploy to web server via SSH** GitHub Actions workflow
(`.github/workflows/deploy-ssh.yml`), which mirrors `public_html/` to the live
web server using `rsync` over SSH.

> **Important:** The SSH workflow runs in `mirror` mode with `--delete`,
> meaning any file you delete from `public_html/` in git will also be deleted
> from the live server.

---

## Automated Checks & Workflows

All workflows are defined in `.github/workflows/`:

- **`deploy-ssh.yml`** — Triggers on push to `current` (`public_html/**`) or
  manual dispatch. Mirrors `public_html/` to the live web server using `rsync`
  over SSH. Manual runs can choose `mirror` (incremental checksum sync,
  skipping LFS `*.mp4` files) or `overwrite` (pulls LFS and re-uploads every
  file, deleting remote-only ones).
- **`deploy.yml`** — Manual only (`workflow_dispatch`). Deploys `public_html/`
  to GitHub Pages (copies `404.shtml` to `404.html` if needed and adds
  `.nojekyll`).
- **`site-check.yml`** — Triggers on push/PR to `current` (`public_html/**`),
  weekly on Mondays at 03:00 UTC, or manual dispatch. Runs `lychee` to check
  for broken internal/external links (fails on broken links) and
  `html-validate` (advisory, `continue-on-error: true`).
- **`lint-workflows.yml`** — Triggers on push/PR to `current`
  (`.github/workflows/**`). Lints GitHub Actions workflows with `actionlint`
  and `zizmor`.
- **`codeql-js.yml`** — Triggers on push/PR to `current` (`public_html/**`),
  weekly on Mondays at 02:30 UTC, or manual dispatch. Runs CodeQL security
  analysis on JavaScript.
- **`codeql-actions.yml`** — Triggers on push/PR to `current` (`.github/**`),
  weekly on Mondays at 02:30 UTC, or manual dispatch. Runs CodeQL security
  analysis on GitHub Actions.

### Link checker notes (`.lycheeignore`)

If `Check Links` fails on an external site that blocks automated bots (e.g.
returning `403 Forbidden`) even though the URL works in a normal browser, add a
regex for that domain to `.lycheeignore`.

---

## Repository Secrets (for SSH Deployment)

If you ever need to move hosting or rotate credentials, update these GitHub
repository secrets (**Settings → Secrets and variables → Actions**):

- `SSH_HOST` (required) — SSH server hostname
- `SSH_USER` (required) — SSH username
- `SSH_PRIVATE_KEY` (required) — SSH private key (OpenSSH format)
- `SSH_PORT` (optional) — defaults to `22`
- `SSH_KNOWN_HOSTS` (optional) — output of `ssh-keyscan` for strict host key verification (defaults to `accept-new` if unset)
