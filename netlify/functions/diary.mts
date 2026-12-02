import type { Config } from "@netlify/functions";
import { parseDiaryPage } from "../../shared/parse";
import { LB, USER_RE, fail, json, lbFetch } from "../../shared/lb";

// One diary page (50 entries) per call keeps each invocation far below the function timeout;
// the browser pages through until hasMore is false.
export default async (req: Request) => {
  const q = new URL(req.url).searchParams;
  const user = q.get("user")?.trim() ?? "";
  const year = Number(q.get("year"));
  const page = Math.max(1, Math.min(60, Number(q.get("page")) || 1));
  if (!USER_RE.test(user)) return json({ error: "Invalid username" }, 400);
  if (!(year >= 2000 && year <= 2100)) return json({ error: "Invalid year" }, 400);
  try {
    const url = `${LB}/${user}/films/diary/for/${year}/${page > 1 ? `page/${page}/` : ""}`;
    const res = await lbFetch(url);
    if (res.status === 404) return json({ entries: [], hasMore: false });
    const data = parseDiaryPage(await res.text());
    const pastYear = year < new Date().getUTCFullYear();
    return json(data, 200, pastYear ? 86400 : 900);
  } catch (e) {
    return fail(e);
  }
};

export const config: Config = { path: "/api/diary" };
