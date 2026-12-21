# Megan's site editor (/admin)

Megan signs in at `yoursite/admin` with one password, edits a section, presses Publish and
sees the change on the site about a minute later. A save writes `content/<section>.json` (and any
new photos to `assets/img/uploads/`) to GitHub as one commit on the live branch, and Vercel rebuilds the site.

This file is for Rémi. It is not published on the site.

## Set up once (GitHub and Vercel)

1. **Make a GitHub token.** GitHub, Settings, Developer settings, Personal access tokens,
   Fine-grained tokens, Generate new token.
   - Repository access: only `remiiiiiiiiiiii/meg-website`.
   - Permissions: Repository permissions, Contents: Read and write. Nothing else.
   - Expiration: pick the longest allowed and put the date in your calendar. When it runs out the admin says
     "GitHub refused the connection" and you make a new token and replace `GITHUB_TOKEN`.
2. **Add these in Vercel**, project Settings, Environment Variables (Production), then redeploy once:

   | Name | Value |
   | --- | --- |
   | `ADMIN_PASSWORD` | the password Megan types. Long (a few random words) is best |
   | `ADMIN_SECRET` | any long random text, for example the output of `openssl rand -hex 32` |
   | `GITHUB_TOKEN` | the token from step 1 |
   | `GITHUB_REPO` | `remiiiiiiiiiiii/meg-website` |
   | `GITHUB_BRANCH` | `main` |

   If one is missing, the admin says which one in plain words.

## Change Megan's password

Change `ADMIN_PASSWORD` in Vercel and redeploy. To also sign out everyone who is already signed in, change
`ADMIN_SECRET` too (without an `ADMIN_SECRET` the sign-in cookies are tied to the password, so changing the password signs everyone out anyway).

## How long a sign-in lasts

A sign-in lasts at most 7 days, and ends after 24 hours without using the editor (each use moves that limit on).
Both limits are written into the signed cookie, so there is no database. That also means Sign out only removes the
cookie from that browser: a copy of the cookie keeps working until one of the two limits runs out. To cancel every
sign-in at once, change `ADMIN_SECRET` in Vercel and redeploy. The limits are `SESSION_SECONDS` and `IDLE_SECONDS`
in `api/_lib/auth.js`. Cookies from before this change (30 days) are refused, so Megan signs in once more after it deploys.

After 8 wrong passwords in 15 minutes, sign-in pauses for the rest of that window. The count is per browser for a
browser that has signed in here before (a signed `meg_device` cookie, which gives no access by itself) and per
address for every other one. So someone guessing on the same school or café Wi-Fi does not lock Megan out of her own
phone or laptop, and a guesser still gets only 8 tries per address. Each Vercel instance counts on its own.
The counters are trimmed by age (finished windows first, then counters below 8), never all at once, so wrong tries
from many addresses cannot lift a lockout that is still running.

## Which day is "today"

The site's reference time zone is Hong Kong (`Asia/Hong_Kong`, where Megan lives), set as `SITE_ZONE` in
`admin/rules.js`. A concert counts as coming up until the end of its date in Hong Kong, the same in three places: the
admin's Coming up and Already happened lists, the build (which leaves past concerts out of the HTML) and
`assets/js/main.js` (which hides concerts that passed since the build, for visitors in any zone). Concerts are compared
by date only, not by start time. To change the zone, change `SITE_ZONE` and the zone written in `assets/js/main.js`.
The build versions every stylesheet and script link by a hash of the file, so browsers fetch the new file.

## Try it on your computer

```
ADMIN_PASSWORD=$(openssl rand -hex 12) node scripts/dev.mjs
```

Open http://localhost:3000/admin. Saves go to the local `content/` and `assets/img/uploads/` files
(`CONTENT_BACKEND=fs`, set by the script), then the site is rebuilt. Undo test edits with `git checkout content assets`.
The dev server sends the same headers as `vercel.json` (the Content-Security-Policy included), so CSP problems show in
the browser console here too. It listens on this computer only (127.0.0.1); to try the site on a phone on the same
Wi-Fi, start it with `HOST=0.0.0.0` and stop it afterwards. It serves only `dist/` and the editor's web files in
`admin/`, never other files of the repo.
Tests: `npm test`.

