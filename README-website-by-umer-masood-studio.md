# Ace Solar Energy website

Designed and built by **[Umer Masood Studio](https://umermasood.com)**, Islamabad.
Contact: hello@umermasood.com

This repository holds the website and its dashboard for acesolarenergypk.com. The full guide (file structure, deployment settings and local testing) is completed with the handover at close.

## Structure
- `public/`: the website and the dashboard (`index.html`, `terms.html`, `privacy.html`, `admin.html`), styles, scripts and images.
- `functions/`: the server code that runs on Cloudflare Pages Functions: sign-in, team accounts, content editing and enquiries (`functions/api/`).
- `apps-script/`: the Google Apps Script that writes enquiries to the Google Sheet.
- `wrangler.toml`: Cloudflare configuration (build output `public`, storage binding `ACE`).

## Credits and use
See `NOTICE.md`. The studio's credits stay in the source files and in `public/humans.txt`.
