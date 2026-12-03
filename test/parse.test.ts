// Fixtures mirror the markup letterboxdpy targets (2025–26 diary redesign). They are
// hand-written, so they guard parser logic, not Letterboxd's live HTML.
import { describe, expect, it } from "vitest";
import { parseDiaryPage, parseFilmPage, parseProfile } from "../shared/parse";

const row = (o: { day: string; slug: string; name: string; year: number; rated?: number; liked?: boolean; rewatch?: boolean; review?: boolean }) => `
<tr class="diary-entry-row viewing-poster-container" data-viewing-id="1">
  <td class="col-monthdate"><a href="/u/films/diary/for/${o.day.slice(0, 7).replace("-", "/")}/">X</a></td>
  <td class="col-daydate"><a class="daydate" href="/u/films/diary/for/${o.day.replace(/-/g, "/")}/">${o.day.slice(8)}</a></td>
  <td class="col-production"><div class="react-component" data-item-slug="${o.slug}" data-item-name="${o.name} (${o.year})" data-target-link="/film/${o.slug}/"></div><h2><a href="/u/film/${o.slug}/">${o.name}</a></h2></td>
  <td class="col-releaseyear"><span>${o.year}</span></td>
  <td class="col-rating"><div class="hide-for-owner"><span class="rating ${o.rated ? `rated-${o.rated}` : ""}"></span></div></td>
  <td class="col-like">${o.liked ? '<span class="has-icon icon-16 icon-liked"></span>' : ""}</td>
  <td class="col-rewatch ${o.rewatch ? "" : "icon-status-off"}"><span class="has-icon icon-rewatch"></span></td>
  <td class="col-review">${o.review ? '<a href="/u/film/x/">r</a>' : ""}</td>
  <td class="col-actions" data-film-run-time="132"></td>
</tr>`;

const diaryHtml = (rows: string) => `<html><body><table id="diary-table"><thead><tr>
<th class="col-monthdate"></th><th class="col-daydate"></th><th class="col-production"></th><th class="col-releaseyear"></th>
<th class="col-rating"></th><th class="col-like"></th><th class="col-rewatch"></th><th class="col-review"></th><th class="col-actions"></th>
</tr></thead><tbody>${rows}</tbody></table></body></html>`;

describe("parseDiaryPage", () => {
  it("extracts all fields from a row", () => {
    const html = diaryHtml(
      row({ day: "2026-03-14", slug: "parasite-2019", name: "Parasite", year: 2019, rated: 9, liked: true, rewatch: true, review: true }) +
        row({ day: "2026-03-01", slug: "amelie", name: "Amélie &amp; Co", year: 2001 }),
    );
    const { entries, hasMore } = parseDiaryPage(html);
    expect(hasMore).toBe(false);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({
      date: "2026-03-14",
      slug: "parasite-2019",
      title: "Parasite",
      year: 2019,
      rating: 4.5,
      liked: true,
      rewatch: true,
      reviewed: true,
      runtime: 132,
    });
    expect(entries[1]).toMatchObject({ title: "Amélie & Co", rating: null, liked: false, rewatch: false, reviewed: false });
  });

  it("reports more pages when a page is full", () => {
    const rows = Array.from({ length: 50 }, (_, i) => row({ day: "2026-01-02", slug: `f-${i}`, name: `F${i}`, year: 2000 })).join("");
    expect(parseDiaryPage(diaryHtml(rows)).hasMore).toBe(true);
  });

  it("returns nothing when there is no diary table", () => {
    expect(parseDiaryPage("<html><body>nope</body></html>")).toEqual({ entries: [], hasMore: false });
  });
});

