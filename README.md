# A Year in Movies

A Spotify Wrapped-style recap of a year of film watching, built from a **Letterboxd** diary.
Enter a Letterboxd username and get an animated story of about 16 slides. You can page through it with taps, swipes or arrow keys,
and export it as PNG, a ZIP of every slide, or a 1080×1920 MP4 video.

> Unofficial fan project, not affiliated with Letterboxd.

## How it works

Letterboxd has no public API, and it blocks requests from AWS Lambda (where regular Netlify Functions run).
So the app uses a thin **Netlify Edge Function** (`netlify/edge-functions/lb.ts`, Deno, on Netlify's edge network).
The edge function only passes pages through; the **browser parses the HTML** (`shared/parse.ts`) and computes the stats.

`/api/lb` accepts only these request shapes:

| Query | Upstream | Used for |
|---|---|---|
| `?p=/{user}/` | profile page | display name, avatar |
| `?p=/{user}/films/diary/for/{year}/page/{n}/` | diary (50 entries per page) | date, film, rating, like, rewatch, review |
| `?p=/film/{slug}/` | film page | runtime, genres, director, cast, country, language, poster, community average |
| `?boxd={code}` | `boxd.it` redirect | film slugs for CSV imports |
| `?img={url}` | `*.ltrbxd.com` | same-origin posters, so the canvas stays exportable |

Responses are cached on Netlify's CDN (film pages and images for 30 days, a past year's diary for a day).
Film data is also cached in the browser's `localStorage`.

**Fallback:** if Letterboxd blocks the request or the profile is private, upload the export instead
(Letterboxd → Settings → Data → Export your data, `.zip` or `diary.csv`).

### Stats on the slides
Film count and hours, first and last film, months, weekday, longest streak, busiest single day, genres,
directors, actors, decades and the oldest film, countries and languages, rating distribution, favourites,
an unpopular opinion against the community average, a hidden gem, likes, rewatches, reviews, a movie
personality, and a summary card.

### Rendering and export
Each slide is a pure function `draw(ctx, t)` on a 1080×1920 canvas. Playback and export therefore produce identical frames:
- **PNG / ZIP**: the final frame of each slide.
- **Video**: frame-exact H.264 MP4 through WebCodecs and `mp4-muxer`, which runs faster than real time. Browsers without WebCodecs fall back to real-time recording with `MediaRecorder` (WebM or MP4).

## Development

```bash
npm install
npx netlify dev     # frontend + edge function at http://localhost:8888
npm run dev         # frontend only (the demo works, /api/lb does not)
npm test            # parser, statistics and CSV tests
npm run test:edge   # edge function tests (needs Deno)
npm run build
```

Deploy: connect the repo to Netlify. `netlify.toml` already holds the build settings.

## Known limits
- Only **diary** entries count. Films marked as watched without a date are not in the diary.
- Letterboxd blocks many data-centre IPs (Cloudflare). It blocks AWS Lambda; whether it lets Netlify's edge through can change. If it is blocked, use the CSV import.
- The HTML parsers (`shared/parse.ts`) follow the current Letterboxd markup, so a site redesign can break them.