## How it works

- `api/login`, `api/logout`, `api/content` (read or save one section), `api/upload` (one photo).
- The forms come from `content/schema.json`, so a field added there appears in the editor with no change here.
- A save is rejected if it does not match the schema. The rules (real dates and times, lengths, which links work,
  no raw HTML in Markdown) are in `admin/rules.js`, which the admin, the API and the build all use, so the admin
  points at a problem before anything is sent. The API also refuses a new photo, video or audio path that is not in
  the repo (paths already saved stay allowed, for audio clips listed before their files arrive).
- If someone else changed the same section since Megan opened it, the save is refused, her edits stay in the form,
  and a "Reload this section" button shows the saved version once she confirms.
- If her sign-in runs out while she edits, the sign-in form appears and, after signing in, she is back in the same
  section with her edits.
- Markdown fields never reach the site as raw HTML: the build shows HTML in the text as text, escapes all other
  text too, and keeps only the links `isLink()` in `admin/rules.js` accepts (http, https, mailto, tel, a page of
  this site, `#part`, a file under `assets/`). The admin preview uses the same link rule.
- The check before saving reads Markdown with marked, the parser the build uses, from the same file:
  `admin/vendor/marked.esm.js`. It is a copy of `node_modules/marked/lib/marked.esm.js` (the browser cannot load
  `node_modules`). After updating marked, run `npm run vendor`; a test fails until the two match.
- After Publish the editor waits until `/version.json` names the new commit, or names a commit made after it
  (`committed` in version.json later than the `committed` date the API returns for the save, both commit dates),
  then says "Live on the site". So a newer commit on `main` (Rémi merging something) also counts, and a build of
  an older commit that finishes after her save does not. The build reads `committed` with `git log -1` (Vercel's
  shallow clone has the commit it builds), or asks the GitHub API about `VERCEL_GIT_COMMIT_SHA` when git cannot
  say (`scripts/commit-date.mjs`). If neither works, version.json has no `committed` and only the exact commit counts.
- `/admin` has a Content-Security-Policy in `vercel.json`: scripts and requests only to the site itself, styles from
  the site, Fontshare and Google Fonts, fonts from their two file hosts, images from the site, `https:` and `blob:`.
  If the admin ever loads something from a new place (another font service, say), add it there or it will be blocked.
- Photos are shrunk in the browser (2400 px longest side, JPEG 0.85) and must be JPEG, PNG or WebP under 4 MB.
- On every build, `scripts/images.mjs` (sharp) makes WebP copies of each photo the pages use, uploads included, at
  480, 800, 1200, 1600 and 2400 px wide (never wider than the photo), and the pages list them in `srcset`. Each copy's
  name has a hash of the photo's bytes, so a replaced photo is never served from an old cache. The original file stays
  on the site and is what the admin previews show. If sharp cannot load, the build warns and the pages use the originals.
- `tokens.css` and `base.css` here are this admin's own copy of the Hallmark Atelier tokens. It does not use the public CSS.
- Audio and video files cannot be uploaded in the admin (they are too large for the 4.5 MB limit of a Vercel function). Add them to the repo and give Megan the path.

## Security

### Headers (vercel.json, also sent by `scripts/dev.mjs`)