describe("parseFilmPage", () => {
  const html = `<html><head>
  <meta property="og:type" content="video.movie" />
  <link rel="canonical" href="https://letterboxd.com/film/parasite-2019/" />
  <script type="application/ld+json">
  /* <![CDATA[ */
  {"name":"Parasite","image":"https://a.ltrbxd.com/resized/film-poster/4/2/6/4/0/6/426406-parasite-0-230-0-345-crop.jpg?v=8f5653f710",
   "director":[{"@type":"Person","name":"Bong Joon Ho"}],"genre":["thriller","comedy","drama"],
   "aggregateRating":{"ratingValue":4.55,"ratingCount":4100000},"releasedEvent":[{"startDate":"2019"}]}
  /* ]]> */
  </script></head><body>
  <h1 class="headline-1 primaryname"><span class="name">Parasite</span></h1>
  <span class="releasedate"><a href="/films/year/2019/">2019</a></span>
  <div id="tab-panel-cast"><a class="text-slug tooltip" href="/actor/song-kang-ho/">Song Kang-ho</a><a class="text-slug tooltip" href="/actor/lee-sun-kyun/">Lee Sun-kyun</a></div>
  <div id="tab-panel-crew"><a href="/director/bong-joon-ho/">Bong Joon Ho</a><a href="/writer/bong-joon-ho/">Bong Joon Ho</a><a href="/writer/han-jin-won/">Han Jin-won</a><a href="/cinematography/hong-kyung-pyo/">Hong Kyung-pyo</a><a href="/editor/yang-jin-mo/">Yang Jin-mo</a></div>
  <div id="tab-panel-details"><a href="/films/country/south-korea/">South Korea</a><a href="/films/language/korean/">Korean</a><a href="/films/language/english/">English</a><a href="/studio/barunson/">Barunson</a></div>
  <div id="tab-panel-genres"><a href="/films/genre/thriller/">Thriller</a><a href="/films/genre/comedy/">Comedy</a><a href="/films/genre/drama/">Drama</a><a href="/films/theme/x/">Theme</a></div>
  <p class="text-link text-footer">133&nbsp;mins &nbsp; More at IMDb</p>
  </body></html>`;

  it("reads JSON-LD and page links", () => {
    expect(parseFilmPage(html, "parasite-2019")).toEqual({
      slug: "parasite-2019",
      title: "Parasite",
      year: 2019,
      runtime: 133,
      poster: "https://a.ltrbxd.com/resized/film-poster/4/2/6/4/0/6/426406-parasite-0-230-0-345-crop.jpg?v=8f5653f710",
      backdrop: null,
      directors: ["Bong Joon Ho"],
      cast: ["Song Kang-ho", "Lee Sun-kyun"],
      writers: ["Bong Joon Ho", "Han Jin-won"],
      dop: ["Hong Kyung-pyo"],
      genres: ["Thriller", "Comedy", "Drama"],
      countries: ["South Korea"],
      languages: ["Korean", "English"],
      avgRating: 4.55,
      ratingCount: 4100000,
    });
  });

  it("finds languages and crew in other link forms", () => {
    const alt = html
      .replace(/\/films\/language\//g, "https://letterboxd.com/language/")
      .replace('id="tab-panel-details"', 'id="something-else"');
    const f = parseFilmPage(alt, "parasite-2019")!;
    expect(f.languages).toEqual(["Korean", "English"]);
    expect(f.countries).toEqual(["South Korea"]);
  });

  it("rejects non-film pages", () => {
    expect(parseFilmPage("<html><head></head><body></body></html>", "x")).toBeNull();
  });
});

describe("parseProfile", () => {
  it("prefers the header display name and avatar", () => {
    const html = `<html><head><meta property="og:title" content="Dave’s profile"></head><body>
      <div class="profile-avatar"><img src="https://a.ltrbxd.com/avatar.jpg"></div>
      <h1 class="person-display-name"><span class="displayname">Dave V</span></h1></body></html>`;
    expect(parseProfile(html, "dave")).toEqual({ username: "dave", displayName: "Dave V", avatar: "https://a.ltrbxd.com/avatar.jpg" });
  });
  it("falls back to og:title", () => {
    const html = `<html><head><meta property="og:title" content="Dave’s profile"></head><body></body></html>`;
    expect(parseProfile(html, "dave")?.displayName).toBe("Dave");
  });
});
