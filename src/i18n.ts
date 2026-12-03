import type { PersonaKey } from "./stats";

export type Lang = "hu" | "en";

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Hungarian definite article by the sound the title starts with: "az Inception", "a Tenet", "az 1917". */
export function huArticle(title: string): string {
  const c = title.trim().charAt(0).toLowerCase();
  if (/[aáeéiíoóöőuúüű]/.test(c)) return "az";
  if (c === "1" || c === "5") return "az"; // egy…, öt…
  return "a";
}

/** "az 1990-es", "a 2020-as": article plus the suffix Hungarian uses for that decade. */
export function huDecade(d: number): string {
  const tens = Math.floor(d / 10) % 10;
  const suffix = tens === 0 ? (d >= 2000 ? "es" : "as") : [, "es", "as", "as", "es", "es", "as", "es", "as", "es"][tens];
  return `${d < 2000 ? "az" : "a"} ${d}-${suffix}`;
}

const hu = {
  appTitle: "A Year in Movies",
  tagline: "A filmes éved, Wrapped-stílusban — a Letterboxd naplód alapján.",
  step1: "Letterboxd-on: <b>Settings → Data → Export your data</b>.",
  step2: "Töltsd le a kapott <b>.zip</b> fájlt (nem kell kicsomagolni).",
  step3: "Válaszd ki az évet, és töltsd fel ide.",
  year: "Év",
  csv: "Export feltöltése (.zip)",
  privacy: "A fájl a böngésződben marad; csak a filmek nyilvános adatait (poszter, műfaj, rendező) kérjük le a Letterboxdról.",
  shuffle: "Másik kritika",
  demo: "Demo megtekintése",
  unofficial: "Nem hivatalos rajongói projekt, nem áll kapcsolatban a Letterboxd-dal.",
  loadingProfile: "Profil betöltése…",
  loadingDiary: (n: number, p: number) => `Napló olvasása… ${n} bejegyzés (${p}. oldal)`,
  loadingFilms: (d: number, t: number) => `Filmadatok gyűjtése… ${d} / ${t}`,
  resolving: (d: number, t: number) => `Filmek azonosítása… ${d} / ${t}`,
  loadingPosters: "Poszterek betöltése…",
  errNoEntries: (y: number) => `Az exportban nincs ${y}-es naplóbejegyzés. Biztos jó évet választottál, és a naplóba (diary) logoltál, nem csak „watched”-nak jelölted?`,
  errNotFound: "Nincs ilyen Letterboxd felhasználó.",
  errBlocked: "A Letterboxd most blokkolta a lekérést. Próbáld újra később, vagy töltsd fel az exportodat.",
  errGeneric: "Hiba történt: ",
  partialMeta: (p: number) => `Figyelem: csak a filmek ${p}%-áról sikerült részletes adatot szerezni — egyes statisztikák hiányosak.`,
  back: "Új lekérés",
  exportPng: "Kép (PNG)",
  exportZip: "Összes kép (ZIP)",
  exportVideo: "Videó",
  share: "Megosztás",
  exporting: (p: number) => `Videó renderelése… ${p}%`,
  recording: (p: number) => `Felvétel valós időben… ${p}%`,
  pause: "Szünet",
  play: "Lejátszás",
  months: ["jan", "feb", "már", "ápr", "máj", "jún", "júl", "aug", "szep", "okt", "nov", "dec"],
  monthsLong: ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"],
  weekdays: ["H", "K", "Sze", "Cs", "P", "Szo", "V"],
  weekdaysLong: ["hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat", "vasárnap"],
  fmtDate: (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return `${y}. ${hu.monthsLong[m - 1]} ${d}.`;
  },
  // slides
  s_intro_kicker: "a filmes éved",
  s_intro_line: "Kapcsold le a villanyt. Kezdődik.",
  s_count_kicker: "Idén ennyi filmet logoltál",
  s_count_unit: "film",
  s_count_evenings: (n: number) => {
    if (n > 400) return `Ez napi ${fmtNum(n / 365, 1)} film.`;
    if (n >= 330) return "Ez gyakorlatilag minden estéd.";
    const k = Math.round(365 / n);
    const ord = ["", "", "második", "harmadik", "negyedik", "ötödik", "hatodik", "hetedik", "nyolcadik", "kilencedik", "tizedik"];
    return k <= 1 ? "Ez gyakorlatilag minden estéd." : `Ez nagyjából minden ${ord[k] ?? `${k}.`} estéd.`;
  },
  s_count_unique: (u: number) => `${u} különböző film`,
  s_open_kicker: "Nyitójelenet",
  s_open_title: "Minden jó film az első jeleneten múlik.",
  s_open_body: (film: string, newYearsDay: boolean) =>
    `Te ${huArticle(film)} ${film} című filmmel indítottad az évet. Hogy ez tudatos rendezői koncepció volt-e, vagy csak ${
      newYearsDay ? "a másnaposság diktálta" : "ez volt épp kéznél"
    }, azt már csak te tudod – de az alaphangulatot megadta.`,
  s_open_slate: "JELENET 1 · FELVÉTEL 1",
  s_months_kicker: "Csúcsidőszak",
  s_months_title: (m: string) => `${cap(m)} volt a te személyes filmfesztiválod.`,
  s_months_body: (n: number, day: string, total: number, hours: string) =>
    `Ebben a hónapban ${n} filmet pörgettél le, a legbiztosabb mozis napod pedig a ${day} volt. Összesen ${total} filmet néztél meg idén – ez nagyjából ${hours} órányi teljes sötétséget és pattogatott kukoricát jelent.`,
  s_rhythm_kicker: "Rendezői változat",
  s_rhythm_title: "Ami a végső vágásba nem fért bele.",
  s_rhythm_streak: "Leghosszabb sorozat",
  s_rhythm_days: "nap egymás után",
  s_rhythm_marathon: "Legtöbb film egy nap alatt",
  s_rhythm_break: "A leghosszabb vágás",
  s_rhythm_break_days: (a: string, b: string) => `nap film nélkül · ${a} – ${b}`,
  s_repeat_kicker: "On repeat",
  s_repeat_title: "Kisebb időhurokba kerültél.",
  s_repeat_body: (x: number, film: string, y: number) =>
    `Idén ${x} alkalommal néztél újra olyan filmet, aminek már úgyis tudtad a végét. ${cap(huArticle(film))} ${film} ${y} alkalommal pörgött le – ebben az évben ez volt a te személyes menedékházad.`,
  s_repeat_year: (n: number) => `${n}× idén`,
  s_repeat_total: (n: number) => `${n}× összesen`,
  s_repeat_rewatch: "újranézés",
  s_top_kicker: (y: number) => `${y} legjobb filmjei – szerinted`,
  s_top_sub: (n: number, y: number) => `${n} ${y}-es megjelenést láttál. Ez a tíz maradt meg.`,
  s_genres_kicker: "A műfajaid",
  s_genres_top: "Első helyen:",
  s_crew_kicker: "Stáb és múzsa",
  s_crew_title: "Ha idén filmet forgattál volna, már megvan a stábod.",
  s_crew_both: (d: string, x: number, a: string, y: number) =>
    `${d} volt a legbiztosabb pont a naplódban (${x} film), a vásznon pedig ${a} bukkant fel a legtöbbször (${y} alkalommal). Kezdhetitek írni a közös forgatókönyvet.`,
  s_crew_dir: (d: string, x: number) => `${d} volt a legbiztosabb pont a naplódban (${x} film). A szereposztás még nyitott.`,
  s_crew_actor: (a: string, y: number) => `A vásznon ${a} bukkant fel a legtöbbször (${y} alkalommal). A rendezői szék még üres.`,
  s_crew_director_label: "Rendező",
  s_crew_actor_label: "A vásznon",
  s_crew_films: (n: number) => `${n} film`,
  s_age_kicker: "Filmes életkor",
  s_age_title: (decade: number) => `A személyid szerint ma élsz, a naplód szerint ${huDecade(decade)} években.`,
  s_age_old: (age: number) =>
    `A megnézett filmjeid alapján a filmes életkorod ${age} év. Úgy tűnik, idén jobban bíztál a régi klasszikusokban (vagy a VHS-korszakban), mint az idei mozis felhozatalban.`,
  s_age_mid: (age: number) =>
    `A megnézett filmjeid alapján a filmes életkorod ${age} év. Nem rohansz minden premierre, de a múltba sem költöztél be.`,
  s_age_fresh_title: "Friss ropogós.",
  s_age_fresh: (p: number) => `A filmjeid ${p}%-a idén jött ki – te tényleg ott ültél minden premieren.`,
  s_age_unit: "év",
  s_age_label: "filmes életkor",
  s_world_kicker: "Körbeutaztad a világot",
  s_world_countries: "ország",
  s_world_languages: "nyelv",
  s_ratings_kicker: "Szigorúsági index",
  s_ratings_avg: "átlagos értékelés",
  s_ratings_low_title: "Nálad egy 4 csillag már szinte Oscar-díjnak számít.",
  s_ratings_low: (avg: string, five: number) =>
    five
      ? `${avg} csillagos átlagoddal idén nem osztogattad könnyen a dicséretet. Csak ${five} film érdemelte ki tőled a maximális ötöst – a többieknek marad a pótvizsga.`
      : `${avg} csillagos átlagoddal idén nem osztogattad könnyen a dicséretet. Egyetlen film sem érdemelte ki tőled a maximális ötöst – mindenkinek marad a pótvizsga.`,
  s_ratings_high_title: "Te vagy az a néző, akire minden rendező vágyik.",
  s_ratings_high: (avg: string) =>
    `${avg} csillagos átlagoddal idén szinte mindenben megtaláltad a jót. Ha valaki rossz filmet ajánl neked, te még abban is észreveszed a szép operatőri munkát.`,
  s_ratings_mid_title: "Nálad a csillag nem ajándék, de nem is hiánycikk.",
  s_ratings_mid: (avg: string, five: number, half: number) =>
    half
      ? `${avg} csillagos átlag. ${five} ötös, ${half} fél csillag – a skála mindkét végét használod, csak óvatosan.`
      : `${avg} csillagos átlag, ${five} ötös. Fél csillagot idén senki nem kapott – a legrosszabbaknak is jutott egy kis jóindulat.`,
  s_ratings_none: "Idén nem adtál csillagokat. A titokzatos néző.",
  s_fav_kicker: "Az éved legjobbjai",
  s_wolves_kicker: "Dupla műsor",
  s_wolves_title: "Két farkas él benned.",
  s_wolves_body: (art: string, light: string) =>
    `Az egyik háromórás fekete-fehér drámákat elemez (${art}), a másik pedig habozás nélkül szívecskézi ${huArticle(light)} ${light} című filmet. És ez így van rendjén.`,
  s_review_kicker: "Kiírtad magadból",
  s_review_by: (u: string, f: string) => `— @${u} ${huArticle(f)} ${f} filmről`,
  s_review_stats: (n: number, w: string) => `${n} kritika · ${w} szó idén`,
  s_watchlist_kicker: "Később megnézem",
  s_watchlist_title: "A Watchlisted már önálló életet él.",
  s_watchlist_added: (x: number) =>
    `Idén legalább ${x} filmet mentettél el azzal, hogy „majd a hétvégén megnézem”. Ezek még mindig várják a sorukat – türelmesen, egy párhuzamos univerzumban.`,
  s_watchlist_none: (n: number) =>
    `${n} film vár rád azzal az ígérettel, hogy „majd a hétvégén”. Idén egyet sem tettél hozzá – ez is egyfajta önismeret.`,
  s_watchlist_big_added: "idén mentett film, ami még vár",
  s_watchlist_big_total: "film vár a listán",
  s_watchlist_pace: (y: string) => `Idei tempóddal ${y} év alatt érnél a végére.`,
  s_watchlist_pace_m: (m: number) => `Idei tempóddal ${m} hónap alatt a végére érnél.`,
  s_watchlist_oldest: (t: string, d: string) => `A legrégebben várakozó: ${t} — ${d} óta a listán.`,
  quote: (q: string) => `„${q}”`,
  s_habits_kicker: "Apró szokások",
  s_habits_liked: "szív",
  s_habits_rewatch: "újranézés",
  s_habits_reviews: "kritika",
  s_persona_kicker: "Filmes személyiséged",
  s_summary_kicker: "Az éved filmekben",
  s_sum_films: "film",
  s_sum_hours: "óra",
  s_sum_avg: "átlag",
  s_sum_genre: "Top műfaj",
  s_sum_director: "Top rendező",
  personas: {
    marathoner: ["A Maratonista", "Nálad a „még egy film” nem kérdés, hanem napirendi pont."],
    timeTraveler: ["Az Időutazó", "Az új megjelenések megvárnak. Te addig a filmtörténetben laksz."],
    globetrotter: ["A Világjáró", "A felirat nálad nem akadály, hanem útlevél."],
    critic: ["A Szigorú Kritikus", "Nálad a csillagot ki kell érdemelni. A legtöbb film nem érdemli ki."],
    enthusiast: ["A Lelkes Néző", "Minden filmben találsz valamit, amiért megérte. Néha csak a zenét."],
    comfort: ["A Visszatérő", "Tudod, hogyan végződik. Pont ezért nézed."],
    fresh: ["A Premierfaló", "Ha kijött, láttad. Neked már nem lehet spoilerezni."],
    loyal: ["A Műfajhű", "Tudod, mit szeretsz. A naplód is tudja."],
    omnivore: ["A Mindenevő", "Műfaj, korszak, ország – nálad minden befér a programba."],
  } satisfies Record<PersonaKey, [string, string]>,
};

