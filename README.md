<div align="center">

# Fotomat

**ID photos. Exactly the right size.**

Turn one phone photo into a print-ready sheet of passport photos.
Take it to any photo kiosk, pay for a single print, cut out eight.

[**Open Fotomat →**](https://fotomat.mikhail-karonchyk.workers.dev/)

<sub>
🇵🇱 <a href="https://fotomat.mikhail-karonchyk.workers.dev/?lang=pl">Polski</a> ·
🇬🇧 <a href="https://fotomat.mikhail-karonchyk.workers.dev/?lang=en">English</a> ·
🇩🇪 <a href="https://fotomat.mikhail-karonchyk.workers.dev/?lang=de">Deutsch</a> ·
🇪🇸 <a href="https://fotomat.mikhail-karonchyk.workers.dev/?lang=es">Español</a>
</sub>

<br>

![Fotomat in 33 seconds](docs/fotomat.gif)

<sub><a href="docs/fotomat.mp4">Watch the full-quality MP4</a> · 33 s · no sound</sub>

</div>

---

## Why this exists

A set of ID photos at a studio costs around 40–60 zł. A 10 × 15 cm print at a
drugstore kiosk costs about one złoty, and eight 35 × 45 mm photos fit on it.

The entire difference is that somebody has to crop the photo correctly and
arrange it on the paper. That is arithmetic, and a computer does it instantly.

**Fotomat does the arithmetic. You keep the złotówki.**

## The hard part isn't the size

Offices rarely reject a photo for being the wrong format. They reject it because
**the head is the wrong size inside the frame** — and that is invisible to the eye.

<table>
<tr>
<td width="46%" valign="top">

<img src="docs/img/head.png" alt="The crop frame with the two measuring handles">

</td>
<td valign="top">

Drag two handles — one to the crown, one to the chin. Fotomat converts that
distance into **millimetres on the printed photo** and compares it against the
requirement for the document you picked.

```
HEAD      34 mm   ████████████░   required 32–36 mm
QUALITY  527 DPI  ███████████░░   min 300 DPI
```

One click on **Fit the head** sets the zoom and position so the measurement
lands in the middle of the allowed range.

</td>
</tr>
</table>

## 69 documents from 51 countries

<table>
<tr>
<td valign="top">

Pick a country, then its documents. The differences are real and they matter:

| | Passport | Visa |
|---|---|---|
| 🇨🇦 Canada | 50 × 70 mm | **35 × 45 mm** |
| 🇯🇵 Japan | 35 × 45 mm | **45 × 45 mm** |
| 🇺🇸 United States | 51 × 51 mm | 51 × 51 mm |
| 🇨🇳 China | 33 × 48 mm | 33 × 48 mm |

Every entry carries its size, its **head-height range** and its **background
colour**. Poland alone has eleven separate documents, down to the 30 × 42 mm
paper school ID that matches nothing else.

Search works across country names in your language, document names, country
codes and dimensions — `canada`, `visa`, `51x51`, `de` all find something.
Nothing in the catalogue? Type your own millimetres and save them under a name.

</td>
<td width="38%" valign="top">

<img src="docs/img/pick.png" alt="Country picker with flags">

</td>
</tr>
</table>

## Millimetres that survive the kiosk

<table>
<tr>
<td width="30%" valign="top">

<img src="docs/img/sheet.jpg" alt="Eight photos on one 10 × 15 print">

</td>
<td valign="top">

A print sold as "10 × 15 cm" is really **4 × 6 inches — 102 × 152 mm**. Lay out
for the nominal 100 × 150 and the kiosk rescales your file by 1.6%, turning a
35 × 45 mm photo into 35.6 × 45.7 mm. Too big. Rejected.

Fotomat lays out to the real size, checks both paper orientations and both photo
rotations, and picks whichever fits the most. On a 10 × 15 print that is
**eight photos**, not the four a typical template gives you.

Every paper tile shows its own capacity live, so choosing a format stops being
guesswork. There's an optional **50 mm ruler** printed in the margin — measure it
after printing and you know instantly whether the kiosk rescaled anything.

</td>
</tr>
</table>

## Everything is free, and nothing is uploaded

There is no server that receives files. Your photo is decoded, cropped, scaled
and composited in your browser's memory, and the finished sheet is handed
straight back to you.

This isn't a privacy policy, it's the architecture — open the Network tab and
watch nothing leave. Even the fonts are served from this repository rather than
from Google, so the page makes **zero third-party requests**.

| | |
|---|---|
| **Free** | No account, no plan, no watermark, no export limit. |
| **No upload** | Nothing is sent anywhere. Close the tab and the photo is gone. |
| **No tracking** | No analytics, no cookies, no third-party requests. |
| **Open source** | Read the code and check all of the above yourself. |

## What you get out

- **JPG** — put it on a USB stick or send it to the kiosk app.
- **PDF** — carries exact physical millimetres, so a home printer gets it right
  too. Turn scaling off in the print dialog.
- **Print** — opens the sheet at its true size and calls up the print dialog.

300 or 600 DPI. A 10 × 15 sheet at 600 DPI is 2409 × 3591 px.

## Run it yourself

```bash
git clone https://github.com/MichalKaronczyk/fotomat.git
cd fotomat
python3 -m http.server 8777      # → http://localhost:8777
```

No build step, no dependencies, no package manager. `index.html` also opens
straight from disk over `file://` — the scripts are plain `<script>` tags.

### Deploy it for free

Static files, so every free tier fits. Config for all four is already here.

| Platform | Bandwidth | Catch | Config |
|---|---|---|---|
| **Cloudflare Pages / Workers** | unlimited | 500 deploys/month | `_headers` |
| GitHub Pages | 100 GB (soft) | not for commercial sites | `.github/workflows/pages.yml` |
| Netlify | 100 GB | 300 credits, 15 per deploy | `netlify.toml` |
| Vercel | 100 GB | Hobby is non-commercial only | `vercel.json` |

Cloudflare is the pick: the only one with unlimited bandwidth and no commercial
restriction. Framework preset **None**, build command **empty**, output `/`.

> **Careful:** don't add a `wrangler.toml`. Cloudflare reads it as a Workers
> project and runs `npx wrangler deploy`, which fails on a missing entry point.
> For the CLI route use `npx wrangler pages deploy . --project-name=fotomat`.

## How it's built

```
index.html        landing page
kreator.html      the editor

css/tokens.css    shared layer: palette, fonts, top bar, footer, buttons
css/landing.css   landing page
css/kreator.css   the workbench

fonts/            Inter and IBM Plex Mono (woff2, latin + latin-ext subsets)

js/i18n.js        translation engine; country names from Intl.DisplayNames
i18n/{pl,en,de,es}.js   interface strings

js/data.js        countries, documents, paper formats, search, custom sizes
js/imaging.js     file loading (EXIF), cropping, stepped downscaling, background whitening
js/layout.js      sheet grid solver and canvas renderer
js/pdf.js         minimal PDF writer with an embedded JPEG
js/handoff.js     passes the photo from the landing page to the editor
js/app.js         the editor
```

A few decisions worth knowing about:

**Two-stage image pipeline.** The original is never overwritten. Rotation,
mirroring, brightness, contrast and background whitening compose onto a separate
working canvas that cropping reads from — so every slider is undoable at full
quality.

**The preview is DOM, the output is canvas.** The on-screen sheet is HTML so you
can click individual slots and animate them in CSS; the file is drawn separately
on a canvas. Both read the same `slotPositions()`, so the preview cannot drift
from the print.

**Stepped downscaling.** Shrinking in one `drawImage` loses detail, so the image
is halved repeatedly until it approaches the target size.

**Country names come from `Intl.DisplayNames`.** 51 countries × 4 languages is
204 strings the browser already knows. Not writing them means not misspelling
them.

**The photo travels by IndexedDB.** Upload on the landing page and the file
reaches the editor without a re-pick, without a size limit and without leaving
the device. The editor deletes the entry the moment it reads it.

**No JavaScript, no blank page.** The entry animation only hides content when
scripts are running and can reveal it again, a 1.5 s fallback reveals it anyway,
and a startup error prints what broke instead of showing white.

## Where the numbers come from

- [rossmann.photoaid.com](https://rossmann.photoaid.com/) — requirements and the
  four-up print template; 35 × 45 mm at 600 DPI.
- [rozmiar.com](https://www.rozmiar.com/zdjec.php) — Polish document sizes.
- [timestampcamera.net](https://timestampcamera.net/passport-photo-size-chart) —
  the combined table of sizes, head heights and background colours used for most
  of the international catalogue.
- Polish Ministry of Education regulation of 29 Dec 2014 — the 30 × 42 mm school ID.
- Canada's 50 × 70 mm passport vs 35 × 45 mm visa, and Japan's 35 × 45 mm passport
  vs 45 × 45 mm visa, confirmed with the issuing authorities.

One correction to the source: it lists Spain as "32 × 26 mm", which is the
dimensions transposed. The catalogue uses 26 × 32 mm.

**Visa requirements change.** Check them at the source before you file anything.

## What Fotomat will not do

- It won't find the face for you. You place the two measuring handles yourself.
- It won't certify biometric compliance. The head check is help, not a ruling.
- It won't rescue a blurry photo — but it will warn you below 300 DPI.
- Background whitening floods from the edges of the photo, so it needs a plain
  light wall. On a patterned background, leave it off and take the photo again.

---

<div align="center">
<sub>

Independent project, not affiliated with Rossmann.<br>
Inter and IBM Plex are licensed under the SIL Open Font License 1.1.<br>
The demo video uses the app's own placeholder silhouette, not a real person.

</sub>
</div>
