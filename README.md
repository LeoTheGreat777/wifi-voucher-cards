# WiFi Voucher Cards

Turn guest Wi-Fi vouchers into good-looking cards, ready to hand out.

**Open it: https://voucher.kampaxis.com**

![WiFi Voucher Cards: add vouchers on the left, card design in the middle, print options and a live preview on the right](docs/screenshot-light.png)

- **Add vouchers** from the PDF or CSV your Wi-Fi system gives you (FortiGate, UniFi, pfSense, OPNsense, MikroTik, Cisco, Omada and others), from any text file, by typing or pasting them, or by generating random codes.
- **Print on a Zebra label printer** (ZD421, 203 dpi, 103 × 78 or 90 × 50 mm labels): send straight to the printer with Zebra Browser Print, use a ready-made ZPL file, or print through the normal printer driver.
- **Print on A4** for big batches: 10 cards per page with cut lines on plain A4, or exactly on pre-cut A4 card sheets of 10 cards 85 × 54 mm (choose under *Paper*), or save as PDF.
- **Everything stays in your browser.** PDFs are read on your computer and nothing is uploaded anywhere.

The app is available in **English, Greek and Romanian**. It picks the browser's language, and you can switch with EN / ΕΛ / RO at the top. The card language is set separately under *Card design*.

Light and dark mode: pick one, or let it follow the system, with the buttons at the top. On a computer the whole app fits in the window without scrolling, from a laptop up to a 4K screen, and browser zoom still works.

## Using it

The page has three columns, one for each step.

