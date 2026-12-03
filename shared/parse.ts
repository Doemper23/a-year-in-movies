/**
 * HTML parsers for Letterboxd pages.
 *
 * Letterboxd has no public API, so these read the public HTML. Selectors follow
 * the structure that the maintained `letterboxdpy` scraper targets (2025–2026
 * diary redesign: col-daydate / col-production / col-releaseyear …), with
 * fallbacks for the older markup so a small redesign degrades instead of breaking.
 */
import { parse, type HTMLElement } from "node-html-parser";
import type { DiaryEntry, DiaryPage, FilmMeta, Profile } from "./types";

const DIARY_DATE_RE = /\/films\/diary\/for\/(\d{4})\/(\d{2})\/(\d{2})\/?/;

function cls(el: HTMLElement | null | undefined): string {
  return el?.getAttribute("class") ?? "";
}

function decode(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();
}

/** "Parasite (2019)" → { name: "Parasite", year: 2019 } */
function splitNameYear(raw: string): { name: string; year: number | null } {
  const m = raw.match(/^(.*) \((\d{4})\)$/);
  return m ? { name: m[1], year: Number(m[2]) } : { name: raw, year: null };
}

/** Column key for a diary cell: "col-daydate" → "daydate", "td-day" → "day". */
function colKey(el: HTMLElement): string {
  const first = cls(el).split(/\s+/).find(Boolean) ?? "";
  return first.split("-").pop() ?? "";
}

