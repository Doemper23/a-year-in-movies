import type { Config } from "@netlify/functions";
import { parseFilmPage } from "../../shared/parse";
import type { FilmMeta } from "../../shared/types";
import { LB, SLUG_RE, fail, json, lbFetch, pool } from "../../shared/lb";

// Film details for up to 12 slugs per call. Sorted slugs make the URL cacheable on the CDN.
export default async (req: Request) => {
  const slugs = [...new Set((new URL(req.url).searchParams.get("slugs") ?? "").split(","))]
    .filter((s) => SLUG_RE.test(s))
    .slice(0, 12);
  if (!slugs.length) return json({ error: "No valid slugs" }, 400);
  try {
    const results = await pool(slugs, 6, async (slug) => {
      try {
        const res = await lbFetch(`${LB}/film/${slug}/`);
        if (!res.ok) return [slug, null] as const;
        return [slug, parseFilmPage(await res.text(), slug)] as const;
      } catch {
        return [slug, null] as const;
      }
    });
    const films: Record<string, FilmMeta | null> = Object.fromEntries(results);
    const allFailed = Object.values(films).every((f) => f === null);
    return json({ films }, 200, allFailed ? 0 : 60 * 60 * 24 * 30);
  } catch (e) {
    return fail(e);
  }
};

export const config: Config = { path: "/api/films" };