| Route | Headers |
| --- | --- |
| every route (`/(.*)`) | `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `Permissions-Policy` turning off camera, microphone, geolocation, payment and usb |
| public pages, assets and api (`/((?!admin).*)`) | the public `Content-Security-Policy` below, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` |
| `/admin` (`/admin(.*)`) | its own stricter policy (above), `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `nosniff`, `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-cache` |

No two rules that match the same path set the same header (a test checks it). HSTS has no `preload`: adding a
domain to the browsers' preload list is hard to undo, so that is a decision for after the domain move.

### What the public Content-Security-Policy allows

- Scripts: files from the site, plus one inline script by its hash (`BOOT` in `src/templates/layout.mjs`, which adds
  the `js` and `js-motion` classes before first paint). Never `unsafe-inline` or `eval`.
- Styles: the site, Fontshare (`api.fontshare.com`) and Google Fonts (`fonts.googleapis.com`). Font files:
  `cdn.fontshare.com` and `fonts.gstatic.com`. These stylesheets change without notice, so they cannot carry an
  integrity (SRI) hash; the policy limits what they can load instead.
- Images: the site, `data:` (the paper-noise textures in `styles.css`), YouTube thumbnails (`img.youtube.com`) and
  Spotify covers (`*.spotifycdn.com`).
- Audio and video files: the site only. Frames: the YouTube player (`www.youtube-nocookie.com`) only.
- Requests (`connect-src`) and form posts (`form-action`): the site only. The contact form opens the visitor's
  email app while `form_endpoint` is empty.
- Nothing may frame the site (`frame-ancestors 'none'`), `<base>` may only point at the site, no plugins
  (`object-src 'none'`), and `http:` subresources are upgraded to `https:`.

The video list on `/video` is a JSON data block (`<script type="application/json" id="meg-videos">`), which the
browser never runs, so Megan's edits never change the policy. The build stops (`scripts/csp.mjs`) when a page has
an inline script whose hash is not in `vercel.json`, and names the hash, so a policy that would break the site
never deploys. It also warns when the content uses a cover host or form service the policy blocks.

### Adding a new embed, image host or form service

1. Find the host it loads from (the browser console on `node scripts/dev.mjs` names anything blocked).
2. Add it to the right directive of the `/((?!admin).*)` rule in `vercel.json`: an iframe player to `frame-src`
   (Spotify's player would be `https://open.spotify.com`), pictures to `img-src`, a form service such as Formspree
   to both `connect-src` and `form-action` (for example `https://formspree.io`). Use the exact `https://` host,
   never `*` or `https:`.
3. If it is a new inline script, prefer a file in `assets/js/`. If it must be inline, add its `'sha256-...'` (the
   build prints it) to `script-src`.
4. Update the expected lists in `tests/csp-public.test.js`, run `npm test`, and load the page on the dev server with
   the console open: it should show no "Content Security Policy" errors.

### Other protections (audit of 21 Dec 2026)

- Every `/api` route but `GET /api/login` (which only says signed in or not) refuses a request without a valid,
  unexpired session cookie, and every request that changes something needs the `x-requested-with: meg-admin` header
  and, when the browser sends one, an `Origin` of this site. `tests/security.test.js` runs the matrix.
- Section names, upload names and file paths in content can never leave `content/` or `assets/`: section names must
  be keys of the schema, upload names are rebuilt from letters and digits plus a random suffix, and content paths with
  `..`, `//`, `\`, `%2e` or a leading `/` are refused by the api.
- Uploads must be a real JPEG, PNG or WebP (first and last bytes checked), at most 4 MB. SVG, HTML and GIF are refused.
  The site sends `X-Content-Type-Options: nosniff`, so a served photo is never read as a page.
- Link fields accept only `http(s)`, `mailto:`, `tel:`, a page of this site, `#part` or a file under `assets/`, in the
  admin, in the api (`api/content.js` runs the same `admin/rules.js` check before saving) and in the build.
- The build publishes no hidden files (`.DS_Store`) or notes (`*.md`) from `assets/`, and writes `robots.txt`
  (everything public, not `/admin` or `/api/`). `.env` files are ignored by git.
- The GitHub token is only used for `api.github.com/repos/<GITHUB_REPO>` contents and git data calls, so Contents:
  read and write on that one repository is all it needs. It never reaches the browser and is never logged.

### When sterlingflute.com moves off Wix

In the domain's DNS, after pointing it at Vercel, delete every record that still points at Wix or at a service the
site no longer uses (old `CNAME`s such as `www` to Wix, any record whose target ends in `wixdns.net`, verification
or parking records for services that are gone). A `CNAME` left pointing at a service where the account is closed can
be claimed by someone else, who then serves their pages on a sterlingflute.com address. Keep the mail records (`MX`,
SPF, DKIM, DMARC) if email at the domain stays where it is.

