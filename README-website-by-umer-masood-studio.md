# Ace Solar Energy website

Designed and built by **[Umer Masood Studio](https://umermasood.com)**.
Contact: hello@umermasood.com

This repository holds the live version of acesolarenergypk.com and its dashboard. It is a record of the source code: it is not connected to the website, and pushing here publishes nothing. Publishing is a separate step on Cloudflare Pages.

No passwords or keys are stored here. They are set in Cloudflare (`ADMIN_PASSCODE`, and `TURNSTILE_SECRET` for the form check) or created inside the dashboard.

## Structure
- `public/`: the website and the dashboard (pages, styles, scripts, images, redirects and search files).
- `functions/`: the server code that runs on Cloudflare Pages Functions: sign-in, team accounts, content editing and enquiries (`functions/api/`).
- `apps-script/`: the Google Apps Script that writes enquiries to the Google Sheet.
- `wrangler.toml`: Cloudflare configuration (build output `public`, storage binding `ACE`).

## Credits and use
See `NOTICE.md`. The studio's credits stay in the source files and in `public/humans.txt`.
