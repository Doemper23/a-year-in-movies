// Fictional demo data (invented titles and people) so the app can be tried without a Letterboxd account.
import type { DiaryEntry, Extras, FilmMeta, Profile } from "../shared/types";

const GENRES = ["Drama", "Thriller", "Comedy", "Science Fiction", "Horror", "Romance", "Animation", "Documentary", "Crime", "Mystery"];
const DIRECTORS = ["Ilona Varga", "Theo Marsh", "Kenji Arata", "Sofia Brandt", "Marcus Odum", "Lena Kowal", "Paulo Reis", "Agnes Holt"];
const ACTORS = ["Nora Vale", "Felix Durand", "Mira Sato", "Owen Clarke", "Zsofi Bene", "Rafael Moss", "Ada Lindqvist", "Jonah Pike", "Clara Wen", "Bastian Roe"];
const WRITERS = ["Petra Lind", "Ilona Varga", "Sam Okafor", "Juno Reyes", "Hugo Brandt"];
const DOPS = ["Kai Morrow", "Lea Fontaine", "Dani Kerek", "Ines Moreau"];
const COUNTRIES = ["USA", "France", "Japan", "Hungary", "South Korea", "UK", "Italy", "Germany", "Mexico", "Iran", "Brazil"];
const LANGS: Record<string, string> = { USA: "English", UK: "English", France: "French", Japan: "Japanese", Hungary: "Hungarian", "South Korea": "Korean", Italy: "Italian", Germany: "German", Mexico: "Spanish", Iran: "Persian", Brazil: "Portuguese" };
const A = ["The Long", "Quiet", "Midnight", "Paper", "Last", "Electric", "Silver", "Hollow", "Northern", "Velvet", "Burning", "Lost", "Glass", "Distant", "Wild"];
const B = ["Harbor", "Summer", "Garden", "Signal", "Orchard", "Echo", "River", "Machine", "Letters", "Island", "Season", "Kingdom", "Station", "Choir", "Tide"];

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

const REVIEWS = [
  "I walked in expecting nothing and walked out needing to call my mother.",
  "Two hours of beautiful people staring out of rain-streaked windows. Loved every minute.",
  "The plot has more holes than my socks, and I still had a great time.",
  "Somebody give the cinematographer every award that exists. Then invent new ones.",
  "Fell asleep twice. Woke up both times to something even weirder.",
  "This is what happens when a director is allowed to be completely unhinged. More of this, please.",
  "Perfect film to watch at 2am with snacks you are slightly ashamed of.",
  "The ending made the whole cinema gasp, and one man shout 'NO WAY'. Same, buddy.",
  "Overlong, overwrought, overrated. The dog was great though.",
  "I would die for the side character in the yellow coat.",
];

export function demoData(year: number): { profile: Profile; entries: DiaryEntry[]; films: Record<string, FilmMeta>; extras: Extras } {
  const r = rng(42);
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const films: Record<string, FilmMeta> = {};
  const pool: FilmMeta[] = [];
  for (let i = 0; i < 140; i++) {
    const title = `${pick(A)} ${pick(B)}`;
    const fyear = r() < 0.35 ? year - Math.floor(r() * 2) : 1935 + Math.floor(r() * (year - 1935));
    const slug = `${title.toLowerCase().replace(/\s+/g, "-")}-${fyear}-${i}`;
    const country = r() < 0.5 ? "USA" : pick(COUNTRIES);
    const f: FilmMeta = {
      slug,
      title,
      year: fyear,
      runtime: i % 23 === 5 ? 28 + Math.floor(r() * 20) : 80 + Math.floor(r() * 80),
      poster: null,
      backdrop: null,
      directors: [r() < 0.25 ? DIRECTORS[0] : pick(DIRECTORS)],
      cast: [r() < 0.2 ? ACTORS[0] : pick(ACTORS), pick(ACTORS), pick(ACTORS)],
      writers: [r() < 0.3 ? WRITERS[0] : pick(WRITERS)],
      dop: [r() < 0.3 ? DOPS[0] : pick(DOPS)],
      genres: [r() < 0.4 ? "Drama" : pick(GENRES), pick(GENRES)],
      countries: [country],
      languages: [LANGS[country]],
      avgRating: Math.round((2.4 + r() * 1.9) * 100) / 100,
      ratingCount: Math.floor(Math.pow(r(), 3) * 400000) + 300,
    };
    films[slug] = f;
    pool.push(f);
  }
  const entries: DiaryEntry[] = [];
  const start = Date.UTC(year, 0, 1);
  for (let d = 0; d < 365; d++) {
    const date = new Date(start + d * 86400000);
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
    const month = date.getUTCMonth();
    const chance = (weekend ? 0.75 : 0.32) + (month === 11 || month === 6 ? 0.2 : 0);
    let n = r() < chance ? 1 + (r() < 0.2 ? 1 : 0) + (weekend && r() < 0.08 ? 2 : 0) : 0;
    while (n--) {
      const f = pick(pool);
      const rating = r() < 0.9 ? Math.max(1, Math.min(10, Math.round((f.avgRating! + (r() - 0.45) * 2.4) * 2))) / 2 : null;
      entries.push({
        date: date.toISOString().slice(0, 10),
        slug: f.slug,
        title: f.title,
        year: f.year,
        rating,
        liked: (rating ?? 0) >= 4 && r() < 0.7,
        rewatch: r() < 0.12,
        reviewed: r() < 0.25,
      });
    }
  }
  // A few comfort films watched again and again, plus earlier-year history for all-time counts.
  const comfort = pool.slice(0, 4);
  comfort.forEach((f, i) => {
    for (let k = 0; k <= 3 - i; k++)
      entries.push({ date: `${year}-${String(2 + k * 3).padStart(2, "0")}-1${i}`, slug: f.slug, title: f.title, year: f.year, rating: 4.5, liked: true, rewatch: true, reviewed: false });
    for (let k = 0; k < 2 + i; k++)
      entries.push({ date: `${year - 1 - k}-06-0${i + 1}`, slug: f.slug, title: f.title, year: f.year, rating: 4.5, liked: true, rewatch: k > 0, reviewed: false });
  });
  const inYear = entries.filter((e) => e.date.startsWith(String(year)));
  const reviews = inYear
    .filter((e) => e.reviewed)
    .slice(0, 40)
    .map((e, i) => ({ date: e.date, title: e.title, year: e.year, rating: e.rating, text: REVIEWS[i % REVIEWS.length] }));
  const watchlist = Array.from({ length: 214 }, (_, i) => {
    const f = pick(pool);
    const d = new Date(Date.UTC(year - 6, 2, 14) + i * 9.5 * 86400000);
    return { added: d.toISOString().slice(0, 10), title: f.title, year: f.year };
  });
  return {
    profile: { username: "demo", displayName: "Demo Viewer", avatar: null },
    entries,
    films,
    extras: { reviews, watchlist },
  };
}
