# Suture Trainer landing page

A static site in English and Arabic. There is no build step: host this folder as it is.

- `index.html`: the English text, with the Arabic beside it in `data-ar`
- `app.js`: the practice board, the stitches, the language switch and the order form
- `config.js`: the Supabase address and its public key
- `supabase/schema.sql`: the `reservations` table. Visitors can add an order but cannot read any.

The site is also an installable app: `manifest.webmanifest` and `sw.js` need an https address (or localhost).
Change the version name at the top of `sw.js` if you rename or remove files.

Run locally with `python3 -m http.server` and open http://localhost:8000.
Orders appear in Supabase under Table Editor > reservations.
