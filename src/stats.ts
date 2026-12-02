import type { DiaryEntry, FilmMeta, Profile } from "../shared/types";

export interface Watch extends DiaryEntry {
  film: FilmMeta | null;
}

export interface Ranked {
  name: string;
  count: number;
  /** Films behind this entry, best-rated first (for poster stacks). */
  films: Watch[];
}

export type PersonaKey =
  | "marathoner"
  | "timeTraveler"
  | "globetrotter"
  | "critic"
  | "enthusiast"
  | "comfort"
  | "fresh"
  | "loyal"
  | "omnivore";

export interface Wrapped {
  year: number;
  profile: Profile;
  watches: Watch[];
  count: number;
  unique: number;
  minutes: number;
  /** Share of watches with a known runtime (0–1). */
  runtimeCoverage: number;
  metaCoverage: number;
  months: number[];
  weekdays: number[]; // Mon..Sun
  busiestMonth: number;
  busiestWeekday: number;
  streak: { days: number; start: string; end: string };
  marathon: { date: string; count: number; watches: Watch[] };
  first: Watch;
  last: Watch;
  genres: Ranked[];
  directors: Ranked[];
  actors: Ranked[];
  countries: Ranked[];
  languages: Ranked[];
  decades: { decade: number; count: number }[];
  oldest: Watch | null;
  freshShare: number;
  rated: number;
  avgRating: number | null;
  ratingHist: number[]; // index 0 → 0.5★ … 9 → 5★
  fiveStars: number;
  favorites: Watch[];
  unpopular: { watch: Watch; diff: number } | null;
  underrated: { watch: Watch; diff: number } | null;
  hiddenGem: Watch | null;
  liked: number;
  rewatches: number;
  reviews: number;
  persona: PersonaKey;
}

const DAY = 86400000;

