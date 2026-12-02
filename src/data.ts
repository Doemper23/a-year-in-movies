import type { DiaryEntry, DiaryPage, FilmMeta, Profile } from "../shared/types";

export type Progress = (msg: { kind: "profile" } | { kind: "diary"; n: number; page: number } | { kind: "films" | "resolve"; done: number; total: number }) => void;

export class LoadError extends Error {
  constructor(public code: "notFound" | "blocked" | "noEntries" | "generic", detail = "") {
    super(detail || code);
  }
}

async function api<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path);
  } catch (e) {
    throw new LoadError("generic", (e as Error).message);
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) throw new LoadError("notFound");
  if (res.status === 502) throw new LoadError("blocked", body.error);
  if (!res.ok) throw new LoadError("generic", body.error ?? `HTTP ${res.status}`);
  return body as T;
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

function chunks<T>(xs: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n));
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
  let blockedStreak = 0;
  await parallel(
    chunks(todo.sort(), 12).map((group) => async () => {
      if (blockedStreak >= 3) {
        group.forEach((s) => (result[s] = null));
        return;
      }
      try {
        const { films } = await api<{ films: Record<string, FilmMeta | null> }>(`/api/films?slugs=${group.join(",")}`);
        const ok = Object.values(films).some(Boolean);
        blockedStreak = ok ? 0 : blockedStreak + 1;
        for (const s of group) {
          result[s] = films[s] ?? null;
          if (films[s]) cache[s] = films[s]!;
        }
      } catch {
        blockedStreak++;
        group.forEach((s) => (result[s] = null));
      }
      done += group.length;
      onProgress({ kind: "films", done, total });
    }),
    3,
  );
  writeCache(cache);
  return result;
}

export interface Loaded {
  profile: Profile;
  entries: DiaryEntry[];
  films: Record<string, FilmMeta | null>;
}

export async function loadFromLetterboxd(user: string, year: number, onProgress: Progress): Promise<Loaded> {
  onProgress({ kind: "profile" });
  const profile = await api<Profile>(`/api/profile?user=${encodeURIComponent(user)}`);
  const entries: DiaryEntry[] = [];
  for (let page = 1; page <= 60; page++) {
    onProgress({ kind: "diary", n: entries.length, page });
    const data = await api<DiaryPage>(`/api/diary?user=${encodeURIComponent(user)}&year=${year}&page=${page}`);
    entries.push(...data.entries);
    if (!data.hasMore || !data.entries.length) break;
  }
  if (!entries.some((e) => e.date.startsWith(String(year)))) throw new LoadError("noEntries");
  const slugs = entries.map((e) => e.slug).filter((s): s is string => !!s);
  const films = await fetchFilms(slugs, onProgress);
  return { profile, entries, films };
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
}

export function entriesFromCsv(b: CsvBundle): { entries: DiaryEntry[]; username: string | null } {
  const key = (name: string, year: string) => `${name.toLowerCase()}|${year}`;
  const liked = new Set((b.likes ? parseCsv(b.likes) : []).map((r) => key(r.Name, r.Year)));
  const reviewed = new Set(
    (b.reviews ? parseCsv(b.reviews) : []).map((r) => `${key(r.Name, r.Year)}|${r["Watched Date"] || r.Date}`),
  );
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
      };
    });
  const username = b.profile ? parseCsv(b.profile)[0]?.Username ?? null : null;
  return { entries, username };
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
    chunks(uris, 20).map((group) => async () => {
      if (failures >= 3) return;
      try {
        const { slugs } = await api<{ slugs: Record<string, string | null> }>(`/api/resolve?uris=${group.join(",")}`);
        Object.assign(map, slugs);
        if (!Object.values(slugs).some(Boolean)) failures++;
      } catch {
        failures++;
      }
      done += group.length;
      onProgress({ kind: "resolve", done, total: uris.length });
    }),
    3,
  );
  for (const e of entries) if (e.uri && map[e.uri]) e.slug = map[e.uri];
  const slugs = entries.map((e) => e.slug).filter((s): s is string => !!s);
  if (!slugs.length) return {};
  return fetchFilms(slugs, onProgress);
}