type Dict = typeof hu;

const en: Dict = {
  appTitle: "A Year in Movies",
  tagline: "Your year in film, Wrapped-style — built from your Letterboxd diary.",
  step1: "On Letterboxd: <b>Settings → Data → Export your data</b>.",
  step2: "Download the <b>.zip</b> you get (no need to unzip it).",
  step3: "Pick the year and upload it here.",
  year: "Year",
  csv: "Upload export (.zip)",
  privacy: "The file stays in your browser; only public film details (poster, genre, director) are fetched from Letterboxd.",
  shuffle: "Another review",
  demo: "Try the demo",
  unofficial: "Unofficial fan project, not affiliated with Letterboxd.",
  loadingProfile: "Loading profile…",
  loadingDiary: (n, p) => `Reading diary… ${n} entries (page ${p})`,
  loadingFilms: (d, t) => `Collecting film details… ${d} / ${t}`,
  resolving: (d, t) => `Identifying films… ${d} / ${t}`,
  loadingPosters: "Loading posters…",
  errNoEntries: (y) => `The export has no diary entries in ${y}. Right year? Did you log films to your diary, not only mark them as watched?`,
  errNotFound: "No such Letterboxd user.",
  errBlocked: "Letterboxd blocked the request right now. Try again later or upload your export.",
  errGeneric: "Something went wrong: ",
  partialMeta: (p) => `Heads up: details were found for only ${p}% of films — some stats are incomplete.`,
  back: "New lookup",
  exportPng: "Image (PNG)",
  exportZip: "All images (ZIP)",
  exportVideo: "Video",
  share: "Share",
  exporting: (p) => `Rendering video… ${p}%`,
  recording: (p) => `Recording in real time… ${p}%`,
  pause: "Pause",
  play: "Play",
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  monthsLong: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  weekdays: ["M", "T", "W", "T", "F", "S", "S"],
  weekdaysLong: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  fmtDate: (iso) => {
    const [y, m, d] = iso.split("-").map(Number);
    return `${en.monthsLong[m - 1]} ${d}, ${y}`;
  },
  s_intro_kicker: "your year in film",
  s_intro_line: "Lights down. Here we go.",
  s_count_kicker: "This year you logged",
  s_count_unit: "films",
  s_count_evenings: (n) => {
    if (n > 400) return `That's ${fmtNum(n / 365, 1)} films a day.`;
    if (n >= 330) return "That's practically every evening.";
    const k = Math.round(365 / n);
    return k <= 1 ? "That's practically every evening." : `That's roughly one evening in ${k}.`;
  },
  s_count_unique: (u) => `${u} different films`,
  s_open_kicker: "Cold open",
  s_open_title: "Every good film lives or dies by its first scene.",
  s_open_body: (film, newYearsDay) =>
    `You opened the year with ${film}. Deliberate directorial concept or ${
      newYearsDay ? "just the hangover talking" : "just what happened to be on"
    } — only you know. Either way, it set the tone.`,
  s_open_slate: "SCENE 1 · TAKE 1",
  s_months_kicker: "Peak season",
  s_months_title: (m) => `${m} was your personal film festival.`,
  s_months_body: (n, day, total, hours) =>
    `You got through ${n} films that month, and your most reliable movie night was ${day}. ${total} films this year in total — roughly ${hours} hours of complete darkness and popcorn.`,
  s_rhythm_kicker: "Director's cut",
  s_rhythm_title: "What didn't make the final cut.",
  s_rhythm_streak: "Longest streak",
  s_rhythm_days: "days in a row",
  s_rhythm_marathon: "Most films in a single day",
  s_rhythm_break: "The longest cut",
  s_rhythm_break_days: (a, b) => `days without a film · ${a} – ${b}`,
  s_repeat_kicker: "On repeat",
  s_repeat_title: "You got stuck in a small time loop.",
  s_repeat_body: (x, film, y) =>
    `This year you rewatched a film whose ending you already knew ${x} times. ${film} played ${y} times — this year, it was your personal safe house.`,
  s_repeat_year: (n) => `${n}× this year`,
  s_repeat_total: (n) => `${n}× all time`,
  s_repeat_rewatch: "rewatch",
  s_top_kicker: (y) => `The best of ${y} — by you`,
  s_top_sub: (n, y) => `You saw ${n} films released in ${y}. These ten stayed.`,
  s_genres_kicker: "Your genres",
  s_genres_top: "Number one:",
  s_crew_kicker: "Cast and crew",
  s_crew_title: "If you'd shot a film this year, you'd already have a crew.",
  s_crew_both: (d, x, a, y) =>
    `${d} was the steadiest presence in your diary (${x} films), and on screen it was ${a} (${y} times). Time to start on the screenplay.`,
  s_crew_dir: (d, x) => `${d} was the steadiest presence in your diary (${x} films). Casting is still open.`,
  s_crew_actor: (a, y) => `On screen, ${a} showed up the most (${y} times). The director's chair is still empty.`,
  s_crew_director_label: "Director",
  s_crew_actor_label: "On screen",
  s_crew_films: (n) => `${n} films`,
  s_age_kicker: "Film age",
  s_age_title: (decade) => `Your ID says you live today. Your diary says the ${decade}s.`,
  s_age_old: (age) =>
    `Based on what you watched, your film age is ${age} years. This year you trusted the old classics (or the VHS era) more than this year's releases.`,
  s_age_mid: (age) =>
    `Based on what you watched, your film age is ${age} years. You don't chase every premiere, but you haven't moved into the past either.`,
  s_age_fresh_title: "Fresh out of the oven.",
  s_age_fresh: (p) => `${p}% of your films came out this year — you really were at every premiere.`,
  s_age_unit: "yrs",
  s_age_label: "film age",
  s_world_kicker: "You travelled the world",
  s_world_countries: "countries",
  s_world_languages: "languages",
  s_ratings_kicker: "Strictness index",
  s_ratings_avg: "average rating",
  s_ratings_low_title: "To you, four stars is basically an Oscar.",
  s_ratings_low: (avg, five) =>
    five
      ? `With a ${avg}-star average you didn't hand out praise lightly. Only ${five} films earned a full five — everyone else gets a resit.`
      : `With a ${avg}-star average you didn't hand out praise lightly. Not a single film earned a full five — everyone gets a resit.`,
  s_ratings_high_title: "You're the audience every director dreams of.",
  s_ratings_high: (avg) =>
    `With a ${avg}-star average you found something good in almost everything. Recommend you a bad film and you'll still notice the lovely cinematography.`,
  s_ratings_mid_title: "Stars aren't a gift from you, but they're not rationed either.",
  s_ratings_mid: (avg, five, half) =>
    half
      ? `A ${avg}-star average. ${five} fives, ${half} half-stars — you use both ends of the scale, just carefully.`
      : `A ${avg}-star average, ${five} fives. No half-stars this year — even the worst got a little goodwill.`,
  s_ratings_none: "No star ratings this year. The mysterious viewer.",
  s_fav_kicker: "Your best of the year",
  s_wolves_kicker: "Double feature",
  s_wolves_title: "There are two wolves inside you.",
  s_wolves_body: (art, light) =>
    `One of them analyses three-hour black-and-white dramas (${art}). The other hearts ${light} without a second thought. That's how it should be.`,
  s_review_kicker: "You wrote it down",
  s_review_by: (u, f) => `— @${u} on ${f}`,
  s_review_stats: (n, w) => `${n} reviews · ${w} words this year`,
  s_watchlist_kicker: "Watch later",
  s_watchlist_title: "Your watchlist has a life of its own.",
  s_watchlist_added: (x) =>
    `This year you saved at least ${x} films with a quiet “I'll watch it this weekend”. They're still waiting their turn — patiently, in a parallel universe.`,
  s_watchlist_none: (n) =>
    `${n} films are waiting on an “I'll get to it this weekend”. You added none this year — that's self-knowledge, of a kind.`,
  s_watchlist_big_added: "saved this year, still waiting",
  s_watchlist_big_total: "films on the list",
  s_watchlist_pace: (y) => `At this year's pace you'd finish in ${y} years.`,
  s_watchlist_pace_m: (m) => `At this year's pace you'd finish in ${m} months.`,
  s_watchlist_oldest: (t, d) => `Waiting the longest: ${t} — on the list since ${d}.`,
  quote: (q) => `“${q}”`,
  s_habits_kicker: "Little habits",
  s_habits_liked: "likes",
  s_habits_rewatch: "rewatches",
  s_habits_reviews: "reviews",
  s_persona_kicker: "Your movie personality",
  s_summary_kicker: "Year in movies",
  s_sum_films: "films",
  s_sum_hours: "hours",
  s_sum_avg: "average",
  s_sum_genre: "Top genre",
  s_sum_director: "Top director",
  personas: {
    marathoner: ["The Marathoner", "For you, “one more film” isn't a question. It's an agenda item."],
    timeTraveler: ["The Time Traveller", "New releases can wait. Meanwhile you live in film history."],
    globetrotter: ["The Globetrotter", "Subtitles aren't an obstacle for you. They're a passport."],
    critic: ["The Tough Critic", "Stars have to be earned. Most films don't."],
    enthusiast: ["The Enthusiast", "You find something worth it in every film. Sometimes it's just the score."],
    comfort: ["The Comfort Watcher", "You know how it ends. That's exactly why you watch it."],
    fresh: ["The Premiere Hunter", "If it's out, you've seen it. Nobody can spoil anything for you."],
    loyal: ["The Genre Loyalist", "You know what you like. So does your diary."],
    omnivore: ["The Omnivore", "Genre, era, country — it all fits on your schedule."],
  },
};

export let lang: Lang = (localStorageGet("lang") as Lang) ?? (navigator.language?.startsWith("hu") ? "hu" : "en");
export let t: Dict = lang === "hu" ? hu : en;

export function setLang(l: Lang) {
  lang = l;
  t = l === "hu" ? hu : en;
  try {
    localStorage.setItem("lang", l);
  } catch {}
}

function localStorageGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}

export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
