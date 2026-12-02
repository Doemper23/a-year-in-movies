# A Year in Movies

A Spotify Wrapped-style recap of a year of film watching, built from a **Letterboxd** diary.
Enter a Letterboxd username and get an animated story of about 16 slides. You can page through it with taps, swipes or arrow keys,
and export it as PNG, a ZIP of every slide, or a 1080×1920 MP4 video.

> Unofficial fan project, not affiliated with Letterboxd.

## How it works

Letterboxd has no public API, so the app reads public pages on the server (Netlify Functions) and does all the maths in the browser.

| Endpoint | Source | What it returns |
|---|---|---|
| `/api/profile?user=` | `letterboxd.com/{user}/` | display name, avatar |
| `/api/diary?user=&year=&page=` | `letterboxd.com/{user}/films/diary/for/{year}/page/{n}/` | 50 diary entries per call: date, film, rating, like, rewatch, review |
| `/api/films?slugs=a,b,…` (≤12) | `letterboxd.com/film/{slug}/` | runtime, genres, director, cast, country, language, poster, community average |
| `/api/resolve?uris=` | `boxd.it/…` redirects | film slugs for CSV imports |
| `/api/img?u=` | `*.ltrbxd.com` | same-origin poster proxy, so the canvas stays exportable |

Responses are cached on Netlify's CDN for up to 30 days for film data. Film metadata is also cached in `localStorage`.

**Fallback:** if Letterboxd blocks the server or the profile is private, upload the export instead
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
npx netlify dev     # frontend + functions at http://localhost:8888
npm run dev         # frontend only (the demo works, /api does not)
npm test            # parser, statistics, CSV and function tests
npm run build
```

Deploy: connect the repo to Netlify. `netlify.toml` already holds the build settings.

## Known limits
- Only **diary** entries count. Films marked as watched without a date are not in the diary.
- Letterboxd sometimes blocks data-centre IPs (Cloudflare). If that happens, use the CSV import.
- The HTML parsers (`shared/parse.ts`) follow the current Letterboxd markup, so a site redesign can break them.
