# Website for [Richard Frick](https://rifri-typo.ch): Swiss Graphic Designer

## Requirements

- PHP >= 8.2
- [Composer](https://getcomposer.org/)
- [Node.js](https://nodejs.org/) (for asset building)
- Kirby CMS 5
- Swiper JS (bundled from npm into `main/assets/vendor/`)

## Local setup

```bash
git clone <repository-url>
cd richard-frick

composer install
npm install
npm run build
```

Sync content images from the server or backup (see [Content](#content) below).

### Local development

**DDEV** (recommended):

```bash
ddev start
ddev npx gulp watch
```

**PHP built-in server:**

```bash
composer start
```

**Gulp** (SCSS/JS watch + BrowserSync):

```bash
npx gulp watch
```

## Content

Kirby content is split between git and the server:

| In git | Not in git |
|---|---|
| `.txt` metadata (titles, captions, shop data, UUIDs) | Images in `content/` (jpg, png, …) |

This keeps the repository small while still versioning CMS text. A fresh clone has page structure and copy, but not photos — sync media separately:

```bash
rsync -avz user@server:/path/to/content/ ./content/ --exclude='*.txt'
```

Day to day:

- Edit text in the Kirby Panel → commit changed `.txt` files
- Upload new images in the Panel → sync images to the server separately

## Repository structure

Tracked in git:

- `site/` — templates, blueprints, snippets, config
- `main/assets/` — SCSS/JS sources and compiled assets
- `content/**/*.txt` — Kirby content metadata

Installed via Composer (not in git):

- `kirby/` — Kirby CMS
- `vendor/` — PHP dependencies
- `site/plugins/` — Kirby plugins (e.g. fingerprint)

Installed via npm (not in git):

- `node_modules/`

Build output (not in git):

- `dist/` — FTP-ready deploy bundle (`npm run dist`)
- `main/assets/**/*.min.css`, `main/assets/**/*.min.js`

## Build

```bash
npm run build        # compile assets into main/assets/
npx gulp vendor      # copy Swiper from node_modules
npx gulp sass        # compile SCSS
npx gulp scripts     # bundle JS
npx gulp watch       # dev watch + live reload
npm run dist         # production deploy bundle in dist/
```

## Deployment

### FTP (recommended)

Build a self-contained bundle locally, then upload everything inside `dist/`:

```bash
composer install     # ensure PHP deps are available locally
npm install
npm run dist
```

Upload the contents of `dist/` to the server document root via FTP. The bundle includes:

- Kirby core and PHP dependencies (`kirby/`, `vendor/`, `site/plugins/`)
- Site code (`site/templates`, `site/snippets`, `site/config`, …)
- Production assets (`main/assets/` — purged CSS, minified JS, vendor, images)
- Root files (`index.php`, `.htaccess`, `robots.txt`, `favicon/`)

It does **not** include:

- `content/` — stays on the server
- `site/accounts/` — server keeps its own Panel users
- `site/cache/`, `site/sessions/` — runtime data only
- SCSS/JS sources or `node_modules/`

After upload, the existing `content/` folder on the server is untouched.

### Server with git + Composer

If deploying via git on the server instead of FTP:

```bash
composer install --no-dev
npm install
npm run dist
```

Ensure `content/` images are present on the server (they are not deployed via git).

## Project Notes

One more web project based on the design of [KUBA Creative Services](https://kuba.studio).

## Credits

Webdesign and Concept: Alan Romano, [KUBA Creative Services](https://kuba.studio)
