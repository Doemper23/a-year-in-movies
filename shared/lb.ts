// Shared helpers for talking to letterboxd.com from Netlify Functions.
export const LB = "https://letterboxd.com";

const HEADERS = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
  referer: "https://letterboxd.com/",
};

export class UpstreamError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function lbFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, { ...init, headers: { ...HEADERS, ...(init.headers ?? {}) } });
  if (res.status === 403 || res.status === 429) {
    throw new UpstreamError(502, `Letterboxd blocked the request (${res.status}). Try again later or use the CSV import.`);
  }
  return res;
}

export const USER_RE = /^[A-Za-z0-9_]{1,30}$/;
export const SLUG_RE = /^[a-z0-9-]{1,120}$/;

export function json(body: unknown, status = 200, cacheSeconds = 0): Response {
  const headers: Record<string, string> = { "content-type": "application/json; charset=utf-8" };
  if (cacheSeconds > 0) {
    headers["cache-control"] = "public, max-age=300";
    headers["netlify-cdn-cache-control"] = `public, durable, max-age=${cacheSeconds}, stale-while-revalidate=86400`;
  } else {
    headers["cache-control"] = "no-store";
  }
  return new Response(JSON.stringify(body), { status, headers });
}

export function fail(e: unknown): Response {
  if (e instanceof UpstreamError) return json({ error: e.message }, e.status);
  return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
}

/** Run async work over items with bounded concurrency. */
export async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}
