# Rebuild plan (December 2026)

Lead session decisions for the full redesign of Megan Sterling's site and the new admin.
Every session that works on this repo reads this file first.

## Goal

1. A new public site, designed with the Hallmark skill, theme **Atelier** (limewash paper,
   deep umber ink, Sentient light heads over Hanken Grotesk, hairlines, matted prints in warm
   daylight, one cool slate signal; it fits the album name *Silver Skies*). Light, warm,
   artistic, never corporate or sales-like (see `PRODUCT.md`, which still holds).
2. An admin page at `/admin` where Megan edits everything herself with one password and no
   GitHub account: concerts, images (hero, gallery, portraits), page text, press quotes,
   recordings, videos, contact details.

`DESIGN.md` describes the old look and is replaced by a new one written by the site session.

## Architecture

- **Content lives in `content/*.json`** (one file per collection, schema in `content/SCHEMA.md`).
  Long text is Markdown inside JSON strings. Nothing on a public page is hard-coded copy.
- **Static build.** `node scripts/build.mjs` renders `src/templates/` with `content/` into
  `dist/` (plain HTML, content visible without JavaScript). Vercel runs it on every push
  (`vercel.json`: `buildCommand`, `outputDirectory: dist`). Keep dependencies tiny
  (`marked` for Markdown is fine; no framework).
- **The build also writes `dist/version.json`** with the commit SHA (`VERCEL_GIT_COMMIT_SHA`)
  and build time, so the admin can tell when a save is live.
- **Concerts**: the build splits upcoming and past by date; a small script on the page re-checks
  against today's date so a concert never shows as upcoming after it happened.
- **Admin** is a static page `/admin` plus Vercel functions in `api/`:
  - `api/login` checks `ADMIN_PASSWORD` (timing-safe) and sets an HttpOnly, Secure,
    SameSite=Strict cookie signed with HMAC (secret: `ADMIN_SECRET`, fall back to a hash of
    `ADMIN_PASSWORD`), 30-day expiry. `api/logout` clears it.
  - `api/content` GET reads a collection; PUT validates it against the schema (allowlisted
    file names only) and commits it to GitHub.
  - Images: the browser resizes to at most 2400 px on the long edge (JPEG about 0.85) before
    upload; the server commits them to `assets/img/uploads/`. A save that adds images and JSON
    lands as **one commit** (Git Data API: blobs, tree, commit, ref update).
  - Env vars: `ADMIN_PASSWORD`, `ADMIN_SECRET`, `GITHUB_TOKEN` (fine-grained, Contents
    read/write on this repo only), `GITHUB_REPO` (`remiiiiiiiiiiii/meg-website`),
    `GITHUB_BRANCH` (`main`). If any is missing the admin says plainly what is not set up yet.
  - Local testing: `CONTENT_BACKEND=fs` makes the API write to the local files instead of
    GitHub; `node scripts/dev.mjs` serves `dist/` plus the API on localhost.
- **The old Sveltia CMS** (`admin/config.yml`, `api/auth.js`) is removed by the admin session.
- **Images**: originals over 1 MB are resized in the repo (`sips`), the 20 MB `meg hero.jpg`
  included. Filenames without spaces.

## Sessions

| Phase | Who | Branch | Output |
| --- | --- | --- | --- |
| 1 | lead's agent | `rebuild/content` | `content/*.json`, `content/SCHEMA.md`, build skeleton, resized images |
| 2a | site session | `rebuild/site` | new design system and every public page |
| 2b | admin session | `rebuild/admin` | `/admin`, `api/*`, local dev server |
| 3 | lead | `main` | merge, review, deploy, live check |

Rules for every session: never invent a fact, quote, concert, metric or logo (Hallmark Floor 8).
Keep every existing fact, link and streaming URL. Commit on your own branch only; the lead merges.
