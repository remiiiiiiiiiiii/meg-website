# Content schema

Contract between the content files, the build (`scripts/build.mjs`) and the admin forms.
Generated from `content/schema.json` by `npm run schema`. Edit the JSON, then regenerate.
`scripts/validate-content.mjs` checks every file against the JSON before each build and before an admin save.

## Rules

- Every file in `content/` is one JSON object. Keys are plain English and flat where possible.
- **Required** means the build fails and the admin must refuse the save when it is empty or missing.
  Optional text fields are written as `""`, optional lists as `[]`.
- Text is stored as real characters (é, ’, &, →), never HTML entities. The build escapes it.
- **Markdown** fields hold paragraphs separated by a blank line. **Inline Markdown** fields are one line.
  Neither allows images. Raw HTML in Markdown is passed through, so only the owner should edit.
- Images are paths relative to the site root, for example `assets/img/gallery-04.jpg`. Filenames use
  hyphens, no spaces. Admin uploads go to `assets/img/uploads/`.
- Lists keep their order. The one exception is `concerts.concerts`, which the site sorts by date.
- Dates are `YYYY-MM-DD`. Times are `h:mm am/pm`.
- A page's search and sharing text lives in `site.pages.<page>`, not in the page's own file.
- Not in the model on purpose: button and form labels that belong to the layout (for example the contact form field labels, "Send message", "Skip to content"). They are in `src/templates/`.

## Value types

| Type | Stored as |
| --- | --- |
| `string` | one line of plain text |
| `text` | several lines of plain text |
| `markdown` | several paragraphs of Markdown |
| `inline-markdown` | one line of Markdown (links and italics only) |
| `date` | YYYY-MM-DD |
| `time` | h:mm am/pm |
| `link` | https:// address, mailto:, #, or a page of this site (contact.html) |
| `email` | email address |
| `image` | path under assets/img/ (uploads go to assets/img/uploads/) or, where allowRemote is true, an https:// address |
| `file` | path under assets/audio/ or assets/video/ |
| `select` | one value from options |
| `list` | ordered list of items, each with the fields listed |
| `object` | group of fields |
| `stringlist` | ordered list of plain strings |

## Form widgets

| Widget | Behaviour |
| --- | --- |
| `text` | single-line text input |
| `textarea` | multi-line plain text box |
| `markdown` | multi-line text box with a short Markdown hint (blank line = new paragraph, *italic*, **bold**, [link](url)) |
| `date` | date picker, stored as YYYY-MM-DD |
| `time` | time picker, stored as text like 7:30 pm |
| `url` | single-line text input that accepts https:// addresses and pages of this site |
| `email` | email input |
| `image` | image picker: shows the current image, upload replaces it (browser resizes to 2400 px, JPEG about 0.85, saved under assets/img/uploads/) |
| `file` | file picker for MP3 or MP4 (saved under assets/audio/ or assets/video/) |
| `select` | drop-down of the listed options |
| `list` | repeatable rows with add, delete and drag-to-reorder; each row shows the field named in "row label" |
| `group` | a titled box holding the nested fields |
| `tags` | list of short text rows, add / delete / reorder |

## Files

