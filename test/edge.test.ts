// Run with: deno test test/edge.test.ts  (the edge function runs on Deno, not Node)
import handler from "../netlify/edge-functions/lb.ts";

const calls: string[] = [];
let reply: () => Response = () => new Response("<html>ok</html>", { status: 200 });
globalThis.fetch = ((url: string) => {
  calls.push(String(url));
  return Promise.resolve(reply());
}) as typeof fetch;

const call = (qs: string) => handler(new Request(`https://x.test/api/lb?${qs}`), {} as never);
const eq = (a: unknown, b: unknown) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
};

Deno.test("rejects paths outside the allowlist without fetching", async () => {
  calls.length = 0;
  for (const p of ["/bob/settings/", "/bob/rss", "/bob/films/", "//evil.com/", "/film/x/reviews/", "/bob/films/diary/for/2025/page/1/../../"]) {
    eq((await call(`p=${encodeURIComponent(p)}`)).status, 400);
  }
  eq((await call("img=https://evil.com/a.jpg")).status, 400);
  eq((await call("boxd=../x")).status, 400);
  eq(calls.length, 0);
});

Deno.test("passes allowed pages through", async () => {
  calls.length = 0;
  reply = () => new Response("<html>diary</html>", { status: 200 });
  const res = await call(`p=${encodeURIComponent("/bob/films/diary/for/2025/page/2/")}`);
  eq(res.status, 200);
  eq(await res.text(), "<html>diary</html>");
  eq(calls, ["https://letterboxd.com/bob/films/diary/for/2025/page/2/"]);
});

Deno.test("maps blocks to 502 and missing pages to 404", async () => {
  reply = () => new Response("cf", { status: 403 });
  eq((await call(`p=${encodeURIComponent("/bob/")}`)).status, 502);
  reply = () => new Response("", { status: 404 });
  eq((await call(`p=${encodeURIComponent("/nobody/")}`)).status, 404);
});

Deno.test("returns boxd.it redirect target", async () => {
  reply = () => new Response(null, { status: 301, headers: { location: "https://letterboxd.com/bob/film/heat/" } });
  eq(await (await call("boxd=abC1")).json(), { location: "https://letterboxd.com/bob/film/heat/" });
});