export function parseDiaryPage(html: string): DiaryPage {
  const root = parse(html);
  const table = root.querySelector("#diary-table");
  if (!table) return { entries: [], hasMore: false };

  const headers = table.querySelectorAll("th").map(colKey);
  const rows = table.querySelectorAll("tr").filter((r) => r.querySelector("td"));
  const entries: DiaryEntry[] = [];

  for (const row of rows) {
    const tds = row.querySelectorAll("td");
    const cols: Record<string, HTMLElement> = {};
    tds.forEach((td, i) => {
      cols[headers[i] ?? colKey(td)] = td;
      cols[colKey(td)] ??= td;
    });

    // Date — any diary-day link in the row.
    let date: string | null = null;
    for (const a of row.querySelectorAll("a")) {
      const m = (a.getAttribute("href") ?? "").match(DIARY_DATE_RE);
      if (m) {
        date = `${m[1]}-${m[2]}-${m[3]}`;
        break;
      }
    }
    if (!date) continue;

    // Film identity.
    const item =
      row.querySelector("[data-item-slug]") ??
      row.querySelector("[data-film-slug]") ??
      row.querySelector("[data-target-link]");
    const actions = cols.actions ?? row.querySelector("[data-film-slug]");
    let slug =
      item?.getAttribute("data-item-slug") ??
      item?.getAttribute("data-film-slug") ??
      actions?.getAttribute("data-film-slug") ??
      null;
    if (!slug) {
      const link =
        item?.getAttribute("data-target-link") ??
        row.querySelectorAll("a").map((a) => a.getAttribute("href") ?? "").find((h) => /\/film\//.test(h));
      slug = link?.match(/\/film\/([^/]+)\//)?.[1] ?? null;
    }

    const rawName =
      item?.getAttribute("data-item-name") ??
      item?.getAttribute("data-film-name") ??
      actions?.getAttribute("data-film-name") ??
      row.querySelector("h2 a, h3 a")?.text ??
      row.querySelector("img")?.getAttribute("alt") ??
      slug ??
      "Unknown";
    const { name, year: nameYear } = splitNameYear(decode(rawName));

    const yearText = (cols.releaseyear ?? cols.released)?.text.trim() ?? "";
    const year =
      (/^\d{4}$/.test(yearText) ? Number(yearText) : null) ??
      Number(actions?.getAttribute("data-film-release-year")) ??
      nameYear;

    // Rating: class "rated-8" = 4 stars.
    const ratedEl = (cols.rating ?? row).querySelector("[class*='rated-']");
    const ratedMatch = cls(ratedEl).match(/rated-(\d+)/);
    const rating = ratedMatch && Number(ratedMatch[1]) > 0 ? Number(ratedMatch[1]) / 2 : null;

    const liked = !!(cols.like ?? row).querySelector(".icon-liked");
    const rewatchCol = cols.rewatch;
    const rewatch = rewatchCol ? !cls(rewatchCol).includes("icon-status-off") : false;
    const reviewed = !!cols.review?.querySelector("a");

    const rt = actions?.getAttribute("data-film-run-time") ?? actions?.getAttribute("data-film-runtime");

    entries.push({
      date,
      slug,
      title: name,
      year: year || nameYear || null,
      rating,
      liked,
      rewatch,
      reviewed,
      runtime: rt ? Number(rt) || null : null,
    });
  }

  const hasNext = !!root.querySelector(".paginate-nextprev .next, a.next");
  return { entries, hasMore: hasNext || rows.length >= 50 };
}

function jsonLd(root: HTMLElement): any | null {
  const el = root.querySelector('script[type="application/ld+json"]');
  if (!el) return null;
  const txt = el.text
    .replace(/\/\*\s*<!\[CDATA\[\s*\*\//, "")
    .replace(/\/\*\s*\]\]>\s*\*\//, "")
    .trim();
  try {
    return JSON.parse(txt);
  } catch {
    return null;
  }
}

function uniq(xs: string[]): string[] {
  return [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
}

function linksMatching(root: HTMLElement, re: RegExp, scope?: HTMLElement | null): string[] {
  const found = linksIn(scope ?? root, re);
  // A panel that exists but lacks the links (layout change) falls back to the whole page.
  return found.length || !scope ? found : linksIn(root, re);
}

function linksIn(el: HTMLElement, re: RegExp): string[] {
  return el
    .querySelectorAll("a")
    .filter((a) => re.test(a.getAttribute("href") ?? ""))
    .map((a) => decode(a.text));
}

export function parseFilmPage(html: string, slug: string): FilmMeta | null {
  const root = parse(html);
  const ogType = root.querySelector('meta[property="og:type"]')?.getAttribute("content");
  const ld = jsonLd(root);
  if (ogType !== "video.movie" && !ld) return null;

  const meta = (p: string) => root.querySelector(`meta[property="${p}"]`)?.getAttribute("content") ?? null;
  const canonical = root.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? meta("og:url") ?? "";
  const realSlug = canonical.match(/\/film\/([^/]+)\//)?.[1] ?? slug;

  const title = decode(
    root.querySelector("h1.primaryname .name")?.text ??
      root.querySelector("h1.primaryname, h1.filmtitle")?.text ??
      ld?.name ??
      meta("og:title")?.replace(/\s*\(\d{4}\)$/, "") ??
      slug,
  );

  const yearTxt =
    root.querySelector(".releasedate a, .releaseyear a, span.releasedate")?.text ??
    ld?.releasedEvent?.[0]?.startDate ??
    "";
  const year = Number(String(yearTxt).match(/\d{4}/)?.[0]) || null;

  const footer = root.querySelector("p.text-footer")?.text ?? "";
  const rtMatch = decode(footer).match(/(\d+)\s*mins?/) ?? html.match(/(\d+)(?:&nbsp;|\s)+mins/);
  const runtime = rtMatch ? Number(rtMatch[1]) : null;

  const poster = typeof ld?.image === "string" ? ld.image : null;
  const backdropEl = root.querySelector("#backdrop, .backdrop-container [data-backdrop]");
  const backdrop =
    backdropEl?.getAttribute("data-backdrop2x") ?? backdropEl?.getAttribute("data-backdrop") ?? null;

  const ldPeople = (x: any): string[] =>
    (Array.isArray(x) ? x : x ? [x] : []).map((p: any) => (typeof p === "string" ? p : p?.name)).filter(Boolean);

  const crewPanel = root.querySelector("#tab-panel-crew, #tab-crew");
  let directors = uniq(ldPeople(ld?.director));
  if (!directors.length) directors = uniq(linksMatching(root, /^\/director\/[^/]+\/?$/, crewPanel));

  // Path forms vary (/writer/x/, /films/writer/x/, absolute URLs), so match the segment anywhere.
  const writers = uniq(linksMatching(root, /\/(writer|screenplay|original-writer)\/[^/]+\/?$/, crewPanel)).slice(0, 4);
  const dop = uniq(linksMatching(root, /\/(cinematography|director-of-photography)\/[^/]+\/?$/, crewPanel)).slice(0, 3);

  const castPanel = root.querySelector("#tab-panel-cast, #tab-cast");
  let cast = uniq(
    (castPanel ?? root)
      .querySelectorAll("a")
      .filter((a) => /^\/actor\/[^/]+\/?$/.test(a.getAttribute("href") ?? ""))
      .map((a) => decode(a.text)),
  );
  if (!cast.length) cast = uniq(ldPeople(ld?.actors));
  cast = cast.slice(0, 8);

  const genrePanel = root.querySelector("#tab-panel-genres, #tab-genres");
  let genres = uniq(linksMatching(root, /^\/films\/genre\/[^/]+\/?$/, genrePanel));
  if (!genres.length && Array.isArray(ld?.genre)) genres = uniq(ld.genre);
  genres = genres.map((g) => g.charAt(0).toUpperCase() + g.slice(1));

  const detailsPanel = root.querySelector("#tab-panel-details, #tab-details");
  let countries = uniq(linksMatching(root, /^\/films\/country\/[^/]+\/?$/, detailsPanel));
  if (!countries.length) countries = uniq(ldPeople(ld?.countryOfOrigin));
  const languages = uniq(linksMatching(root, /\/language\/[^/?#]+\/?(?:[?#].*)?$/, detailsPanel));

  const avgMeta = root.querySelector('meta[name="twitter:data2"]')?.getAttribute("content") ?? "";
  const avgRating =
    Number(ld?.aggregateRating?.ratingValue) || Number(avgMeta.match(/([\d.]+) out of 5/)?.[1]) || null;
  const ratingCount = Number(ld?.aggregateRating?.ratingCount) || null;

  return {
    slug: realSlug,
    title,
    year,
    runtime,
    poster,
    backdrop,
    directors,
    cast,
    writers,
    dop,
    genres,
    countries,
    languages,
    avgRating,
    ratingCount,
  };
}

export function parseProfile(html: string, username: string): Profile | null {
  const root = parse(html);
  if (root.querySelector("body.error")) return null;
  let displayName =
    root.querySelector("h1.person-display-name .displayname")?.text ??
    root.querySelector(".profile-name .displayname, .profile-person-info .displayname")?.text ??
    null;
  if (!displayName) {
    const og = root.querySelector('meta[property="og:title"]')?.getAttribute("content") ?? "";
    displayName = og.replace(/(’|')s (HQ )?profile.*$/, "").replace(/ \| Letterboxd$/, "") || username;
  }
  const avatar =
    root.querySelector(".profile-avatar img")?.getAttribute("src") ??
    root.querySelector('meta[property="og:image"]')?.getAttribute("content") ??
    null;
  return { username, displayName: decode(displayName), avatar };
}