function rank(watches: Watch[], key: (w: Watch) => string[], limit = 10): Ranked[] {
  const map = new Map<string, Watch[]>();
  for (const w of watches) {
    for (const k of new Set(key(w))) {
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(w);
    }
  }
  return [...map.entries()]
    .map(([name, films]) => ({
      name,
      count: films.length,
      films: dedupeFilms(films).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit);
}

function dedupeFilms(ws: Watch[]): Watch[] {
  const seen = new Set<string>();
  return ws.filter((w) => {
    const k = w.slug ?? `${w.title}|${w.year}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function argmax(xs: number[]): number {
  return xs.reduce((best, x, i) => (x > xs[best] ? i : best), 0);
}

export function computeWrapped(
  year: number,
  profile: Profile,
  entries: DiaryEntry[],
  films: Record<string, FilmMeta | null>,
): Wrapped {
  const watches: Watch[] = entries
    .filter((e) => e.date.startsWith(String(year)))
    .map((e) => ({ ...e, film: (e.slug && films[e.slug]) || null }))
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!watches.length) throw new Error("NO_ENTRIES");

  const withMeta = watches.filter((w) => w.film);
  let minutes = 0;
  let withRuntime = 0;
  for (const w of watches) {
    const rt = w.film?.runtime ?? w.runtime ?? null;
    if (rt) {
      minutes += rt;
      withRuntime++;
    }
  }

  const months = Array(12).fill(0);
  const weekdays = Array(7).fill(0);
  const byDay = new Map<string, Watch[]>();
  for (const w of watches) {
    const d = new Date(w.date + "T12:00:00Z");
    months[d.getUTCMonth()]++;
    weekdays[(d.getUTCDay() + 6) % 7]++;
    if (!byDay.has(w.date)) byDay.set(w.date, []);
    byDay.get(w.date)!.push(w);
  }

  // Longest run of consecutive days with at least one film.
  const days = [...byDay.keys()].sort();
  let streak = { days: 1, start: days[0], end: days[0] };
  let runStart = days[0];
  let runLen = 1;
  for (let i = 1; i < days.length; i++) {
    const gap = (Date.parse(days[i]) - Date.parse(days[i - 1])) / DAY;
    if (gap === 1) runLen++;
    else {
      runLen = 1;
      runStart = days[i];
    }
    if (runLen > streak.days) streak = { days: runLen, start: runStart, end: days[i] };
  }

  let marathon = { date: days[0], count: 0, watches: [] as Watch[] };
  for (const [date, ws] of byDay) if (ws.length > marathon.count) marathon = { date, count: ws.length, watches: ws };

  const decadeMap = new Map<number, number>();
  for (const w of watches) {
    const y = w.film?.year ?? w.year;
    if (y) decadeMap.set(Math.floor(y / 10) * 10, (decadeMap.get(Math.floor(y / 10) * 10) ?? 0) + 1);
  }
  const decades = [...decadeMap.entries()].map(([decade, count]) => ({ decade, count })).sort((a, b) => a.decade - b.decade);

  const withYear = watches.filter((w) => w.film?.year ?? w.year);
  const oldest = withYear.length
    ? withYear.reduce((a, b) => ((a.film?.year ?? a.year)! <= (b.film?.year ?? b.year)! ? a : b))
    : null;
  const freshShare = withYear.length
    ? withYear.filter((w) => (w.film?.year ?? w.year)! >= year - 1).length / withYear.length
    : 0;

  const ratedW = watches.filter((w) => w.rating != null);
  const ratingHist = Array(10).fill(0);
  for (const w of ratedW) ratingHist[Math.round(w.rating! * 2) - 1]++;
  const avgRating = ratedW.length ? ratedW.reduce((s, w) => s + w.rating!, 0) / ratedW.length : null;

  const favorites = dedupeFilms(
    [...watches].sort(
      (a, b) =>
        (b.rating ?? 0) - (a.rating ?? 0) ||
        Number(b.liked) - Number(a.liked) ||
        (b.film?.avgRating ?? 0) - (a.film?.avgRating ?? 0),
    ),
  )
    .filter((w) => w.rating != null || w.liked)
    .slice(0, 9);

  // Opinions vs the community average (needs a rating and enough votes to mean something).
  const comparable = ratedW.filter((w) => w.film?.avgRating && (w.film.ratingCount ?? 0) >= 500);
  let unpopular: Wrapped["unpopular"] = null;
  let underrated: Wrapped["underrated"] = null;
  for (const w of comparable) {
    const diff = w.rating! - w.film!.avgRating!;
    if (diff <= -1 && (!unpopular || diff < unpopular.diff)) unpopular = { watch: w, diff };
    if (diff >= 1 && (!underrated || diff > underrated.diff)) underrated = { watch: w, diff };
  }
  const gems = ratedW
    .filter((w) => w.rating! >= 4 && w.film?.ratingCount != null && w.film.ratingCount < 20000)
    .sort((a, b) => b.rating! - a.rating! || a.film!.ratingCount! - b.film!.ratingCount!);
  const hiddenGem = gems[0] ?? null;

  const genres = rank(withMeta, (w) => w.film!.genres);
  const directors = rank(withMeta, (w) => w.film!.directors);
  const actors = rank(withMeta, (w) => w.film!.cast.slice(0, 6));
  const countries = rank(withMeta, (w) => w.film!.countries.slice(0, 1), 50);
  const languages = rank(withMeta, (w) => w.film!.languages.slice(0, 1), 50);

  const rewatches = watches.filter((w) => w.rewatch).length;
  const ws = {
    count: watches.length,
    median: (() => {
      const ys = withYear.map((w) => (w.film?.year ?? w.year)!).sort((a, b) => a - b);
      return ys.length ? ys[Math.floor(ys.length / 2)] : year;
    })(),
  };
  const nonEnglish = withMeta.length
    ? withMeta.filter((w) => w.film!.languages[0] && w.film!.languages[0] !== "English").length / withMeta.length
    : 0;
  const topGenreShare = genres[0] && withMeta.length ? genres[0].count / withMeta.length : 0;

  let persona: PersonaKey = "omnivore";
  if (ws.count >= 250) persona = "marathoner";
  else if (ws.median <= year - 30) persona = "timeTraveler";
  else if (nonEnglish >= 0.4 || countries.length >= 15) persona = "globetrotter";
  else if (ratedW.length >= 10 && avgRating! <= 2.9) persona = "critic";
  else if (ratedW.length >= 10 && avgRating! >= 4.0) persona = "enthusiast";
  else if (rewatches / ws.count >= 0.25) persona = "comfort";
  else if (freshShare >= 0.5) persona = "fresh";
  else if (topGenreShare >= 0.45) persona = "loyal";

  return {
    year,
    profile,
    watches,
    count: watches.length,
    unique: dedupeFilms(watches).length,
    minutes,
    runtimeCoverage: withRuntime / watches.length,
    metaCoverage: withMeta.length / watches.length,
    months,
    weekdays,
    busiestMonth: argmax(months),
    busiestWeekday: argmax(weekdays),
    streak,
    marathon,
    first: watches[0],
    last: watches[watches.length - 1],
    genres,
    directors,
    actors,
    countries,
    languages,
    decades,
    oldest,
    freshShare,
    rated: ratedW.length,
    avgRating,
    ratingHist,
    fiveStars: ratingHist[9],
    favorites,
    unpopular,
    underrated,
    hiddenGem,
    liked: watches.filter((w) => w.liked).length,
    rewatches,
    reviews: watches.filter((w) => w.reviewed).length,
    persona,
  };
}
