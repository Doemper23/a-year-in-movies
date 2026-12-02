import type { Config } from "@netlify/functions";
import { parseProfile } from "../../shared/parse";
import { LB, USER_RE, fail, json, lbFetch } from "../../shared/lb";

export default async (req: Request) => {
  const user = new URL(req.url).searchParams.get("user")?.trim() ?? "";
  if (!USER_RE.test(user)) return json({ error: "Invalid username" }, 400);
  try {
    const res = await lbFetch(`${LB}/${user}/`);
    if (res.status === 404) return json({ error: "User not found" }, 404);
    const profile = parseProfile(await res.text(), user);
    if (!profile) return json({ error: "User not found" }, 404);
    return json(profile, 200, 3600);
  } catch (e) {
    return fail(e);
  }
};

export const config: Config = { path: "/api/profile" };