1. **Add vouchers.** Pick how at the top of the box:
   - *From a file*: drop the voucher PDF (or a CSV/text file) on the page, or click to choose it.
   - *Type or paste*: add one voucher at a time, or paste a whole list.
   - *Generate*: make a batch of random codes, with options like a password generator (length, easy to say / easy to read / all characters, uppercase, lowercase, numbers and symbols, numbered or random usernames). The codes come from the browser's secure random numbers. Guests can only sign in once the same usernames and passwords are added to your Wi-Fi system (for example as guest users on your firewall or hotspot controller).

   The vouchers list below always stays in view. Untick vouchers to leave them out of a print run, or remove them with ×. *Clear all* asks for confirmation inside the page.
   Each voucher can have its own validity: type `3d`, `12h`, `45min` (or `3 ημ.`, `12 ώρ.`, `5 zile`) or a date in the box at the end of its row. Left empty, it uses the *Valid for* menu (shown in grey). When a PDF gives expiry dates (like FortiGate's `Expiration 2027-03-09 13:44:16`), each voucher keeps its date and the card says how long is left when you print it: whole days from 2 days up, otherwise hours or minutes. Expired vouchers show *Expired* in red and print without the line. A pasted line can end with its validity too: `alice s3cret 3 days`.
2. **Card design.** Set the card language, title (default *Guest_WiFi*), how long the vouchers last (a number with minutes / hours / days, 8 hours by default, or hide the line), the note at the bottom, labels, colours and logo. An imported file fills in the duration for you when every voucher in it lasts the same time; otherwise each voucher keeps its own.
   - Add your company's logo and the whole app takes on its colours: the header, buttons and highlights, in light and dark mode, and the card's text and accent colours too. The colours are picked from the logo itself (white, black and see-through parts are ignored). Logos are saved in your browser so you can switch between them, and you can delete them. With *No logo* the app uses its own navy and teal, and the card shows a Wi-Fi sign next to the title.
   - You can add a QR code that joins the Wi-Fi network.
3. **Print.** Pick the output:
   - **Zebra label**: *Send to printer*, *Download ZPL* and send the file yourself, *Copy ZPL*, or *Print with driver* (see below).
   - **A4 sheet**: *Print A4 / save as PDF*. Print at 100% (Actual size) with background graphics on. If the printer puts the cards a little off, correct it with *Shift right* / *Shift down* (mm, negative moves left / up). They start at −2.2 / −0.3 mm, measured on the office printer with the pre-cut card sheet. On that sheet the coloured top bar also runs 2 mm past each side of the card (and above the top row), so a small offset never leaves a white gap at the perforation.

The preview shows exactly what will print, one A4 page or one or two labels at a time. Turn the pages with the arrows, by typing a page number, with the mouse wheel, or with the arrow keys.

Your card design, printer settings and logos are remembered in this browser. The voucher list is cleared when you close the tab.

## Sending the ZPL file to a ZD421

The ZPL file holds one label per voucher, each drawn as a 1-bit image at the printer's own resolution, so the label looks exactly like the preview.

- **Send to printer** button: works when [Zebra Browser Print](https://www.zebra.com/us/en/support-downloads/software/printer-software/browser-print.html) is installed on the computer and this site is allowed in it.
- **Zebra Setup Utilities** (Windows): click *Copy ZPL*, select the printer → *Open Communication With Printer*, paste and click *Send To Printer*. Or *Open Printer Tools* → *Action* → *Send File* and pick the .zpl file.
- **Shared printer on Windows**: `copy /b vouchers.zpl \\localhost\ZD421` (use the printer's share name).
- **Network printer**: `nc <printer-ip> 9100 < vouchers.zpl`.

Under *Printer settings* you can choose the label size, print more than one copy of each card, set darkness or speed, and shift the print if it isn't centred on the label. The defaults are 103 × 78 mm labels, darkness 15 and shifted down 4.5 mm; whatever you change is kept for next time.

On 90 × 50 mm labels the small text is printed a little bolder, because the printer drops lines that are only one dot thin at that size.

If you print with the driver instead, set the paper size to the label size, scale 100%, and no margins.

## Input formats

The importer looks for usernames and passwords (or single voucher codes) in whatever you give it, so most systems work. These layouts are tested:

| Source | Example |
| --- | --- |
| Labeled PDF or text (FortiGate, MikroTik and similar) | `User ID user0161` / `Password bexchzgf` / `Expiration 12 hour(s) and 0 minute(s)` or `Expiration 2027-03-09 13:44:16` · `Login: mt0001 Password: k7Pq2x` |
| CSV with a header row (OPNsense, Cisco, Omada and similar) | `username,password,…` · `User Name,Password,Lifetime` · `Code;Type;Duration` (other columns are ignored) |
| UniFi voucher codes | `12345-67890`, with `Valid for 8 hours` picked up as the duration |
| pfSense voucher roll | `# comment` lines and one `"code"` per line |
| Code-only vouchers | `Voucher code: ABCD-1234`, or one code per line |
| Plain list, one per line | `alice,s3cret` · `alice;s3cret` · `alice<TAB>s3cret` · `alice s3cret` |

Scanned PDFs (pictures of text) can't be read; type those vouchers in instead.

## Hosting on your own domain

The site is plain static files on GitHub Pages (this copy runs at voucher.kampaxis.com). To use a subdomain of your own, such as `wifi.example.com`:

1. At your DNS provider, add a `CNAME` record for `wifi` that points to `leothegreat777.github.io`.
2. In the repo, open **Settings → Pages**, enter the domain under *Custom domain* and save. Once the DNS check passes, tick **Enforce HTTPS**.
3. Optional but recommended: verify the domain under your GitHub account's **Settings → Pages**, so nobody else can claim it.

If your firewall's web filter blocks a new domain, ask the filter's vendor to categorise it (for FortiGate: https://www.fortiguard.com/webfilter, category *Information Technology*), or add a local override on your own firewall for an immediate fix.

## Development

No build step. Serve the folder with any static web server and open it:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # parser, generator, translation and ZPL tests (Node 20+)
```

| File | What it does |
| --- | --- |
| `js/parse.js` | Finds vouchers in text |
| `js/validity.js` | Each voucher's own validity: expiry dates, typed durations, time left |
| `js/generate.js` | Random voucher codes |
| `js/qr.js` | The Wi-Fi QR code |
| `js/palette.js` | Picks a logo's colours and builds the light and dark theme from them |
| `js/pdf-import.js` | Reads text from PDFs with pdf.js |
| `js/card.js` | The card layout (SVG, in millimetres) and the A4 sheet |
| `js/raster.js` | Draws a card as 1-bit dots for the Zebra |
| `js/zpl.js` | Builds compressed ZPL (`^GFA` graphic fields) |
| `js/i18n.js` | English, Greek and Romanian text |
| `js/settings.js` | Saved design, printer settings and logos |
| `js/main.js` | The page |

## Credits

Made by Leonidas Kampaxis.

- [pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0), in `vendor/pdfjs`
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT), in `vendor/qrcode.mjs`
- [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) fonts (SIL Open Font License), in `vendor/fonts`
