import type { DiaryEntry, Extras, FilmMeta, Profile, ReviewItem, WatchlistItem } from "../shared/types";

export interface Watch extends DiaryEntry {
  film: FilmMeta | null;
}

export interface Ranked {
  name: string;
  count: number;
  /** Films behind this entry, best-rated first (for poster stacks). */
  films: Watch[];
}

export type RoleKey = "critic" | "chronicler" | "fan" | "juror" | "returner" | "explorer" | "regular";

/** Alter ego: cinephile level (1–5) + top genre flavour + a role from ratings, reviews and habits. */
export interface Persona {
  level: number;
  /** Letterboxd genre name of the top genre (English), or null. */
  genre: string | null;
  role: RoleKey;
  /** The stat that earns the "special ability" line. */
  power: { kind: "marathon" | "streak" | "reviews" | "hours"; n: number };
}

export interface Repeat {
  watch: Watch;
  /** Diary entries for this film in the wrapped year. */
  yearViews: number;
  /** Diary entries for this film across the whole export. */
  totalViews: number;
}

/** Assumed runtime when film details are missing (a typical feature runs ~1h50). */
export const AVG_RUNTIME = 110;
/** Shortest runtime that counts as a feature film for the top 10. */
export const MIN_FEATURE = 70;

export interface Wrapped {
  year: number;
  profile: Profile;
  watches: Watch[];
  count: number;
  unique: number;
  minutes: number;
  /** True when minutes are estimated from AVG_RUNTIME because runtimes are mostly unknown. */
  minutesEstimated: boolean;
  /** Share of watches with a known runtime (0–1). */
  runtimeCoverage: number;
  metaCoverage: number;
  months: number[];
  weekdays: number[]; // Mon..Sun
  busiestMonth: number;
  busiestWeekday: number;
  streak: { days: number; start: string; end: string };
  marathon: { date: string; count: number; watches: Watch[] };
  /** Longest run of days without a film, between two watch days. */
  longestBreak: { days: number; from: string; to: string } | null;
  repeats: Repeat[];
  /** Best-rated films released in the wrapped year (max 10). */
  yearTop: Watch[];
  /** Reviews written for films watched in the year, best billboard candidates first. */
  reviewPicks: ReviewItem[];
  reviewWords: number;
  watchlist: { count: number; addedThisYear: number; oldest: WatchlistItem | null; yearsToFinish: number } | null;
  /** Viewings this year of a film already seen before (rewatch flag or an earlier diary entry). */
  rewatchViews: number;
  /** Wrapped year minus the median release year of what you watched. */
  filmAge: number | null;
  /** Decade with the most watches. */
  favDecade: number | null;
  /** Share of watches released in the wrapped year itself. */
  thisYearShare: number;
  halfStars: number;
  /** The two wolves: a top-rated serious film and a liked guilty pleasure. */
  wolves: { art: Watch; light: Watch } | null;
  first: Watch;
  last: Watch;
  genres: Ranked[];
  /** Counted per viewing (rewatches included). */
  directors: Ranked[];
  writers: Ranked[];
  dops: Ranked[];
  actors: Ranked[];
  countries: Ranked[];
  languages: Ranked[];
  decades: { decade: number; count: number }[];
  oldest: Watch | null;
  /** Most recent release you watched (latest watch wins ties). */
  newest: Watch | null;
  /** Share of films with details that also carry writer or cinematographer data. */
  crewCoverage: number;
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
  persona: Persona;
  /** Characters typed in this year's reviews. */
  reviewChars: number;
  /** Distinct films seen for the first time this year. */
  firstWatches: number;
  /** Share of watches from the favourite decade, and from the last five years. */
  favDecadeShare: number;
  recentShare: number;
  /** Share of films (with language data) not primarily in English. */
  nonEnglish: number;
  languageCoverage: number;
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

const filmKey = (e: DiaryEntry) => e.slug ?? `${e.title.toLowerCase()}|${e.year}`;

/** Billboard-worthiness: short enough to read at a glance, strong opinion preferred. */
function reviewScore(r: ReviewItem): number {
  const len = r.text.length;
  let s = len >= 50 && len <= 220 ? 3 : len <= 360 ? 1 : -2;
  if (len < 25) s -= 2;
  if (r.rating === 5 || (r.rating != null && r.rating <= 1.5)) s += 2;
  else if (r.rating === 4.5 || r.rating === 2) s += 1;
  return s;
}

/** Episodes, specials and miniseries that Letterboxd lists as films: very short or very long runtimes, or episode-style titles. */
export function isSeriesLike(e: DiaryEntry, film: FilmMeta | null): boolean {
  const title = film?.title ?? e.title;
  if (/\bseason \d|\bepisode \d|\d+\.\s*évad|\bS\d{1,2}\s?E\d{1,2}\b/i.test(title)) return true;
  const rt = film?.runtime ?? e.runtime ?? null;
  return rt != null && (rt < SERIES_MAX_SHORT || rt > SERIES_MIN_LONG);
}
export const SERIES_MAX_SHORT = 40;
export const SERIES_MIN_LONG = 300;

export function computeWrapped(
  year: number,
  profile: Profile,
  entries: DiaryEntry[],
  films: Record<string, FilmMeta | null>,
  extras?: Extras,
): Wrapped {
  // Series stay out of every stat.
  entries = entries.filter((e) => !isSeriesLike(e, (e.slug && films[e.slug]) || null));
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

  const runtimeCoverage = withRuntime / watches.length;
  const minutesEstimated = runtimeCoverage < 0.5;
  if (minutesEstimated) minutes = watches.length * AVG_RUNTIME;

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

  let longestBreak: Wrapped["longestBreak"] = null;
  for (let i = 1; i < days.length; i++) {
    const gap = (Date.parse(days[i]) - Date.parse(days[i - 1])) / DAY - 1;
    if (gap > 0 && (!longestBreak || gap > longestBreak.days)) longestBreak = { days: gap, from: days[i - 1], to: days[i] };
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

  // Best ratings of the year among older releases (this year's releases get their own top 10).
  const favorites = dedupeFilms(
    watches
      .filter((w) => w.rating != null && (w.film?.year ?? w.year ?? 0) < year)
      .sort((a, b) => b.rating! - a.rating! || (a.film?.title ?? a.title).localeCompare(b.film?.title ?? b.title, undefined, { sensitivity: "base" })),
  ).slice(0, 9);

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
  const writers = rank(withMeta, (w) => w.film!.writers ?? []);
  const dops = rank(withMeta, (w) => w.film!.dop ?? []);
  const actors = rank(withMeta, (w) => w.film!.cast.slice(0, 8));
  const countries = rank(withMeta, (w) => w.film!.countries.slice(0, 1), 50);
  const languages = rank(withMeta, (w) => w.film!.languages.slice(0, 1), 50);

  const rewatches = watches.filter((w) => w.rewatch).length;

  // Films seen more than once this year, or rewatched; with all-time counts from the whole diary.
  const totalViews = new Map<string, number>();
  for (const e of entries) totalViews.set(filmKey(e), (totalViews.get(filmKey(e)) ?? 0) + 1);
  const yearGroups = new Map<string, Watch[]>();
  for (const w of watches) {
    if (!yearGroups.has(filmKey(w))) yearGroups.set(filmKey(w), []);
    yearGroups.get(filmKey(w))!.push(w);
  }
  const repeats: Repeat[] = [...yearGroups.entries()]
    .filter(([, ws]) => ws.length >= 2 || ws.some((w) => w.rewatch))
    .map(([k, ws]) => ({ watch: ws[ws.length - 1], yearViews: ws.length, totalViews: Math.max(totalViews.get(k) ?? 0, ws.length + (ws[0].rewatch ? 1 : 0)) }))
    .sort((a, b) => b.yearViews - a.yearViews || b.totalViews - a.totalViews || (b.watch.rating ?? 0) - (a.watch.rating ?? 0))
    .slice(0, 5);

  // This year's releases, your ranking.
  const yearTop = [...yearGroups.values()]
    .map((ws) => ws.reduce((best, w) => ((w.rating ?? -1) > (best.rating ?? -1) ? w : best)))
    // Features only: short episodes and specials that Letterboxd lists as films stay out.
    .filter((w) => (w.film?.year ?? w.year) === year && w.rating != null && (w.film?.runtime ?? w.runtime ?? 999) >= MIN_FEATURE)
    .sort(
      (a, b) =>
        b.rating! - a.rating! ||
        Number(b.liked) - Number(a.liked) ||
        (yearGroups.get(filmKey(b))!.length - yearGroups.get(filmKey(a))!.length) ||
        a.date.localeCompare(b.date),
    )
    .slice(0, 10);

  const yearReviews = (extras?.reviews ?? []).filter((r) => r.date.startsWith(String(year)));
  const reviewPicks = [...yearReviews].sort((a, b) => reviewScore(b) - reviewScore(a) || b.text.length - a.text.length);
  const reviewWords = yearReviews.reduce((n, r) => n + r.text.split(/\s+/).filter(Boolean).length, 0);

  let watchlist: Wrapped["watchlist"] = null;
  if (extras?.watchlist) {
    const wl = extras.watchlist;
    const oldest = wl.filter((x) => x.added).sort((a, b) => a.added.localeCompare(b.added))[0] ?? null;
    watchlist = {
      count: wl.length,
      addedThisYear: wl.filter((x) => x.added.startsWith(String(year))).length,
      oldest,
      yearsToFinish: wl.length / watches.length,
    };
  }

  // A viewing counts as a rewatch if flagged, or if the same film appears earlier in the diary.
  const firstSeen = new Map<string, string>();
  for (const e of entries) {
    const k = filmKey(e);
    if (!firstSeen.has(k) || e.date < firstSeen.get(k)!) firstSeen.set(k, e.date);
  }
  const seenOnce = new Set<string>();
  let rewatchViews = 0;
  for (const w of watches) {
    const k = filmKey(w);
    if (w.rewatch || firstSeen.get(k)! < w.date || seenOnce.has(k)) rewatchViews++;
    seenOnce.add(k);
  }

  const releaseYears = withYear.map((w) => (w.film?.year ?? w.year)!).sort((a, b) => a - b);
  const filmAge = releaseYears.length ? year - releaseYears[Math.floor(releaseYears.length / 2)] : null;
  const favDecade = decades.length ? decades.reduce((a, b) => (b.count > a.count ? b : a)).decade : null;
  const thisYearShare = withYear.length ? withYear.filter((w) => (w.film?.year ?? w.year) === year).length / withYear.length : 0;

  // Two wolves. The serious side needs real evidence: film details, a serious genre and no light one,
  // your 4+ stars and a strong community average; long, older and non-English films score higher.
  const SERIOUS = /^(drama|documentary|history|war)$/i;
  const LIGHT = /^(comedy|action|horror|animation|family|romance|adventure|fantasy|music|tv movie)$/i;
  const uniqueW = dedupeFilms([...watches].reverse());
  const artScore = (w: Watch) => {
    const f = w.film!;
    return (
      w.rating! * 2 +
      (f.avgRating ?? 3) +
      Math.min(f.runtime ?? 100, 200) / 60 +
      (f.year && f.year < 1980 ? 1 : 0) +
      (f.languages[0] && f.languages[0] !== "English" ? 0.5 : 0)
    );
  };
  const art =
    uniqueW
      .filter(
        (w) =>
          w.film &&
          w.rating != null &&
          w.rating >= 4 &&
          (w.film.avgRating ?? 0) >= 3.6 &&
          w.film.genres.some((g) => SERIOUS.test(g)) &&
          !w.film.genres.some((g) => LIGHT.test(g)),
      )
      .sort((a, b) => artScore(b) - artScore(a))[0] ?? null;
  const lightPool = uniqueW.filter((w) => w.film && w.liked && w.slug !== art?.slug && w.film.genres.some((g) => LIGHT.test(g)));
  const lightScore = (w: Watch) => w.film?.avgRating ?? w.rating ?? 5;
  const light = lightPool.sort((a, b) => lightScore(a) - lightScore(b))[0] ?? null;
  const wolves = art && light && lightScore(light) <= (art.film!.avgRating ?? 5) - 0.5 ? { art, light } : null;
  const withLang = withMeta.filter((w) => w.film!.languages.length);
  const nonEnglish = withLang.length ? withLang.filter((w) => w.film!.languages[0] !== "English").length / withLang.length : 0;

  const reviewCount = Math.max(watches.filter((w) => w.reviewed).length, yearReviews.length);
  const reviewShare = reviewCount / watches.length;
  const rewatchShare = rewatchViews / watches.length;
  let role: RoleKey = "regular";
  if (reviewShare >= 0.3 && avgRating != null && avgRating < 3.2) role = "critic";
  else if (reviewShare >= 0.3) role = "chronicler";
  else if (ratedW.length >= 10 && avgRating! >= 3.9) role = "fan";
  else if (ratedW.length >= 10 && avgRating! < 3) role = "juror";
  else if (rewatchShare >= 0.25) role = "returner";
  else if (nonEnglish >= 0.4 || countries.length >= 15) role = "explorer";
  const n = watches.length;
  let level = n < 30 ? 1 : n < 80 ? 2 : n < 150 ? 3 : n < 250 ? 4 : 5;
  // Depth counts too: lots of reviews, subtitles or old films push you up a notch.
  if (level < 5 && (reviewShare >= 0.3 || nonEnglish >= 0.35 || (filmAge ?? 0) >= 25)) level++;
  const hours = Math.round(minutes / 60);
  const power: Persona["power"] =
    marathon.count >= 4
      ? { kind: "marathon", n: marathon.count }
      : streak.days >= 7
        ? { kind: "streak", n: streak.days }
        : reviewCount >= 20
          ? { kind: "reviews", n: reviewCount }
          : { kind: "hours", n: hours };
  const persona: Persona = { level, genre: genres[0]?.name ?? null, role, power };

  const firstWatches = [...yearGroups.entries()].filter(([k, ws]) => firstSeen.get(k)! >= `${year}-01-01` && !ws[0].rewatch).length;
  const favDecadeShare = favDecade != null && withYear.length ? (decadeMap.get(favDecade) ?? 0) / withYear.length : 0;
  const recentShare = withYear.length ? withYear.filter((w) => (w.film?.year ?? w.year)! >= year - 4).length / withYear.length : 0;
  const reviewChars = yearReviews.reduce((c, r) => c + r.text.length, 0);

  return {
    year,
    profile,
    watches,
    count: watches.length,
    unique: dedupeFilms(watches).length,
    minutes,
    minutesEstimated,
    runtimeCoverage,
    metaCoverage: withMeta.length / watches.length,
    months,
    weekdays,
    busiestMonth: argmax(months),
    busiestWeekday: argmax(weekdays),
    streak,
    marathon,
    longestBreak,
    repeats,
    yearTop,
    reviewPicks,
    reviewWords,
    watchlist,
    rewatchViews,
    filmAge,
    favDecade,
    thisYearShare,
    halfStars: ratingHist[0],
    wolves,
    first: watches[0],
    last: watches[watches.length - 1],
    genres,
    directors,
    writers,
    dops,
    actors,
    countries,
    languages,
    decades,
    oldest,
    newest: withYear.length ? withYear.reduce((a, b) => ((b.film?.year ?? b.year)! >= (a.film?.year ?? a.year)! ? b : a)) : null,
    crewCoverage: withMeta.length ? withMeta.filter((w) => w.film!.writers?.length || w.film!.dop?.length).length / withMeta.length : 0,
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
    reviews: reviewCount,
    persona,
    reviewChars,
    firstWatches,
    favDecadeShare,
    recentShare,
    nonEnglish,
    languageCoverage: withMeta.length ? withLang.length / withMeta.length : 0,
  };
}
