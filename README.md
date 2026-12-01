# thenovembercouple.com

The November Couple's site: home, trips, trip planners, journal, and a brand / media-kit page.
Built with Next.js 15 (App Router), Tailwind v4, Supabase and Resend, and hosted on Vercel.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # booking-rule + calendar unit tests
npm run build      # production build (validates all content)
```

The site runs without any keys. The planner, the calendar download and all pages work. Saving a trip, newsletter sign-up and the brand form show a friendly "not switched on yet" message until you add the keys below.

## Adding a new trip (no code changes)

1. Create `content/destinations/<slug>/`, copying `japan/` as a template:
   - `destination.json` holds the name, timezone (IANA, e.g. `Asia/Makassar`), currency, cities, categories and essentials.
   - `itinerary.json` holds your day-by-day plan. Set `activity` to an activity slug to link an entry.
   - `activities.json` is the catalog. Each activity has a `booking.rule` (see below).
2. Register it with one line in `content/destinations/index.ts`.
3. Run `npm run build`. The content is validated, and a typo (an unknown slug or a bad date) fails the build with a clear message.

### Booking rules

All times are in the destination's local time zone.

| `type` | Example | Meaning |
|---|---|---|
| `daysBefore` | `{ "days": 60, "time": "14:00" }` | Tokyo Disney: 60 days before at 2 PM |
| `monthsBefore` | `{ "months": 3 }` | USJ: 3 months before |
| `monthlyRelease` | `{ "dayOfMonth": 10, "monthsAhead": 1, "time": "10:00" }` | Ghibli: the whole month goes on sale on the 10th of the month before |
| `lottery` | `{ "entryMonthsBefore": 3 }` | Nintendo Museum: lottery entries open 3 months before |
| `recommended` | `{ "daysBefore": 14 }` | No release date; book about 2 weeks ahead |
| `none` | `{}` | Walk in |

Update `lastVerified` whenever you re-check a rule. It's shown on the activity page.

### Photos

Put images in `public/images/` and set `"image": "/images/xyz.jpg"` on an activity, or `coverImage` on a destination, `image` on a pillar in `content/pillars.ts`, or `heroImage` in `app/page.tsx`. Anything without a photo shows an elegant typographic placeholder.

## Studio (/admin)

A private studio for making on-brand graphics: YouTube/Instagram/Pinterest thumbnails, giveaway cards and question cards, exported as PNGs at each platform's exact size. It's hidden from search engines (noindex headers and meta, not in the sitemap), has no analytics, and every page and API route needs a login.

**Set up logins** (one per person):

1. `npm run admin:user -- olumide` and type a password (12+ characters). It prints a line like `olumide=scrypt:…`, plus a session secret the first time.
2. Repeat for `tosin`.
3. In Vercel → Settings → Environment Variables, add `ADMIN_USERS` (the lines joined with commas) and `ADMIN_SESSION_SECRET`, then redeploy. Only password hashes are stored.

To remove someone, delete their entry from `ADMIN_USERS`; their session stops working immediately. To change a password, generate a new line and replace theirs.

Drafts are saved in the browser you're using. Photos from the library are kept with the draft; uploaded photos need re-adding after a reload.

**Photo library.** Drop iPhone photos (HEIC/JPEG/PNG) into `public/images/image_library/` and run `npm run photos:import` (macOS). It writes web-sized copies to `public/images/library/`, with location and camera data stripped, and lists them in `content/library.json`. The originals folder is git-ignored. Add `alt` text in `content/library.json` for any photo used on the website.



1. **Supabase**: create a project and run `supabase/schema.sql` in the SQL editor.
2. **Resend**: verify `thenovembercouple.com` as a sending domain.
3. **Vercel**: import the repo and add the env vars from `.env.example`.
4. **Reminder emails** need `/api/cron/reminders` called every 10–15 minutes with `Authorization: Bearer $CRON_SECRET`:
   - On Vercel **Pro**, add a `vercel.json` with `{"crons":[{"path":"/api/cron/reminders","schedule":"*/10 * * * *"}]}`. Vercel sends the secret automatically.
   - On the **Hobby** plan, crons run at most daily, which is too coarse for "opens in 1 hour" reminders. Use a free external scheduler (e.g. cron-job.org, or a GitHub Actions schedule) to call the URL with the header instead.
5. Optional extras:
   - The Turnstile keys add spam protection to the brand form.
   - `BEHOLD_FEED_ID` shows the latest Instagram posts on the homepage. Create a free feed at [behold.so](https://behold.so), connect the Instagram account, choose the JSON feed, and copy its ID.
   - The affiliate IDs are appended automatically to outbound links through `/go/...`.

## Content to fill in

- `content/media-kit.json`: stats, audience, partners, case studies, and the PDF link.
- `app/about/page.tsx`: your story and facts. The current text is placeholder copy.
- `content/journal/*.mdx`: posts. Two drafts are included.
- `app/privacy/page.tsx`: a template. Have it reviewed for your jurisdiction.
