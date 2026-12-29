# djspark-portal

Wedding planning portal theme and script for **DJ Spark Productions**, layered on top of the DJ Event Planner (DJEP) client planning form.

- `portal.css` – dark DJ Spark theme. Every rule is scoped to `html.djsp`, which only exists once the script runs, so a failed script leaves DJEP's plain form untouched.
- `portal.js` – one section per screen with Prev/Next, a section menu with answered counts, overall progress, phone-friendly grids, song-link checks and a save indicator. All answers stay in DJEP's own form fields.
- `form-spec.json` – the question list used to build the DJEP test form.

Loaded from a Comment item at the top of the DJEP planning form. **Rollback:** delete that Comment item (or the `<script>`/`<link>` lines in it) and the form returns to DJEP's default look.

## File uploads

`uploads/` holds the Google Apps Script web app ("DJ Spark Portal Uploads", deployed from booking@djsparkproductions.com). The planner posts PDFs and photos (max 15 MB) to it; each file is saved to **DJ Spark Portal Uploads / Event &lt;DJEP event ID&gt;** in Drive and its link goes into the DJEP answer. The script uses the narrow `drive.file` permission, so it can only touch files it created. Fields that get an upload button are listed in `UPLOADS` in `portal.js`; uploads stay off while `UPLOAD_URL` is empty.

## Brand theme for the rest of the portal (brand.js / brand.css)

Styles Home, My Events, My Profile, Contact, Event Details and Make a Payment, plus the
left menu on every page, and replaces the Home welcome box with a branded one.

- Loaded from DJEP: Website Tools > Client Portal > Appearance > Custom Scripting Code:
  `<link rel="stylesheet" href="https://djsparkproductions.github.io/djspark-portal/brand.css?v=1">`
  `<script src="https://djsparkproductions.github.io/djspark-portal/brand.js?v=1"></script>`
- Switched on only for the clients in `ONLY_CLIENTS` (now the ZZ TEST client, 449627).
  To turn it on for everyone, set `FOR_EVERYONE = true` in brand.js.
- To turn it off completely, empty the Custom Scripting Code box in DJEP.
