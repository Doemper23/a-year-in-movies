import { parseFilmPage, parseProfile } from "../shared/parse";
import type { DiaryEntry, Extras, FilmMeta, Profile, ReviewItem, WatchlistItem } from "../shared/types";

export type Progress = (msg: { kind: "profile" } | { kind: "diary"; n: number; page: number } | { kind: "films" | "resolve"; done: number; total: number }) => void;

export class LoadError extends Error {
  constructor(public code: "notFound" | "blocked" | "noEntries" | "generic", detail = "") {
    super(detail || code);
  }
}

/** Fetch a Letterboxd page through the edge pass-through; the HTML is parsed here in the browser. */
async function lbHtml(path: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(`/api/lb?p=${encodeURIComponent(path)}`);
  } catch (e) {
    throw new LoadError("generic", (e as Error).message);
  }
  if (res.status === 404) throw new LoadError("notFound");
  if (res.status === 502) throw new LoadError("blocked", (await res.json().catch(() => ({}))).error);
  if (!res.ok) throw new LoadError("generic", `HTTP ${res.status}`);
  return res.text();
}

// ---- film metadata cache (per browser, optional) ----
const CACHE_KEY = "aym-films-v1";
function readCache(): Record<string, FilmMeta> {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function writeCache(c: Record<string, FilmMeta>) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {
    // Storage full or blocked — caching is only a convenience.
  }
}

async function parallel<T>(jobs: (() => Promise<T>)[], n: number): Promise<T[]> {
  const out: T[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, jobs.length) }, async () => {
      while (i < jobs.length) {
        const k = i++;
        out[k] = await jobs[k]();
      }
    }),
  );
  return out;
}


export async function fetchFilms(slugs: string[], onProgress: Progress): Promise<Record<string, FilmMeta | null>> {
  const cache = readCache();
  const result: Record<string, FilmMeta | null> = {};
  const todo = [...new Set(slugs)].filter((s) => {
    if (cache[s]) result[s] = cache[s];
    return !cache[s];
  });
  const total = todo.length;
  let done = 0;
  onProgress({ kind: "films", done, total });
  let failStreak = 0;
  await parallel(
    todo.map((slug) => async () => {
      // Stop hammering once Letterboxd is clearly refusing; the stats degrade gracefully.
      if (failStreak >= 5) {
        result[slug] = null;
      } else {
        try {
          const film = parseFilmPage(await lbHtml(`/film/${slug}/`), slug);
          result[slug] = film;
          if (film) cache[slug] = film;
          failStreak = 0;
        } catch (e) {
          result[slug] = null;
          if (e instanceof LoadError && e.code === "blocked") failStreak++;
        }
      }
      done++;
      if (done % 3 === 0 || done === total) onProgress({ kind: "films", done, total });
    }),
    6,
  );
  writeCache(cache);
  return result;
}

export interface Loaded {
  profile: Profile;
  entries: DiaryEntry[];
  films: Record<string, FilmMeta | null>;
  extras?: Extras;
}

export async function loadProfile(user: string): Promise<Profile | null> {
  try {
    return parseProfile(await lbHtml(`/${user}/`), user);
  } catch {
    return null;
  }
}

// ---------------- CSV export import ----------------

