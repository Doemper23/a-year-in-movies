import { describe, expect, it } from "vitest";
import { entriesFromCsv, parseCsv } from "../src/data";
import { computeWrapped } from "../src/stats";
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
    const { entries } = entriesFromCsv({ diary, likes, reviews });
    expect(entries).toEqual([
      { date: "2026-02-01", slug: null, title: "Paris, Texas", year: 1984, rating: 4.5, liked: true, rewatch: true, reviewed: false, uri: "https://boxd.it/abc" },
      { date: "2026-02-04", slug: null, title: "Heat", year: 1995, rating: null, liked: false, rewatch: false, reviewed: true, uri: "https://boxd.it/def" },
    ]);
  });
});