| File | Holds | Pages that use it |
| --- | --- | --- |
| [`site.json`](#sitejson) | Site-wide settings | every page (header, footer, search text, home hero) |
| [`home.json`](#homejson) | Home page | index |
| [`concerts.json`](#concertsjson) | Schedule (concerts) | index (next three), schedule |
| [`gallery.json`](#galleryjson) | Gallery | gallery |
| [`biography.json`](#biographyjson) | Biography | biography |
| [`teaching.json`](#teachingjson) | Teaching | teaching |
| [`press.json`](#pressjson) | Press | press |
| [`contact.json`](#contactjson) | Contact page | contact |
| [`album.json`](#albumjson) | Album: Silver Skies | album, index, discography |
| [`recordings.json`](#recordingsjson) | Recordings (Listen and Discography pages) | listen, discography |
| [`videos.json`](#videosjson) | Videos | listen, video |

## site.json

**Site-wide settings.** Name, contact email, navigation, social links, footer, the hero photo on the home page, and the search/sharing text for every page.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `name` | string | yes | Name | text | `Megan Sterling` | Shown in the header, footer and browser titles. |
| `instrument` | string | yes | Instrument line | text | `Flute` | Small word under the name in the header. |
| `role` | string | yes | Role line | text | `Principal Flute · Hong Kong Philharmonic` | Shown in the footer under the name. |
| `location` | string | yes | Based in | text | `Hong Kong` | Shown in the footer and on the contact page. |
| `email` | email | yes | Contact email | email | `megflutesterling@gmail.com` | Shown on the contact page as a mailto link. |
| `hero` | object | yes | Home page hero photo | group |  | The large photo at the top of the home page and the text on top of it. |
| `hero.image` | image | yes | Photo | image | `assets/img/meg-hero.jpg` | Wide landscape photo, at least 2000 px wide. The name sits on the left third, so a photo with calm space on the left works best. |
| `hero.alt` | string | yes | Photo description | text | `Megan Sterling performing on flute` | Read aloud by screen readers. Describe what is in the photo. |
| `hero.title` | string | yes | Big text on the photo | text | `Megan Sterling` |  |
| `hero.subtitle` | string | no | Line under the name | text | `Flute` | A short line under the big name, twelve words or fewer. |
| `nav[]` | list | yes | Menu | list |  | The links in the top menu and the footer, in this order. Drag to reorder. Row label: `label`. At least 1. |
| `nav[].label` | string | yes | Menu word | text | `Biography` |  |
| `nav[].page` | select (album, biography, schedule, listen, gallery, press, teaching, contact, discography) | yes | Goes to page | select | `biography` |  |
| `socials[]` | list | no | Social links | list |  | Shown in the footer under "Elsewhere". Row label: `label`. |
| `socials[].label` | string | yes | Name | text | `Instagram` |  |
| `socials[].url` | link | yes | Web address | url | `https://www.instagram.com/flute_mouse_music/` | A web address starting with https://, or a page of this site such as contact.html |
| `related_links[]` | list | no | Other footer links | list |  | Shown after the social links in the footer. Row label: `label`. |
| `related_links[].label` | string | yes | Name | text | `Hong Kong Philharmonic` |  |
| `related_links[].url` | link | yes | Web address | url | `https://www.hkphil.org` | A web address starting with https://, or a page of this site such as contact.html |
| `footer_blurb` | string | yes | Footer sentence | text | `Australian-born flautist based in Hong Kong. Recitalist, chamber mu...` |  |
| `footer_bio_link` | string | no | Footer biography link text | text | `Read the full biography` | Link to the biography page under the footer sentence. The biography page itself does not show it. |
| `copyright_text` | string | yes | Copyright text | text | `Megan Sterling. All rights reserved.` | The year is added automatically in front of it. |
| `photo_credit` | string | no | Photo credit (optional) | text | `Photo credit: Natalia Segura @Mediative` | A small line in the footer of every page, after the copyright. Leave empty to hide it. |
| `pages` | object | yes | Search and sharing text per page | group |  | One block per page. Keys are fixed: home, album, biography, schedule, listen, discography, video, gallery, press, teaching, contact. |
| `pages.home` | object | yes | Home page | group |  |  |
| `pages.home.title` | string | yes | Browser tab / search title | text | `home` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.home.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.home.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.home.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.album` | object | yes | Album page | group |  |  |
| `pages.album.title` | string | yes | Browser tab / search title | text | `album` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.album.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.album.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.album.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.biography` | object | yes | Biography page | group |  |  |
| `pages.biography.title` | string | yes | Browser tab / search title | text | `biography` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.biography.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.biography.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.biography.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.schedule` | object | yes | Schedule page | group |  |  |
| `pages.schedule.title` | string | yes | Browser tab / search title | text | `schedule` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.schedule.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.schedule.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.schedule.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.listen` | object | yes | Listen page | group |  |  |
| `pages.listen.title` | string | yes | Browser tab / search title | text | `listen` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.listen.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.listen.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.listen.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.discography` | object | yes | Discography page | group |  |  |
| `pages.discography.title` | string | yes | Browser tab / search title | text | `discography` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.discography.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.discography.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.discography.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.video` | object | yes | Video page | group |  |  |
| `pages.video.title` | string | yes | Browser tab / search title | text | `video` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.video.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.video.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.video.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.gallery` | object | yes | Gallery page | group |  |  |
| `pages.gallery.title` | string | yes | Browser tab / search title | text | `gallery` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.gallery.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.gallery.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.gallery.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.press` | object | yes | Press page | group |  |  |
| `pages.press.title` | string | yes | Browser tab / search title | text | `press` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.press.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.press.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.press.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.teaching` | object | yes | Teaching page | group |  |  |
| `pages.teaching.title` | string | yes | Browser tab / search title | text | `teaching` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.teaching.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.teaching.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.teaching.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |
| `pages.contact` | object | yes | Contact page | group |  |  |
| `pages.contact.title` | string | yes | Browser tab / search title | text | `contact` | Shown in the browser tab and on Google. About 60 characters. |
| `pages.contact.description` | string | yes | Search description | text | `Megan Sterling, Principal Flute of the Hong Kong Philharmonic.` | One or two sentences shown under the title on Google. About 150 characters. |
| `pages.contact.og_title` | string | no | Sharing title (optional) | text | `Megan Sterling · Flute` | Title shown when the page is shared on social media. Leave empty to use the search title. |
| `pages.contact.og_description` | string | no | Sharing description (optional) | text | `` | Text shown when the page is shared. Leave empty to use the search description. |

## home.json

**Home page.** Text on the home page below the hero photo. The album card comes from the Album section and the schedule from the Concerts section.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `hero_enquire_label` | string | yes | Hero button: enquiries | text | `Booking enquiries` | The main button on the home page photo. It opens the contact page. |
| `hero_listen_label` | string | yes | Hero link: album | text | `Hear Silver Skies` | The second link on the home page photo. It opens the Silver Skies page. |
| `intro_lead` | string | yes | Opening sentence | text | `Australian flautist Megan Sterling has enjoyed a distinguished thre...` |  |
| `intro_continued` | string | yes | Second sentence | text | `Appointed Principal Flute of the Hong Kong Philharmonic Orchestra i...` |  |
| `intro_link_label` | string | yes | Biography link text | text | `Read the full biography` |  |
| `intro_image` | image | yes | Photo beside the introduction | image | `assets/img/gallery-12.jpg` | Not shown on the home page at the moment: the introduction is text only. Kept so the photo can come back. |
| `intro_image_alt` | string | yes | Photo description | text | `Megan Sterling with her flute by the windows of a concert hall foyer` | Read aloud by screen readers. Describe what is in the photo. |
| `album_label` | string | yes | Album card label | text | `Debut album` |  |
| `album_listen_label` | string | yes | Album card button text | text | `Listen on all platforms` |  |
| `album_link_label` | string | yes | Album card link text | text | `Tracklist and credits` |  |
| `schedule_label` | string | yes | Schedule heading | text | `Schedule` |  |
| `schedule_link_label` | string | yes | Schedule link text | text | `See the schedule` |  |
| `schedule_empty` | string | yes | Text when no concerts are coming up | text | `No upcoming concerts at this time.` |  |
| `listen_label` | string | yes | Listen band label | text | `Listen & Watch` |  |
| `listen_pitch` | string | yes | Listen band sentence | text | `Recital, chamber, and orchestral performances spanning two decades,...` |  |
| `listen_button_label` | string | yes | Listen band button text | text | `Browse recordings & videos` |  |
| `listen_video` | file | yes | Listen band background video | file | `assets/video/meg-previews.mp4` | MP4 file. Loops silently behind the text. The current file is 26 MB. |
| `listen_poster` | image | yes | Listen band still image | image | `assets/img/listen-poster.jpg` | Shown while the video loads and on phones. |
| `closing_quote` | object | yes | Quote at the bottom of the page | group |  | Typed here separately from the Press page, so it can be shorter or different. |
| `closing_quote.text` | string | yes | Quote | text | `What brilliance Sterling brings to her craft, ...` |  |
| `closing_quote.author` | string | yes | Who said it | text | `Peter Burdon` |  |
| `closing_quote.source` | string | yes | Where and when | text | `The Advertiser, Elder Hall, August 2013` |  |
| `quote_link_label` | string | yes | Link under the quote | text | `Read the review` | Opens the press page. |

## concerts.json

**Schedule (concerts).** Concerts for the Schedule page and the home page. Concerts dated today or later show as coming up, soonest first. Once a concert's date has passed it moves to Recent performances by itself.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Small heading | text | `Schedule` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `heading` | string | yes | Page heading | text | `Performances` |  |
| `intro` | inline-markdown | yes | Intro sentence | text | `Concerts, recitals and chamber appearances. For the full Hong Kong ...` | One line. Links as [text](https://...) are allowed. |
| `empty_message` | string | yes | Text when nothing is coming up | text | `No upcoming concerts at this time.` |  |
| `empty_note` | inline-markdown | no | Line under "no upcoming concerts" | text | `To book a recital, a chamber programme or a masterclass, [write to ...` | Shown when no concert is coming up. Links as [text](contact.html) are allowed. |
| `more_dates_message` | inline-markdown | yes | Text under the list when concerts exist | text | `Further dates to be announced. [Subscribe](contact.html) for updates.` |  |
| `booking_label` | string | yes | Booking button text | text | `Booking enquiries` |  |
| `image` | image | no | Photo on the schedule page | image | `assets/img/gallery-16.jpg` | Photo beside the schedule heading. Leave empty for no photo. |
| `image_alt` | string | no | Photo description | text | `Megan Sterling playing the flute by a window, black and white` | Read aloud by screen readers. Describe what is in the photo. |
| `concerts[]` | list | no | Concerts | list |  | Add, edit or delete concerts. Order does not matter, the site sorts by date. Row label: `title`. |
| `concerts[].date` | date | yes | Date | date | `2026-07-04` | Stored as YYYY-MM-DD. |
| `concerts[].time` | time /^\d{1,2}:\d{2} (am\|pm)$/ | yes | Start time | time | `7:30 pm` | Stored as h:mm am/pm, for example 7:30 pm. |
| `concerts[].title` | string | yes | Title | text | `Recital with Kristian Chong` |  |
| `concerts[].venue` | string | yes | Venue | text | `HKUST Concert Hall` |  |
| `concerts[].details` | string | no | Programme or extra detail | text | `Poulenc, Vine, Boyd, Reinecke` | Shown after the venue. Leave empty if none. |
| `concerts[].url` | link | yes | Link | url | `contact.html` | Ticket page (https://...) or contact.html to make people enquire. A web address starting with https://, or a page of this site such as contact.html |
| `concerts[].cta` | string | yes | Link text | text | `Enquire` | The word on the link, for example Tickets or Enquire. |
| `archive_heading` | string | yes | Past section heading | text | `Recent performances` | Heading over concerts that have happened. Past dates from the concert list move here on their own, followed by the archive entries. |
| `archive[]` | list | no | Past performances (hand-written) | list |  | Older performances you want to keep listed under Recent performances. The date is free text, for example Jan 2018. Row label: `title`. |
| `archive[].date_text` | string | yes | Date as text | text | `Jan 2018` | Free text, for example Jan 2018 or Since 2002. |
| `archive[].title` | string | yes | Title | text | `Recital with Kristian Chong` |  |
| `archive[].venue` | string | yes | Venue or detail line | text | `HKUST Concert Hall · Hong Kong` |  |
| `archive[].url` | link | yes | Link | url | `listen.html` | A web address starting with https://, or a page of this site such as contact.html |
| `archive[].cta` | string | yes | Link text | text | `Listen` |  |

## gallery.json

**Gallery.** Photos on the Gallery page. The first photo loads first, so put the strongest one at the top. Drag to reorder.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Small heading | text | `Gallery` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `heading` | string | yes | Page heading | text | `In performance` |  |
| `intro` | string | no | Intro sentence | text | `A small selection of performance and portrait photography.` |  |
| `footnote` | inline-markdown | no | Line under the photos | text | `For more images, [write to Megan](contact.html).` |  |
| `images[]` | list | yes | Photos | list |  | Add, remove and reorder photos. Row label: `alt`. |
| `images[].src` | image | yes | Photo | image | `assets/img/gallery-04.jpg` | The browser shrinks uploads to 2400 px wide before saving. |
| `images[].alt` | string | yes | Photo description | text | `Megan Sterling, portrait with flute, pink dress` | Describe what is in the photo, for people who cannot see it. |
| `images[].caption` | string | no | Caption (optional) | text | `` |  |
| `images[].credit` | string | no | Photographer credit (optional) | text | `` |  |

## biography.json

**Biography.** The biography page.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Small heading | text | `Biography` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `heading` | string | yes | Page heading | text | `Megan Sterling` |  |
| `subheading` | string | no | Line under the heading | text | `Flute` |  |
| `portrait` | image | yes | Portrait photo | image | `assets/img/bio-portrait.jpg` |  |
| `portrait_alt` | string | yes | Portrait description | text | `Megan Sterling, portrait` |  |
| `portrait_credit` | string | no | Caption under the portrait | text | `Photo: name of photographer` | Optional, for example the photographer's name. Leave empty to hide it. |
| `body` | markdown | yes | Biography text | markdown | `Australian flautist Megan Sterling has enjoyed ...\n\nAppointed Pri...` | Leave an empty line between paragraphs. Use the toolbar for bold, italic and links. |
| `cta_label` | string | yes | Button text | text | `Booking enquiries` | Links to the contact page. |

## teaching.json

**Teaching.** The teaching page.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Small heading | text | `Teaching` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `heading` | string | yes | Page heading | text | `Studying with Megan` |  |
| `intro` | string | yes | Intro sentence | text | `Lessons, masterclasses and adjudication for serious flute students ...` |  |
| `image` | image | no | Photo on the teaching page | image | `assets/img/gallery-14.jpg` | Photo beside the teaching heading. Leave empty for no photo. |
| `image_alt` | string | no | Photo description | text | `Megan Sterling smiling, holding her flute, black and white` | Read aloud by screen readers. Describe what is in the photo. |
| `lead` | text | yes | Opening paragraph (large) | textarea | `I am very happy to meet you. ...` | Plain text, shown in larger type. |
| `about` | markdown | yes | Teaching background | markdown | `I have held teaching positions at ...` |  |
| `offerings_heading` | string | yes | Offerings box heading | text | `Offerings` |  |
| `offerings[]` | list | yes | Offerings | list |  | Row label: `title`. |
| `offerings[].title` | string | yes | Offering | text | `Individual lessons` |  |
| `offerings[].detail` | string | no | Detail | text | `Secondary & tertiary level` |  |
| `how` | markdown | yes | How lessons work | markdown | `I work in person in Hong Kong and online ...` |  |
| `cta_label` | string | yes | Button text | text | `Enquire about lessons` | Links to the contact page. |

## press.json

**Press.** Reviews and press quotes.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Small heading | text | `Press` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `heading` | string | yes | Page heading | text | `Reviews & press` |  |
| `intro` | string | no | Intro sentence | text | `A selection of critical notices from concerts, recitals and recordi...` |  |
| `reviews[]` | list | yes | Reviews | list |  | Newest first is up to you. Drag to reorder. Row label: `publication`. |
| `reviews[].publication` | string | yes | Publication | text | `The Advertiser` |  |
| `reviews[].reviewer` | string | no | Reviewer | text | `Peter Burdon` |  |
| `reviews[].venue` | string | no | Venue | text | `Elder Hall, University of Adelaide` |  |
| `reviews[].date_text` | string | no | Date as text | text | `August 2013` | Free text, for example August 2013. |
| `reviews[].quote` | text | yes | Pull quote | textarea | `What brilliance Sterling brings to her craft, ...` | Without quotation marks, the site adds them. |
| `reviews[].review` | markdown | no | Review text (optional) | markdown | `The musical pairing of ...` | The longer extract under the quote. Blank line between paragraphs. |
| `footnote` | inline-markdown | no | Line under the reviews | text | `For press enquiries, [write to Megan](contact.html).` |  |

## contact.json

**Contact page.** Text on the contact page. The email address and location come from the Site settings section.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Small heading | text | `Contact` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `heading` | string | yes | Page heading | text | `Get in touch` |  |
| `intro` | string | yes | Intro sentence | text | `Performance enquiries, recital bookings, teaching requests and pres...` |  |
| `direct_label` | string | yes | Label for the email | text | `Direct` |  |
| `bookings_label` | string | yes | Label for bookings | text | `Bookings` |  |
| `bookings_text` | string | yes | Bookings text | text | `Performance & recital enquiries via the form, or directly.` |  |
| `based_in_label` | string | yes | Label for location | text | `Based in` |  |
| `elsewhere_label` | string | yes | Label for social links | text | `Elsewhere` |  |
| `elsewhere[]` | list | no | Social links | list |  | Row label: `label`. |
| `elsewhere[].label` | string | yes | Name | text | `YouTube` |  |
| `elsewhere[].url` | link | yes | Web address | url | `https://www.youtube.com/` | A web address starting with https://, or a page of this site such as contact.html |
| `note` | string | no | Note under the details (optional) | text | `Management enquiries for Asia are welcome by email.` | Optional line under the contact details. Leave empty to hide it. |
| `subjects[]` | stringlist | yes | Subject choices in the form | tags | `["General enquiry","Performance / booking","Teaching","Press"]` | At least 1. |
| `form_endpoint` | link | no | Form delivery address (optional) | url | `https://formspree.io/f/xxxxxxx` | Leave empty and the form opens the visitor's email app with the message addressed to you. Paste a form service address (for example from Formspree) to receive messages without the email app; the thank-you line below is shown only then. |
| `form_confirmation` | string | yes | Message after sending | text | `Thank you. Your message has been received. Megan will be in touch s...` | Shown after a message is sent, only when a form delivery address is set. |

## album.json

**Album: Silver Skies.** The Silver Skies album page, plus the album card on the home page and the solo-album block on the discography page.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Small heading | text | `Debut album` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `title` | string | yes | Album title | text | `Silver Skies` |  |
| `artists` | string | yes | Artists line | text | `Megan Sterling, flute & Kristian Chong, piano` |  |
| `label` | string | yes | Record label | text | `Azure Sky Records` |  |
| `catalogue_number` | string | no | Catalogue number | text | `AZ1027` |  |
| `release_date` | date | yes | Release date | date | `2026-05-29` | Shown as May 29, 2026. |
| `cover` | image | yes | Cover image | image | `assets/img/silver-skies-cover.webp` |  |
| `cover_alt` | string | yes | Cover description | text | `Silver Skies, debut album by Megan Sterling and Kristian Chong. Cov...` |  |
| `pitch` | string | yes | Short description (home page card) | text | `Twentieth-century repertoire for flute and piano, ...` |  |
| `repertoire_summary` | string | no | Repertoire summary line (discography and home pages) | text | `Poulenc, Vine & Gaubert Sonatas · Anne Boyd: Goldfish Through Summe...` | Separate the works with a middle dot (·). Each work shows on its own line, on the discography page and in the Silver Skies panel on the home page. |
| `listen_label` | string | yes | Listen button text | text | `Listen on all platforms` |  |
| `listen_url` | link | yes | Listen link | url | `https://bfan.link/silver-skies` | A web address starting with https://, or a page of this site such as contact.html |
| `buy_label` | string | yes | Buy button text | text | `Purchase CD` |  |
| `buy_url` | link | yes | Buy link | url | `https://www.prestomusic.com/classical/products/9868468--silver-skies` | A web address starting with https://, or a page of this site such as contact.html |
| `streaming[]` | list | no | Streaming platforms | list |  | Buttons under the album title. Row label: `platform`. |
| `streaming[].platform` | string | yes | Platform | text | `Spotify` |  |
| `streaming[].url` | link | yes | Link | url | `https://bfan.link/silver-skies` | A web address starting with https://, or a page of this site such as contact.html |
| `tracklist[]` | list | yes | Tracklist | list |  | In album order. Drag to reorder. Row label: `title`. |
| `tracklist[].title` | string | yes | Work | text | `Sonata for Flute & Piano` |  |
| `tracklist[].composer` | string | yes | Composer | text | `Francis Poulenc` |  |
| `credits[]` | list | no | Credits | list |  | Row label: `role`. |
| `credits[].role` | string | yes | Role | text | `Cover art` |  |
| `credits[].name` | string | yes | Name | text | `Fan Yan` |  |
| `about_eyebrow` | string | yes | About section small heading | text | `About the recording` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `about_heading` | string | yes | About section heading | text | `Eight years in the making` |  |
| `about_text` | markdown | yes | About section text | markdown | `Released through Azure Sky Records, *Silver Skies* brings together ...` | Blank line between paragraphs. *Italics* for titles. |
| `about_link_label` | string | yes | About section link text | text | `Hear live recordings` | Links to the Listen page. |

## recordings.json

**Recordings (Listen and Discography pages).** Audio, streaming links and the Hong Kong Philharmonic catalogue for the Listen page, and the heading text of the Discography page. The solo album block on the discography page comes from the Album section; videos from the Videos section.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `listen` | object | yes | Listen page heading | group |  |  |
| `listen.eyebrow` | string | yes | Small heading | text | `Listen` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `listen.heading` | string | yes | Page heading | text | `Recordings & performances` |  |
| `listen.intro` | inline-markdown | yes | Intro | text | `A curated selection of ... For Megan’s debut album, see [*Silver Sk...` |  |
| `streaming_links[]` | list | no | Streaming profile links | list |  | Shown under the Listen intro. Entries with the address # are placeholders that go nowhere yet. Row label: `label`. |
| `streaming_links[].label` | string | yes | Name | text | `YouTube` |  |
| `streaming_links[].url` | link | yes | Web address | url | `https://www.youtube.com/channel/UCod2UL-FTe4dFYDLx5lksRA` | A web address starting with https://, or a page of this site such as contact.html, or # for not yet available |
| `audio_eyebrow` | string | yes | Audio small heading | text | `Audio` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `audio_heading` | string | yes | Audio heading | text | `Selected recordings` |  |
| `audio_intro` | string | no | Audio intro | text | `Three selections featuring pianist Kristian Chong and Megan’s solo ...` |  |
| `audio_footnote` | string | no | Line under the audio list | text | `More audio coming soon.` |  |
| `audio[]` | list | no | Audio tracks | list |  | MP3 files that play on the page. Row label: `title`. |
| `audio[].title` | string | yes | Title | text | `Anne Boyd: Goldfish Through Summer Rain` |  |
| `audio[].detail` | string | no | Detail | text | `solo flute` |  |
| `audio[].file` | file | yes | MP3 file | file | `assets/audio/boyd-goldfish.mp3` | Upload an MP3. The three files named in the current content are not in the repository yet. |
| `orchestral_eyebrow` | string | yes | Catalogue small heading | text | `Discography` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `orchestral_heading` | string | yes | Catalogue heading | text | `Orchestral recordings` |  |
| `orchestral_intro` | string | yes | Catalogue intro | text | `Megan Sterling has served as Principal Flute of the Hong Kong Philh...` |  |
| `orchestral_credit` | string | yes | Line under every album | text | `Hong Kong Philharmonic` | The orchestra named under each album. An album with its own orchestra filled in shows that instead. |
| `orchestral[]` | list | yes | Orchestral albums | list |  | Each links to the album on Spotify. Row label: `title`. |
| `orchestral[].title` | string | yes | Album title | text | `Wagner: Das Rheingold, WWV 86A` |  |
| `orchestral[].url` | link | yes | Spotify link | url | `https://open.spotify.com/album/4bAwWtfPPeQ6R9sEi1I2gS` | A web address starting with https://, or a page of this site such as contact.html |
| `orchestral[].cover` | image, https:// allowed | yes | Cover image | image | `https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e020a3cf1090...` | Currently hot-linked from Spotify. An uploaded image path also works. |
| `orchestral[].credit` | string | no | Orchestra | text | `New Zealand Symphony Orchestra` | Leave empty when it is the orchestra in Line under every album. Fill it in when this album is by another orchestra. |
| `discography_link_label` | string | yes | Link to the discography page | text | `See the full discography` | Shown on the Listen page under the orchestral albums. |
| `discography_page` | object | yes | Discography page text | group |  | The older stand-alone Discography page (not in the menu). |
| `discography_page.eyebrow` | string | yes | Small heading | text | `Discography` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `discography_page.heading` | string | yes | Page heading | text | `Recordings` |  |
| `discography_page.intro` | string | yes | Intro | text | `A complete archive of recordings featuring Megan Sterling: ...` |  |
| `discography_page.solo_heading` | string | yes | Solo section heading | text | `Solo recordings` |  |
| `discography_page.solo_eyebrow` | string | yes | Solo album small heading | text | `Debut album · 2026` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `discography_page.orchestral_heading` | string | yes | Orchestra section heading | text | `Orchestral recordings` |  |
| `discography_page.orchestral_intro` | string | yes | Orchestra section intro | text | `Megan Sterling has served as Principal Flute ...` |  |

## videos.json

**Videos.** YouTube videos on the Listen page carousel and the video detail pages (video?id=...). Order here is the carousel order.

| Field | Type | Required | Label in the form | Widget | Example | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `eyebrow` | string | yes | Carousel small heading | text | `Video` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `heading` | string | yes | Carousel heading | text | `Recital, chamber & orchestra` |  |
| `detail_more_eyebrow` | string | yes | Detail page: small heading above other videos | text | `More` | Names this part of the page for screen readers and search. Not shown as visible text in the current design. |
| `detail_more_heading` | string | yes | Detail page: heading above other videos | text | `Other recordings & performances` |  |
| `videos[]` | list | yes | Videos | list |  | To add a video, copy its YouTube address and keep only the 11 characters after v=. Row label: `title`. |
| `videos[].id` | string /^[A-Za-z0-9_-]{11}$/ | yes | YouTube code | text | `8wKrzaEDbWc` | The 11 characters after v= in the YouTube address. For youtube.com/watch?v=dQw4w9WgXcQ that is dQw4w9WgXcQ. |
| `videos[].title` | string | yes | Full title (detail page) | text | `Shostakovich: Symphony No. 10` |  |
| `videos[].subtitle` | string | no | Subtitle (detail page) | text | `Hong Kong Philharmonic · Jaap van Zweden, 2019` |  |
| `videos[].channel` | string | no | YouTube channel name | text | `HKPhilharmonic` |  |
| `videos[].duration` | string | no | Length | text | `4:35` | As shown on YouTube, for example 4:35 or 1:26:29. |
| `videos[].description` | text | no | Credits and programme | textarea | `Shostakovich: Symphony No. 10\n\nConductor: Jaap van Zweden` | Plain text. A blank line starts a new paragraph, a single line break stays a line break. |
| `videos[].card_title` | string | yes | Title on the Listen page card | text | `Shostakovich: Symphony No. 10` | Often shorter than the full title. |
| `videos[].card_subtitle` | string | no | Subtitle on the Listen page card | text | `Hong Kong Philharmonic · Jaap van Zweden, 2019` |  |
