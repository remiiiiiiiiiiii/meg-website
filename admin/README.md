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
Sign-ins last 30 days.

## Try it on your computer

```
ADMIN_PASSWORD=anything-you-like node scripts/dev.mjs
```

Open http://localhost:3000/admin. Saves go to the local `content/` and `assets/img/uploads/` files
(`CONTENT_BACKEND=fs`, set by the script), then the site is rebuilt. Undo test edits with `git checkout content assets`.
Tests: `npm test`.

## How it works

- `api/login`, `api/logout`, `api/content` (read or save one section), `api/upload` (one photo).
- The forms come from `content/schema.json`, so a field added there appears in the editor with no change here.
- A save is rejected if it does not match the schema. If someone else changed the same section since Megan opened it,
  she is asked to reload instead of overwriting it.
- After Publish the editor waits until `/version.json` shows the new commit, then says "Live on the site".
- Photos are shrunk in the browser (2400 px longest side, JPEG 0.85) and must be JPEG, PNG or WebP under 4 MB.
- `tokens.css` and `base.css` here are this admin's own copy of the Hallmark Atelier tokens. It does not use the public CSS.
- Audio and video files cannot be uploaded in the admin (they are too large for the 4.5 MB limit of a Vercel function). Add them to the repo and give Megan the path.