/** RFC 4180-ish CSV parser (quoted fields, escaped quotes, newlines in quotes). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()));
  if (!head) return [];
  const keys = head.map((h) => h.replace(/^﻿/, "").trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])));
}

export interface CsvBundle {
  diary: string;
  likes?: string;
  reviews?: string;
  profile?: string;
  watchlist?: string;
}

/** Letterboxd review text may carry simple HTML (<i>, <br>, links); keep plain text. */
export function cleanReview(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>\s*<p>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function entriesFromCsv(b: CsvBundle): {
  entries: DiaryEntry[];
  username: string | null;
  displayName: string | null;
  extras: Extras;
} {
  const key = (name: string, year: string) => `${name.toLowerCase()}|${year}`;
  const liked = new Set((b.likes ? parseCsv(b.likes) : []).map((r) => key(r.Name, r.Year)));
  const reviewRows = b.reviews ? parseCsv(b.reviews) : [];
  const reviewed = new Set(reviewRows.map((r) => `${key(r.Name, r.Year)}|${r["Watched Date"] || r.Date}`));
  const entries = parseCsv(b.diary)
    .filter((r) => r.Name && (r["Watched Date"] || r.Date))
    .map<DiaryEntry>((r) => {
      const date = (r["Watched Date"] || r.Date).slice(0, 10);
      const rating = Number(r.Rating);
      return {
        date,
        slug: null,
        title: r.Name,
        year: Number(r.Year) || null,
        rating: rating > 0 ? rating : null,
        liked: liked.has(key(r.Name, r.Year)),
        rewatch: /^yes$/i.test(r.Rewatch ?? ""),
        reviewed: reviewed.has(`${key(r.Name, r.Year)}|${date}`),
        uri: r["Letterboxd URI"] || null,
        tags: (r.Tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
      };
    });
  const reviews: ReviewItem[] = reviewRows
    .map((r) => ({
      date: (r["Watched Date"] || r.Date || "").slice(0, 10),
      title: r.Name,
      year: Number(r.Year) || null,
      rating: Number(r.Rating) > 0 ? Number(r.Rating) : null,
      text: cleanReview(r.Review ?? ""),
    }))
    .filter((r) => r.text && r.date);
  const watchlist: WatchlistItem[] = (b.watchlist ? parseCsv(b.watchlist) : [])
    .filter((r) => r.Name)
    .map((r) => ({ added: (r.Date ?? "").slice(0, 10), title: r.Name, year: Number(r.Year) || null }));
  const prof = b.profile ? parseCsv(b.profile)[0] : undefined;
  const displayName = [prof?.["Given Name"], prof?.["Family Name"]].filter(Boolean).join(" ") || null;
  return {
    entries,
    username: prof?.Username || null,
    displayName,
    extras: { reviews, watchlist: b.watchlist ? watchlist : null },
  };
}

export async function readExportFile(file: File): Promise<CsvBundle> {
  if (/\.zip$/i.test(file.name) || file.type.includes("zip")) {
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(file);
    const get = async (name: string) => {
      const f = Object.values(zip.files).find((x) => !x.dir && x.name.split("/").pop() === name && !x.name.includes("deleted/"));
      return f ? f.async("string") : undefined;
    };
    const diary = await get("diary.csv");
    if (!diary) throw new LoadError("generic", "diary.csv not found in the ZIP");
    // likes/films.csv lives in a subfolder; match by path.
    const likesFile = Object.values(zip.files).find((x) => /(^|\/)likes\/films\.csv$/.test(x.name));
    return {
      diary,
      likes: likesFile ? await likesFile.async("string") : undefined,
      reviews: await get("reviews.csv"),
      profile: await get("profile.csv"),
      watchlist: await get("watchlist.csv"),
    };
  }
  return { diary: await file.text() };
}

/** Resolve boxd.it links to film slugs, then fetch film details. Failures leave stats CSV-only. */
export async function enrichCsv(entries: DiaryEntry[], onProgress: Progress): Promise<Record<string, FilmMeta | null>> {
  const uris = [...new Set(entries.map((e) => e.uri).filter((u): u is string => !!u))];
  const map: Record<string, string | null> = {};
  let done = 0;
  let failures = 0;
  await parallel(
    uris.map((uri) => async () => {
      if (failures >= 5) return;
      try {
        const code = uri.replace("https://boxd.it/", "");
        const res = await fetch(`/api/lb?boxd=${encodeURIComponent(code)}`);
        const { location } = res.ok ? await res.json() : { location: null };
        map[uri] = (location as string | null)?.match(/\/film\/([^/]+)\//)?.[1] ?? null;
        if (!map[uri]) failures++;
        else failures = 0;
      } catch {
        failures++;
      }
      done++;
      if (done % 5 === 0 || done === uris.length) onProgress({ kind: "resolve", done, total: uris.length });
    }),
    6,
  );
  for (const e of entries) if (e.uri && map[e.uri]) e.slug = map[e.uri];
  const slugs = entries.map((e) => e.slug).filter((s): s is string => !!s);
  if (!slugs.length) return {};
  return fetchFilms(slugs, onProgress);
}
