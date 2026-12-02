import type { Config } from "@netlify/functions";
import { fail, json, lbFetch, pool } from "../../shared/lb";

// CSV exports reference films by boxd.it short links; follow the redirect to learn the slug.
const BOXD_RE = /^https:\/\/boxd\.it\/[A-Za-z0-9]{1,12}$/;

export default async (req: Request) => {
  const uris = [...new Set((new URL(req.url).searchParams.get("uris") ?? "").split(","))]
    .filter((u) => BOXD_RE.test(u))
    .slice(0, 20);
  if (!uris.length) return json({ error: "No valid URIs" }, 400);
  try {
    const out = await pool(uris, 8, async (uri) => {
      try {
        let url = uri;
        for (let hop = 0; hop < 4; hop++) {
          const res = await lbFetch(url, { redirect: "manual" });
          const loc = res.headers.get("location");
          const m = (loc ?? url).match(/\/film\/([^/]+)\//);
          if (m) return [uri, m[1]] as const;
          if (!loc) break;
          url = new URL(loc, url).toString();
        }
      } catch {}
      return [uri, null] as const;
    });
    return json({ slugs: Object.fromEntries(out) }, 200, 60 * 60 * 24 * 30);
  } catch (e) {
    return fail(e);
  }
};

export const config: Config = { path: "/api/resolve" };
