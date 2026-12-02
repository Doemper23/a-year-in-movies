import { afterEach, describe, expect, it, vi } from "vitest";
import diary from "../netlify/functions/diary.mts";
import films from "../netlify/functions/films.mts";
import img from "../netlify/functions/img.mts";
import profile from "../netlify/functions/profile.mts";
import resolve from "../netlify/functions/resolve.mts";

afterEach(() => vi.unstubAllGlobals());

const req = (path: string) => new Request(`https://example.test${path}`);

describe("functions", () => {
  it("validate input before touching the network", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect((await profile(req("/api/profile?user=../etc"))).status).toBe(400);
    expect((await diary(req("/api/diary?user=bob&year=1800"))).status).toBe(400);
    expect((await films(req("/api/films?slugs=..%2F,ABC"))).status).toBe(400);
    expect((await resolve(req("/api/resolve?uris=https://evil.com/x"))).status).toBe(400);
    expect((await img(req("/api/img?u=https://evil.com/a.jpg"))).status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });

  it("requests the right diary URL and maps Letterboxd blocks to 502", async () => {
    const f = vi.fn().mockResolvedValue(new Response("blocked", { status: 403 }));
    vi.stubGlobal("fetch", f);
    const res = await diary(req("/api/diary?user=bob&year=2025&page=3"));
    expect(f.mock.calls[0][0]).toBe("https://letterboxd.com/bob/films/diary/for/2025/page/3/");
    expect(res.status).toBe(502);
  });

  it("returns 404 for unknown users", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 404 })));
    expect((await profile(req("/api/profile?user=nobody"))).status).toBe(404);
  });

  it("resolves boxd.it redirects to slugs", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 301, headers: { location: "https://letterboxd.com/bob/film/heat/" } })),
    );
    const body = await (await resolve(req("/api/resolve?uris=https://boxd.it/abc"))).json();
    expect(body.slugs).toEqual({ "https://boxd.it/abc": "heat" });
  });

  it("returns null for films that fail and does not cache an all-failed batch", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 500 })));
    const res = await films(req("/api/films?slugs=a,b"));
    expect(await res.json()).toEqual({ films: { a: null, b: null } });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
