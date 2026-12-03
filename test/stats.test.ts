import { describe, expect, it } from "vitest";
import { cleanReview, entriesFromCsv, parseCsv } from "../src/data";
import { computeWrapped, isSeriesLike } from "../src/stats";
import type { DiaryEntry, FilmMeta } from "../shared/types";

const film = (slug: string, o: Partial<FilmMeta> = {}): FilmMeta => ({
  slug, title: slug, year: 2000, runtime: 100, poster: null, backdrop: null, directors: ["D"], cast: ["A"],
  genres: ["Drama"], countries: ["USA"], languages: ["English"], avgRating: 3.5, ratingCount: 50000, ...o,
});
const e = (date: string, slug: string, o: Partial<DiaryEntry> = {}): DiaryEntry => ({
  date, slug, title: slug, year: 2000, rating: 3, liked: false, rewatch: false, reviewed: false, ...o,
});
const profile = { username: "u", displayName: "U", avatar: null };

describe("computeWrapped", () => {
  const entries = [
    e("2025-12-31", "old"),
    e("2026-01-05", "a", { rating: 5, liked: true }),
    e("2026-01-06", "b", { rating: 1 }),
    e("2026-01-07", "c"),
    e("2026-01-07", "a", { rewatch: true, rating: 4.5 }),
    e("2026-03-10", "d", { rating: null, reviewed: true }),
  ];
  const films = {
    a: film("a", { directors: ["X"], genres: ["Horror", "Drama"], runtime: 90 }),
    b: film("b", { avgRating: 4.2, ratingCount: 900 }),
    c: film("c", { directors: ["X"], year: 1950, runtime: null }),
    d: null,
  };
  const w = computeWrapped(2026, profile, entries, films);

  it("filters by year and counts", () => {
    expect(w.count).toBe(5);
    expect(w.unique).toBe(4);
    expect(w.rewatches).toBe(1);
    expect(w.liked).toBe(1);
    expect(w.reviews).toBe(1);
  });
  it("sums known runtimes and reports coverage", () => {
    expect(w.minutes).toBe(90 + 100 + 90);
    expect(w.runtimeCoverage).toBeCloseTo(3 / 5);
    expect(w.metaCoverage).toBeCloseTo(4 / 5);
  });
  it("finds streak, marathon and months", () => {
    expect(w.streak).toEqual({ days: 3, start: "2026-01-05", end: "2026-01-07" });
    expect(w.marathon.count).toBe(2);
    expect(w.marathon.date).toBe("2026-01-07");
    expect(w.months[0]).toBe(4);
    expect(w.months[2]).toBe(1);
  });
  it("ranks people and genres", () => {
    expect(w.directors[0]).toMatchObject({ name: "X", count: 3 });
    expect(w.genres[0]).toMatchObject({ name: "Drama", count: 4 });
    expect(w.oldest?.slug).toBe("c");
  });
  it("computes ratings and opinions", () => {
    expect(w.rated).toBe(4);
    expect(w.avgRating).toBeCloseTo((5 + 1 + 3 + 4.5) / 4);
    expect(w.fiveStars).toBe(1);
    expect(w.unpopular?.watch.slug).toBe("b");
    expect(w.favorites[0].slug).toBe("a");
  });
  it("finds repeats with all-time counts and the year's top releases", () => {
    const w2 = computeWrapped(2026, profile, [...entries, e("2024-05-01", "a")], {
      ...films,
      a: film("a", { year: 2026 }),
      b: film("b", { year: 2026 }),
    });
    expect(w2.repeats[0]).toMatchObject({ yearViews: 2, totalViews: 3 });
    expect(w2.repeats[0].watch.slug).toBe("a");
    expect(w2.yearTop.map((x) => x.slug)).toEqual(["a", "b"]);
    expect(w2.yearTop[0].rating).toBe(5);
  });
  it("estimates minutes when runtimes are mostly unknown", () => {
    const w3 = computeWrapped(2026, profile, entries, {});
    expect(w3.minutesEstimated).toBe(true);
    expect(w3.minutes).toBe(5 * 110);
  });
  it("finds the longest break and picks reviews and watchlist pace", () => {
    expect(w.longestBreak).toEqual({ days: 61, from: "2026-01-07", to: "2026-03-10" });
    const w4 = computeWrapped(2026, profile, entries, films, {
      reviews: [
        { date: "2026-01-05", title: "a", year: 2000, rating: 3, text: "ok" },
        { date: "2026-01-06", title: "b", year: 2000, rating: 1, text: "A truly spectacular disaster, I laughed for the whole two hours." },
        { date: "2025-01-06", title: "old", year: 2000, rating: 5, text: "Not this year, should be ignored entirely." },
      ],
      watchlist: [
        { added: "2021-01-01", title: "Old one", year: 1990 },
        { added: "2025-01-01", title: "New one", year: 2025 },
      ],
    });
    expect(w4.reviewPicks.map((r) => r.title)).toEqual(["b", "a"]);
    expect(w4.reviewWords).toBe(1 + 11);
    expect(w4.watchlist).toEqual({ count: 2, addedThisYear: 0, oldest: { added: "2021-01-01", title: "Old one", year: 1990 }, yearsToFinish: 2 / 5 });
  });
  it("throws without entries for the year", () => {
    expect(() => computeWrapped(2024, profile, entries, films)).toThrow("NO_ENTRIES");
  });
});

