# Suture Trainer website

A static site in English and Arabic. There is no build step: host this folder as it is.

- `*.html`: one file per page, with the English text and the Arabic beside it in `data-ar`
- `layout.js`: the header, footer and app bar that every page shares
- `app.js`: the stitch game (watch, try, no dots), the stitches, the videos page, the language switch, the forms and the install page
- `config.js`: the Supabase address and its public key, the video links and the contact numbers
- `supabase/schema.sql`: the `reservations` table. Visitors can add an order or a question but cannot read any.

`stitch.html?s=vertical` opens one stitch, and `order.html?for=refill` opens the form with that choice made.
The QR code on the pack opens `install.html`, which shows the steps for the visitor's phone.

To add a video, paste its YouTube link in `config.js`.

The site is also an installable app: `manifest.webmanifest` and `sw.js` need an https address (or localhost).
When you add a page, list it in `sw.js` and change the version name at the top. When you change `style.css`,
`layout.js` or `app.js`, raise the `?v=` number in the pages and in `sw.js`.

Run locally with `python3 -m http.server` and open http://localhost:8000.
Orders and questions appear in Supabase under Table Editor > reservations.
Follow an order up by changing its `status` there: new, called, confirmed, delivered or cancelled. `team_note` is for the team. Visitors cannot write either one.
