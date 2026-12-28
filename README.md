# Rooted & Rising

A mobile-first personal dashboard PWA. Habits, plants, food logs, and reflections are stored locally in the browser.

## Apple Calendar connection (Cloudflare Worker)

The calendar backend is in `worker/index.js`. Deploy it from this repository using Cloudflare Workers Builds with:
- Build command: `npm install`
- Deploy command: `npm run deploy`
- Root directory: `/` (repository root)

The Worker uses the `tsdav` package and the `nodejs_compat` runtime flag in `wrangler.toml`.

After the first successful deployment, open the Worker settings and add these **secrets** (not plain text in source control):
- `ICLOUD_USERNAME`: Apple Account email address
- `ICLOUD_APP_PASSWORD`: app-specific password generated at account.apple.com
- `APP_ACCESS_KEY`: a separate long random password you create for Rooted & Rising

The Worker URL will look like `https://rooted-rising-calendar.<your-workers-subdomain>.workers.dev`. Enter that URL and the `APP_ACCESS_KEY` in the Calendar tab in Rooted & Rising. The app stores the Worker URL in local browser storage and the access key in session storage.

Never commit Apple credentials or the access key to GitHub, and never paste them into chat.

## Important limitations

This is a starter integration for reading iCloud calendar events and creating new events. It is not automatic two-way sync: refresh to see changes made in Apple Calendar; editing/deleting events from the app is not implemented. It has not yet been live-tested against the user's iCloud account. The Cloudflare Worker uses a shared bearer access key, so treat it as a personal prototype and keep the key private.

## Deploy the static app

The existing Netlify deployment can continue serving the static PWA. The calendar calls now go to the separate Cloudflare Worker URL entered in the app's Calendar tab.