describe("CSV import", () => {
  it("parses quoted CSV", () => {
    expect(parseCsv('A,B\n"x, ""y""",2\r\n')).toEqual([{ A: 'x, "y"', B: "2" }]);
  });
  it("builds diary entries and joins likes/reviews", () => {
    const diary = `Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date
2026-02-03,"Paris, Texas",1984,https://boxd.it/abc,4.5,Yes,,2026-02-01
2026-02-04,Heat,1995,https://boxd.it/def,,,,2026-02-04`;
    const likes = `Date,Name,Year,Letterboxd URI\n2026-02-03,"Paris, Texas",1984,https://boxd.it/zz`;
    const reviews = `Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date\n2026-02-04,Heat,1995,https://boxd.it/q,,,"Great",,2026-02-04`;
    const watchlist = `Date,Name,Year,Letterboxd URI\n2020-03-01,Stalker,1979,https://boxd.it/w`;
    const profile = `Date Joined,Username,Given Name,Family Name\n2015-01-01,bob,Bob,Smith`;
    const { entries, extras, username, displayName } = entriesFromCsv({ diary, likes, reviews, watchlist, profile });
    expect(entries).toEqual([
      { date: "2026-02-01", slug: null, title: "Paris, Texas", year: 1984, rating: 4.5, liked: true, rewatch: true, reviewed: false, uri: "https://boxd.it/abc", tags: [] },
      { date: "2026-02-04", slug: null, title: "Heat", year: 1995, rating: null, liked: false, rewatch: false, reviewed: true, uri: "https://boxd.it/def", tags: [] },
    ]);
    expect(extras.reviews).toEqual([{ date: "2026-02-04", title: "Heat", year: 1995, rating: null, text: "Great" }]);
    expect(extras.watchlist).toEqual([{ added: "2020-03-01", title: "Stalker", year: 1979 }]);
    expect([username, displayName]).toEqual(["bob", "Bob Smith"]);
  });
  it("strips HTML from review text", () => {
    expect(cleanReview("<p>So <i>good</i>.</p><p>Really &amp; truly<br/>great</p>")).toBe("So good. Really & truly great");
  });
});

import { huArticle, huDecade } from "../src/i18n";
describe("hungarian helpers", () => {
  it("picks a/az", () => {
    expect(huArticle("Amélie")).toBe("az");
    expect(huArticle("Tenet")).toBe("a");
    expect(huArticle("1917")).toBe("az");
    expect(huArticle("5x2")).toBe("az");
  });
  it("names decades", () => {
    expect(huDecade(1990)).toBe("az 1990-es");
    expect(huDecade(2020)).toBe("a 2020-as");
  });
});

describe("round 6 rules", () => {
  const entries = [
    e("2026-02-01", "feat", { year: 2026, rating: 4 }),
    e("2026-02-02", "special", { year: 2026, rating: 5 }),
    e("2026-02-03", "zeta", { year: 1999, rating: 5 }),
    e("2026-02-04", "alpha", { year: 2001, rating: 5 }),
    e("2026-02-05", "mid", { year: 2010, rating: 4.5 }),
    e("2025-05-05", "mid", { year: 2010, rating: 4 }),
    e("2026-02-06", "mid", { year: 2010, rating: 4.5 }),
  ];
  const films = {
    feat: film("feat", { year: 2026, runtime: 120, writers: ["W"], dop: ["P"] }),
    special: film("special", { year: 2026, runtime: 31 }),
    zeta: film("zeta", { year: 1999, writers: ["W"], dop: ["P"] }),
    alpha: film("alpha", { year: 2001 }),
    mid: film("mid", { year: 2010 }),
  };
  const w = computeWrapped(2026, profile, entries, films);

  it("keeps series and specials out of every stat", () => {
    expect(w.yearTop.map((x) => x.slug)).toEqual(["feat"]);
    expect(w.watches.some((x) => x.slug === "special")).toBe(false);
    expect(isSeriesLike(e("2026-01-01", "x", { title: "Show: Season 2" }), null)).toBe(true);
    expect(isSeriesLike(e("2026-01-01", "x"), film("x", { runtime: 600 }))).toBe(true);
    expect(isSeriesLike(e("2026-01-01", "x"), film("x", { runtime: 95 }))).toBe(false);
  });
  it("orders older favourites by stars, then title", () => {
    expect(w.favorites.map((x) => x.slug)).toEqual(["alpha", "zeta", "mid"]);
  });
  it("counts crew per viewing and first-time watches", () => {
    expect(w.writers[0]).toMatchObject({ name: "W", count: 2 });
    expect(w.dops[0]).toMatchObject({ name: "P", count: 2 });
    expect(w.directors[0].count).toBe(5);
    expect(w.firstWatches).toBe(3);
  });
  it("builds a persona", () => {
    expect(w.persona.level).toBeGreaterThanOrEqual(1);
    expect(w.persona.genre).toBe("Drama");
  });
});

describe("two wolves", () => {
  const entries = [
    e("2026-03-01", "seventh", { rating: 4.5 }),
    e("2026-03-02", "romcom", { rating: 4.5 }),
    e("2026-03-03", "dumb", { rating: 3, liked: true }),
  ];
  const films = {
    seventh: film("seventh", { genres: ["Drama"], avgRating: 4.2, runtime: 96, year: 1957, languages: ["Swedish"] }),
    romcom: film("romcom", { genres: ["Drama", "Comedy"], avgRating: 4.4 }),
    dumb: film("dumb", { genres: ["Action"], avgRating: 2.1 }),
  };
  const w = computeWrapped(2026, profile, entries, films);
  it("picks a purely serious film against a liked light one", () => {
    expect(w.wolves?.art.slug).toBe("seventh");
    expect(w.wolves?.light.slug).toBe("dumb");
  });
});
