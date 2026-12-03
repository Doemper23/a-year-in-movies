# A Year in Movies

A Spotify Wrapped-style recap of a year of film watching, built from a **Letterboxd** data export.
Upload the export ZIP (Letterboxd → Settings → Data → Export your data) and get an animated story of about 20 slides. You can page through it with taps, swipes or arrow keys,
and export it as PNG, a ZIP of every slide, or a 1080×1920 MP4 video.

> Unofficial fan project, not affiliated with Letterboxd.

## How it works

The export is read **in the browser**: `diary.csv` (every logged watch), `reviews.csv` (review text),
`watchlist.csv`, `likes/films.csv` and `profile.csv`. Film details the export lacks (poster, runtime, genres, people, countries,
community average) come from Letterboxd's public film pages.

Letterboxd has no public API, and it blocks requests from AWS Lambda (where regular Netlify Functions run).
So the app uses a thin **Netlify Edge Function** (`netlify/edge-functions/lb.ts`, Deno, on Netlify's edge network).
The edge function only passes pages through; the **browser parses the HTML** (`shared/parse.ts`).
If film details can't be fetched, the story still works from the export alone; hours are then estimated at 1h50 per film and labelled as an estimate.
Looking a user up by username was removed: Letterboxd blocked profile and diary pages.

`/api/lb` accepts only these request shapes:

| Query | Upstream | Used for |
|---|---|---|
| `?p=/{user}/` | profile page | display name, avatar |
| `?p=/film/{slug}/` | film page | runtime, genres, director, cast, country, language, poster, community average |
| `?boxd={code}` | `boxd.it` redirect | film slugs for CSV imports |
| `?img={url}` | `*.ltrbxd.com` | same-origin posters, so the canvas stays exportable |

Responses are cached on Netlify's CDN (film pages and images for 30 days, a past year's diary for a day).
Film data is also cached in the browser's `localStorage`.

### Stats on the slides
Order: intro · film count (as a share of the year's evenings) · **opening scene** (the first logged film on a
clapperboard) · **peak season** (busiest month, favourite weekday, total hours) · rhythm (streak, busiest day,
longest break) · **on repeat** (rewatch views, the most-watched comfort films on VHS tapes) · top 10 of the year's
releases · genres · **cast and crew** (top director and top actor) · **film age** (current year minus the median
release year, decade bars; a "fresh" variant when at least half the films came out this year) · countries ·
**strictness index** (copy depends on the average: below 3.0, 3.0–4.0, above 4.0) · favourites · **two wolves**
(the best-rated drama/documentary vs. the lowest-regarded liked genre film) · review billboard · **watchlist** ·
habits · movie personality · summary card.

Copy style: dry, no exclamation marks, numbers over adjectives.

Limits: the export has no like counts, so the billboard picks the most quotable review, not the most popular.
`watchlist.csv` only holds films still waiting, so "how many of this year's saves were actually watched" cannot be
computed; the slide shows the saves still waiting from this year (or the full list).

### Rendering and export
Each slide is a pure function `draw(ctx, t)` on a 1080×1920 canvas. Playback and export therefore produce identical frames:
- **PNG / ZIP**: the final frame of each slide.
- **Video**: frame-exact H.264 MP4 through WebCodecs and `mp4-muxer`, which runs faster than real time. Browsers without WebCodecs fall back to real-time recording with `MediaRecorder` (WebM or MP4).

## Development

```bash
npm install
npx netlify dev     # frontend + edge function at http://localhost:8888
npm run dev         # frontend only (the demo works; film details need /api/lb)
npm test            # parser, statistics and CSV tests
npm run test:edge   # edge function tests (needs Deno)
npm run build
```

Deploy: connect the repo to Netlify. `netlify.toml` already holds the build settings.

## Known limits
- Only **diary** entries count. Films marked as watched without a date are not in the diary.
- The export carries no like counts for reviews, so "most popular review" is not available; the billboard picks the most quotable one instead.
- Letterboxd blocks many data-centre IPs (Cloudflare). Film pages currently come through Netlify's edge; if that stops, the story falls back to export-only stats.
- The HTML parsers (`shared/parse.ts`) follow the current Letterboxd markup, so a site redesign can break them.
