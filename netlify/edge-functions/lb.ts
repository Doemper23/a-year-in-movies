// Thin pass-through to letterboxd.com, running on Netlify's edge network (Deno), not on AWS
// Lambda, whose IPs Letterboxd blocks. The browser parses the HTML, so the edge stays well
// within its CPU budget. Only a fixed set of read-only page shapes and Letterboxd's
// image CDN may be requested.
import type { Config, Context } from "@netlify/edge-functions";

const ALLOWED = [
  /^\/[A-Za-z0-9_]{1,30}\/$/, // profile
  /^\/[A-Za-z0-9_]{1,30}\/films\/diary\/for\/\d{4}\/(page\/\d{1,2}\/)?$/, // diary year
  /^\/film\/[a-z0-9-]{1,120}\/$/, // film page
];
const BOXD = /^[A-Za-z0-9]{1,12}$/;
const IMG = /^https:\/\/([a-z0-9-]+\.)?ltrbxd\.com\//;

const HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
};

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export default async (req: Request, _ctx: Context) => {
  const q = new URL(req.url).searchParams;

  // Same-origin image proxy: posters drawn on the canvas must not taint it, or export fails.
  const img = q.get("img");
  if (img !== null) {
    if (!IMG.test(img)) return json({ error: "Image host not allowed" }, 400);
    const res = await fetch(img, { headers: { ...HEADERS, accept: "image/*", referer: "https://letterboxd.com/" } });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) {
      console.log(`img -> ${res.status}`);
      return json({ error: "Image unavailable" }, 404);
    }
    return new Response(res.body, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=86400",
        "netlify-cdn-cache-control": "public, durable, max-age=2592000",
      },
    });
  }

  // boxd.it short link → where it redirects (used by CSV imports).
  const boxd = q.get("boxd");
  if (boxd !== null) {
    if (!BOXD.test(boxd)) return json({ error: "Invalid link" }, 400);
    const res = await fetch(`https://boxd.it/${boxd}`, { headers: HEADERS, redirect: "manual" });
    const location = res.headers.get("location");
    console.log(`boxd ${boxd} -> ${res.status}`);
    return new Response(JSON.stringify({ location }), {
      headers: {
        "content-type": "application/json",
        "cache-control": "public, max-age=86400",
        "netlify-cdn-cache-control": "public, durable, max-age=2592000",
      },
    });
  }

  const path = q.get("p") ?? "";
  if (!ALLOWED.some((re) => re.test(path))) return json({ error: "Path not allowed" }, 400);
  const res = await fetch(`https://letterboxd.com${path}`, { headers: HEADERS });
  console.log(`lb ${path} -> ${res.status}`);
  if (res.status === 403 || res.status === 429 || res.status === 503) {
    return json({ error: `Letterboxd blocked the request (${res.status})` }, 502);
  }
  if (res.status === 404) return json({ error: "Not found" }, 404);
  if (!res.ok) return json({ error: `Letterboxd error ${res.status}` }, 502);

  const isFilm = path.startsWith("/film/");
  const year = Number(path.match(/\/for\/(\d{4})\//)?.[1]);
  const pastYear = year && year < new Date().getUTCFullYear();
  const ttl = isFilm ? 2592000 : pastYear ? 86400 : 900;
  return new Response(res.body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
      "netlify-cdn-cache-control": `public, durable, max-age=${ttl}, stale-while-revalidate=86400`,
    },
  });
};

export const config: Config = { path: "/api/lb" };
