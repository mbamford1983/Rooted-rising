# Rooted & Rising

A mobile-first personal goals, routines, food log, and calendar app.

## Current app features
- Daily checklist and progress meter
- Weekly movement and check-in counts
- Goal pillars and money-habit reminders
- Flexible routines for evenings, days off, and weekly self-care
- Plant collection list with dates
- Daily food log with 1,300-calorie and 120 g protein goals
- Weekly reflection notes
- iCloud Calendar connection: read events and create new events through a Netlify Function backend
- Local browser storage for checklists, food log, plants, and reflections

## Important calendar setup
The iCloud integration uses CalDAV through the `tsdav` library. Apple requires an app-specific password for third-party CalDAV access. Do not put the Apple ID password or app-specific password in the website code, Git repository, chat, or browser.

Set these three environment variables in Netlify's site configuration, making sure they are available to Functions:
- `ICLOUD_USERNAME` = the email address used for the Apple Account
- `ICLOUD_APP_PASSWORD` = the app-specific password generated at account.apple.com
- `APP_ACCESS_KEY` = a separate long random secret used by the app to authorize its calendar requests

After setting or changing environment variables, redeploy the site.

In the app's Calendar tab, paste the `APP_ACCESS_KEY` into the access-key field. It is saved only for the current browser session. The app then calls Netlify Functions on the same site.

## Deploy
This project now includes Netlify Functions and a dependency. The original Netlify Drop-only static deployment is not enough for the backend. Deploy the full project with either:
1. A Git repository connected to Netlify (recommended for ongoing updates), or
2. Netlify CLI from a computer, after running `npm install`, then `netlify deploy --prod`.

`netlify.toml` configures the functions directory. Do not put secrets in `netlify.toml` or in the repository.

## Calendar scope and limitations
This first integration can list iCloud calendars, read events within a selected date range, and create new events. It does not yet mirror edits/deletions both ways, perform background push sync, or synchronize recurring-event exceptions. Refresh the date range to see changes made in Apple Calendar.

The app stores its own food logs, habits, plants, and journal entries in local browser storage. These do not sync between devices. Calendar credentials remain server-side in Netlify environment variables.
