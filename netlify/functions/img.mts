import type { Config } from "@netlify/functions";

// Same-origin image proxy so posters can be drawn on the canvas without tainting it
// (a tainted canvas cannot be exported). Only Letterboxd's image CDN is allowed.
const ALLOWED = /^https:\/\/([a-z0-9-]+\.)?ltrbxd\.com\//;

export default async (req: Request) => {
  const u = new URL(req.url).searchParams.get("u") ?? "";
  if (!ALLOWED.test(u)) return new Response("Forbidden", { status: 403 });
  const res = await fetch(u, { headers: { referer: "https://letterboxd.com/" } });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/")) return new Response("Not found", { status: 404 });
  return new Response(res.body, {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=86400",
      "netlify-cdn-cache-control": "public, durable, max-age=2592000",
    },
  });
};

export const config: Config = { path: "/api/img" };
