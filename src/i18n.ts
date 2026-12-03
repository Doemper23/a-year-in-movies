import type { RoleKey } from "./stats";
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
const GENRES_HU = {
    Action: "akció", Adventure: "kaland", Animation: "animáció", Comedy: "vígjáték", Crime: "krimi", Documentary: "dokumentumfilm",
    Drama: "dráma", Family: "családi", Fantasy: "fantasy", History: "történelmi", Horror: "horror", Music: "zenés", Mystery: "rejtély",
    Romance: "romantikus", "Science Fiction": "sci-fi", Thriller: "thriller", "TV Movie": "tévéfilm", War: "háborús", Western: "western",
  } as Record<string, string>;
const COUNTRIES_HU = {
    USA: "USA", UK: "Egyesült Királyság", France: "Franciaország", Germany: "Németország", Italy: "Olaszország", Spain: "Spanyolország",
    Japan: "Japán", "South Korea": "Dél-Korea", China: "Kína", "Hong Kong": "Hongkong", Taiwan: "Tajvan", India: "India", Hungary: "Magyarország",
    Canada: "Kanada", Australia: "Ausztrália", "New Zealand": "Új-Zéland", Mexico: "Mexikó", Brazil: "Brazília", Argentina: "Argentína",
    Iran: "Irán", Turkey: "Törökország", Sweden: "Svédország", Denmark: "Dánia", Norway: "Norvégia", Finland: "Finnország", Ireland: "Írország",
    Belgium: "Belgium", Netherlands: "Hollandia", Poland: "Lengyelország", Czechia: "Csehország", "Czech Republic": "Csehország",
    Romania: "Románia", Austria: "Ausztria", Switzerland: "Svájc", Greece: "Görögország", Portugal: "Portugália", Russia: "Oroszország",
    "Russian Federation": "Oroszország", USSR: "Szovjetunió", "Soviet Union": "Szovjetunió", Ukraine: "Ukrajna", Israel: "Izrael", Egypt: "Egyiptom",
    "South Africa": "Dél-Afrika", Thailand: "Thaiföld", Indonesia: "Indonézia", Philippines: "Fülöp-szigetek", Chile: "Chile", Colombia: "Kolumbia",
    Iceland: "Izland", Serbia: "Szerbia", Croatia: "Horvátország", Slovakia: "Szlovákia", Lebanon: "Libanon", Senegal: "Szenegál",
  } as Record<string, string>;
const LANGS_HU = {
    English: "angol", French: "francia", German: "német", Italian: "olasz", Spanish: "spanyol", Japanese: "japán", Korean: "koreai",
    Mandarin: "mandarin", Chinese: "kínai", Cantonese: "kantoni", Hindi: "hindi", Hungarian: "magyar", Persian: "perzsa", Farsi: "perzsa",
    Portuguese: "portugál", Russian: "orosz", Swedish: "svéd", Danish: "dán", Norwegian: "norvég", Finnish: "finn", Polish: "lengyel",
    Czech: "cseh", Romanian: "román", Turkish: "török", Greek: "görög", Dutch: "holland", Arabic: "arab", Hebrew: "héber", Thai: "thai",
    Indonesian: "indonéz", Icelandic: "izlandi", Serbian: "szerb", Croatian: "horvát", Ukrainian: "ukrán", "No spoken language": "némafilm",
  } as Record<string, string>;

const EPITHET_HU: Record<string, string> = {
  Drama: "Melankolikus", Comedy: "Vidám", Horror: "Éjféli", Thriller: "Gyanakvó", "Science Fiction": "Csillagközi", Animation: "Rajzolt Lelkű",
  Documentary: "Tényfeltáró", Romance: "Romantikus", Crime: "Alvilági", Action: "Robbanékony", Fantasy: "Varázslatos", Mystery: "Rejtélyes",
  Adventure: "Kalandvágyó", Family: "Családbarát", History: "Korhű", War: "Frontvonalbeli", Music: "Ritmusos", Western: "Vadnyugati", "TV Movie": "Képernyőhű",
};
const EPITHET_EN: Record<string, string> = {
  Drama: "Melancholic", Comedy: "Cheerful", Horror: "Midnight", Thriller: "Suspicious", "Science Fiction": "Interstellar", Animation: "Hand-Drawn",
  Documentary: "Fact-Checking", Romance: "Romantic", Crime: "Underworld", Action: "Explosive", Fantasy: "Enchanted", Mystery: "Mysterious",
  Adventure: "Adventurous", Family: "Family-Friendly", History: "Period-Accurate", War: "Frontline", Music: "Rhythmic", Western: "Wild West", "TV Movie": "Small-Screen",
};
const ROLE_HU: Record<RoleKey, string> = {
  critic: "Kritikus", chronicler: "Krónikás", fan: "Rajongó", juror: "Zsűritag", returner: "Visszatérő", explorer: "Felfedező", regular: "Mozijáró",
};
const ROLE_EN: Record<RoleKey, string> = {
  critic: "Critic", chronicler: "Chronicler", fan: "Superfan", juror: "Juror", returner: "Returner", explorer: "Explorer", regular: "Moviegoer",
};
const TAGLINE_HU: Record<string, string> = {
  Drama: "Néha a csend mond el mindent.", Comedy: "Nevetni ér. Hangosan is.", Horror: "Ne nézz a kanapé mögé.",
  Thriller: "Senkiben ne bízz. A stáblistában sem.", "Science Fiction": "A jövő már be van logolva.", Animation: "Kézzel rajzolva, szívvel nézve.",
  Documentary: "Minden szava igaz. Majdnem.", Romance: "Két ember, egy pléd, száz film.", Crime: "Az alibi: épp filmet néztem.",
  Action: "Robbanások, lassított felvételben.", Fantasy: "Térkép nincs. Sárkányok vannak.", Mystery: "A tettes a narrátor. Talán.",
  Adventure: "A kanapé is lehet expedíció.", Family: "Mindenki ül, mindenki néz.", History: "A múlt nem múlik el. Csak újranézzük.",
  War: "Tűzszünet csak a stáblista alatt.", Music: "Hangosabban. Még hangosabban.", Western: "Ebben a városban csak egy kanapé van.", "TV Movie": "Most a tévében. És nálad.",
};
const TAGLINE_EN: Record<string, string> = {
  Drama: "Sometimes silence says everything.", Comedy: "Laughing allowed. Loudly.", Horror: "Don't look behind the couch.",
  Thriller: "Trust no one. Not even the credits.", "Science Fiction": "The future is already logged.", Animation: "Drawn by hand, watched with heart.",
  Documentary: "Every word is true. Almost.", Romance: "Two people, one blanket, a hundred films.", Crime: "The alibi: I was watching a film.",
  Action: "Explosions, in slow motion.", Fantasy: "No map. Dragons, though.", Mystery: "The narrator did it. Maybe.",
  Adventure: "The couch can be an expedition.", Family: "Everyone sits, everyone watches.", History: "The past isn't over. We rewatch it.",
  War: "Ceasefire only during the credits.", Music: "Louder. Even louder.", Western: "This town has only one couch.", "TV Movie": "Now on TV. And at yours.",
};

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
  gestures: "Koppintás: szünet / lejátszás · Húzd balra vagy jobbra: lapozás · Billentyűzet: ← → és szóköz",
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
  s_top_sub: (n: number, y: number) => `${n} ${y}-es megjelenést láttál. Ezek maradtak meg.`,
  s_genres_kicker: "A műfajaid",
  s_genres_top: "Első helyen:",
  s_crew_kicker: "Stáb és múzsa",
  s_crew_title: "Ha idén filmet forgattál volna, már megvan a stábod.",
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
  s_wolves_kicker: "Dupla műsor",
  s_wolves_title: "Két farkas él benned.",
  s_wolves_body: (art: string, light: string) =>
    `Az egyik háromórás fekete-fehér drámákat elemez (${art}), a másik pedig habozás nélkül szívecskézi ${huArticle(light)} ${light} című filmet. És ez így van rendjén.`,
  s_review_kicker: "Kiírtad magadból",
  s_review_by: (u: string, f: string) => `— @${u} ${huArticle(f)} ${f} filmről`,
  s_watchlist_kicker: "Később megnézem",
  s_watchlist_title: "A Watchlisted már önálló életet él.",
  s_watchlist_oldest: (t: string, d: string) => `A legrégebben várakozó: ${t} — ${d} óta a listán.`,
  quote: (q: string) => `„${q}”`,
  genres: GENRES_HU,
  genre: (g: string) => GENRES_HU[g] ?? g.toLowerCase(),
  country: (c: string) => COUNTRIES_HU[c] ?? c,
  language: (l: string) => LANGS_HU[l] ?? l.toLowerCase(),
  s_fav_kicker: "Az idei legjobb értékeléseid",
  s_fav_sub: "Régebbi filmek, csillag szerint. Holtversenyben az ábécé dönt.",
  s_crew_title_full: "Ha idén filmet forgattál volna, már megvan a stábod.",
  s_crew_title_one: "Idén ő volt a kedvenc alkotód.",
  s_role_director: "Rendező",
  s_role_writer: "Forgatókönyv",
  s_role_dop: "Operatőr",
  s_role_cast: "Szereplők",
  s_role_actor: "A vásznon",
  s_crew_views: (n: number) => `${n} megtekintés`,
  s_crew_why: (views: number, films: number, avg: string | null) =>
    `Miért az első? ${views} megtekintés, ${films} különböző film${avg ? `, és átlagosan ${avg} csillagot adtál neki` : ""}.`,
  s_crew_outro: "Kezdhetitek írni a közös forgatókönyvet.",
  s_crew_also_actor: (a: string, n: number) => `A vásznon pedig ${a} bukkant fel a legtöbbször: ${n} alkalommal.`,
  s_age_kicker: "Időgép",
  s_age_now: (y: number) => `Most ${y} van.`,
  s_age_past: (d: number) => `De te idén mégis ${huDecade(d)} éveket preferáltad.`,
  s_age_present: "És a moziban is a mában élsz.",
  s_age_decade: (d: number) => `${d}-${huDecade(d).split("-")[1]} évek`,
  s_age_past_body: (p: number, oldest: string, y: number, ago: number) =>
    `A filmjeid ${p}%-a ebből az évtizedből jött. A legrégebbi, amit láttál: ${oldest} (${y}) – ${ago} évvel ezelőttről.`,
  s_age_present_body: (p: number, q: number, oldest: string | null, y: number | null) =>
    `A filmjeid ${p}%-a idén jött ki, ${q}%-a az elmúlt öt évben.${oldest ? ` A múltba ritkán néztél vissza – a legmesszebb ${huArticle(oldest)} ${oldest} (${y}) vitt.` : ""}`,
  s_world_kicker: "Útlevél",
  s_world_title: (n: number) => `${n} ország pecsétje került idén az útleveledbe.`,
  s_world_body: (top: string, n: number, langs: number, other: string | null, otherN: number, nonEn: number | null) =>
    [
      `A leghosszabb tartózkodás: ${top} (${n} film).`,
      langs >= 2 ? `${langs} nyelven szóltak hozzád a filmek${other ? `, az angol után ${huArticle(other)} ${other} volt a leggyakoribb (${otherN} film)` : ""}.` : "",
      nonEn != null && nonEn > 0 ? `A filmjeid ${nonEn}%-a nem angolul beszélt. A felirat nálad nem akadály.` : "",
    ]
      .filter(Boolean)
      .join(" "),
  s_world_stamp_unit: (n: number) => `${n} FILM`,
  s_passport: "ÚTLEVÉL · PASSPORT",
  s_review_masthead: "NAPI KRITIKA",
  s_review_dateline: (d: string, y: number) => `${d} · ${y - 2010}. évfolyam · Ára: egy mozijegy`,
  s_review_byline: (u: string) => `Írta: @${u}`,
  s_review_long_title: "Idén nem spóroltál a karakterekkel.",
  s_review_long_sub: (c: string) => `${c} leütést használtál filmkritikák írására.`,
  s_review_cont: "…folytatás a 12. oldalon",
  s_review_n: "kritika",
  s_review_words: "szó",
  s_review_chars: "leütés",
  s_watchlist_total: "film a listán",
  s_watchlist_new: "idén mentett, még vár",
  s_watchlist_first: "film, amit idén láttál először",
  s_watchlist_body: (total: number, added: number, first: number) =>
    added
      ? `${total} film vár a listán. Idén legalább ${added} új került fel, közben ${first} filmet láttál életedben először.`
      : `${total} film vár a listán. Az idei mentéseid közül egy sem várakozik – közben ${first} filmet láttál életedben először.`,
  s_watchlist_growing: (y: string) => `Konklúzió: a lista gyorsabban nő, mint ahogy fogy. Ha ma abbahagynád a mentést, ${y} év alatt érnél a végére.`,
  s_watchlist_years: (y: string) => `Konklúzió: ha ma abbahagynád a mentést, idei tempóddal ${y} év alatt érnél a végére.`,
  s_watchlist_soon: "Konklúzió: idei tempóddal egy éven belül kiürülne. Elméletben.",
  s_watchlist_note: "Az export nem mutatja, melyik megnézett film jött a listáról – ezt a Letterboxd nem tárolja.",
  s_persona_kicker: "Az alteregód",
  s_poster_kicker: "Most a mozikban",
  persona_name: (genre: string | null, role: RoleKey) => {
    const ep = (genre && EPITHET_HU[genre]) || "Mindenevő";
    return `${cap(huArticle(ep))} ${ep} ${ROLE_HU[role]}`;
  },
  persona_levels: ["Alkalmi néző", "Rendszeres mozijáró", "Cinefil", "Fesztiválakkreditált", "Élő filmarchívum"],
  persona_level: (l: number) => `Cinefil-szint: ${l}/5`,
  persona_why: (n: number, avg: string | null, reviews: number, genre: string | null) =>
    `${n} film${avg ? `, ${avg}★ átlag` : ""}, ${reviews} kritika${genre ? `, ${genre} az élen` : ""}.`,
  persona_power: (k: "marathon" | "streak" | "reviews" | "hours", n: number) =>
    "Különleges képesség: " +
    { marathon: `${n} film egyetlen nap alatt.`, streak: `${n} nap egymás után film, szünet nélkül.`, reviews: `${n} kritika – a stáblista után is van mondanivalód.`, hours: `${n} óra a sötétben, panasz nélkül.` }[k],
  persona_tagline: (genre: string | null) => (genre && TAGLINE_HU[genre]) || "Minden műfajban otthon.",
  poster_presents: (u: string) => `@${u} bemutatja`,
  poster_starring: "Főszerepben",
  poster_directed: "Rendezte",
  poster_guest: "Vendégszereplő",
  poster_release: (y: number) => `Csak a kanapén · ${y}`,
  poster_billing: (n: number, h: number) => `${n} FILM · ${h} ÓRA`,
  s_habits_kicker: "Apró szokások",
  s_habits_liked: "szív",
  s_habits_rewatch: "újranézés",
  s_habits_reviews: "kritika",
  s_summary_kicker: "Az éved filmekben",
  s_sum_films: "film",
  s_sum_hours: "óra",
  s_sum_avg: "átlag",
  s_sum_genre: "Top 3 műfaj",
  s_sum_director: "Top rendező",
  s_sum_top4: (y: number) => `${y} top 4`,
  s_sum_actor: "Top színész",
  s_world_top10: "Top 10 ország",
  s_span_oldest: "A legrégebbi",
  s_span_newest: "A legújabb",
  s_span_title: (n: number) => `${n} év filmtörténet egyetlen naplóban.`,
  s_span_body: (n: number) => `Ennyi idő telt el a két film között. Te idén mindkettőt megnézted – valószínűleg ugyanazon a kanapén.`,
  s_wolves_runtime: (m: number) => `${Math.floor(m / 60)} óra ${m % 60} perc`,
  s_wolves_you: (r: number) => `tőled ${fmtNum(r, 1)}★`,
  s_wolves_crowd: (a: string) => `közösség ${a}★`,
  s_wolves_heart: "mégis ♥",
  noCrew: "A filmoldalakról nem jött le író- és operatőradat, ezért a stáb hiányos lehet.",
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
  gestures: "Tap: pause / play · Swipe left or right: change slide · Keyboard: ← → and space",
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
  s_top_sub: (n, y) => `You saw ${n} films released in ${y}. These stayed.`,
  s_genres_kicker: "Your genres",
  s_genres_top: "Number one:",
  s_crew_kicker: "Cast and crew",
  s_crew_title: "If you'd shot a film this year, you'd already have a crew.",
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
  s_wolves_kicker: "Double feature",
  s_wolves_title: "There are two wolves inside you.",
  s_wolves_body: (art, light) =>
    `One of them analyses three-hour black-and-white dramas (${art}). The other hearts ${light} without a second thought. That's how it should be.`,
  s_review_kicker: "You wrote it down",
  s_review_by: (u, f) => `— @${u} on ${f}`,
  s_watchlist_kicker: "Watch later",
  s_watchlist_title: "Your watchlist has a life of its own.",
  s_watchlist_oldest: (t, d) => `Waiting the longest: ${t} — on the list since ${d}.`,
  quote: (q) => `“${q}”`,
  genres: {} as Record<string, string>,
  genre: (g: string) => g,
  country: (c: string) => c,
  language: (l: string) => l,
  s_fav_kicker: "Your best ratings this year",
  s_fav_sub: "Older films, by stars. Ties go alphabetical.",
  s_crew_title_full: "If you'd shot a film this year, you'd already have a crew.",
  s_crew_title_one: "This year, they were your favourite filmmaker.",
  s_role_director: "Director",
  s_role_writer: "Screenplay",
  s_role_dop: "Cinematography",
  s_role_cast: "Cast",
  s_role_actor: "On screen",
  s_crew_views: (n) => `${n} viewings`,
  s_crew_why: (views, films, avg) => `Why first? ${views} viewings, ${films} different films${avg ? `, and an average of ${avg} stars from you` : ""}.`,
  s_crew_outro: "Time to start on the screenplay.",
  s_crew_also_actor: (a, n) => `On screen, ${a} showed up the most: ${n} times.`,
  s_age_kicker: "Time machine",
  s_age_now: (y) => `It's ${y}.`,
  s_age_past: (d) => `And yet this year you preferred the ${d}s.`,
  s_age_present: "And at the movies, you live in the present too.",
  s_age_decade: (d) => `the ${d}s`,
  s_age_past_body: (p, oldest, y, ago) => `${p}% of your films came from that decade. The oldest you saw: ${oldest} (${y}) – from ${ago} years ago.`,
  s_age_present_body: (p, q, oldest, y) =>
    `${p}% of your films came out this year, ${q}% in the last five.${oldest ? ` You rarely looked back – the furthest was ${oldest} (${y}).` : ""}`,
  s_world_kicker: "Passport",
  s_world_title: (n) => `${n} countries stamped your passport this year.`,
  s_world_body: (top, n, langs, other, otherN, nonEn) =>
    [
      `Longest stay: ${top} (${n} films).`,
      langs >= 2 ? `Films spoke to you in ${langs} languages${other ? `; after English, ${other} came up most (${otherN} films)` : ""}.` : "",
      nonEn != null && nonEn > 0 ? `${nonEn}% of your films weren't in English. Subtitles don't scare you.` : "",
    ]
      .filter(Boolean)
      .join(" "),
  s_world_stamp_unit: (n) => `${n} FILMS`,
  s_passport: "PASSPORT",
  s_review_masthead: "THE DAILY REVIEW",
  s_review_dateline: (d, y) => `${d} · Vol. ${y - 2010} · Price: one cinema ticket`,
  s_review_byline: (u) => `By @${u}`,
  s_review_long_title: "You didn't hold back on characters this year.",
  s_review_long_sub: (c) => `${c} characters typed into film reviews.`,
  s_review_cont: "…continued on page 12",
  s_review_n: "reviews",
  s_review_words: "words",
  s_review_chars: "characters",
  s_watchlist_total: "films on the list",
  s_watchlist_new: "saved this year, still waiting",
  s_watchlist_first: "films you saw for the first time",
  s_watchlist_body: (total, added, first) =>
    added
      ? `${total} films are waiting on the list. At least ${added} were added this year, while you saw ${first} films for the first time ever.`
      : `${total} films are waiting on the list. None of this year's saves is still waiting – meanwhile you saw ${first} films for the first time ever.`,
  s_watchlist_growing: (y) => `Conclusion: the list grows faster than it shrinks. If you stopped saving today, you'd finish in ${y} years.`,
  s_watchlist_years: (y) => `Conclusion: if you stopped saving today, at this year's pace you'd finish in ${y} years.`,
  s_watchlist_soon: "Conclusion: at this year's pace it would be empty within a year. In theory.",
  s_watchlist_note: "The export doesn't show which watched films came off the list – Letterboxd doesn't keep that.",
  s_persona_kicker: "Your alter ego",
  s_poster_kicker: "Now showing",
  persona_name: (genre, role) => `The ${(genre && EPITHET_EN[genre]) || "Omnivorous"} ${ROLE_EN[role]}`,
  persona_levels: ["Casual viewer", "Regular", "Cinephile", "Festival-accredited", "Living film archive"],
  persona_level: (l) => `Cinephile level: ${l}/5`,
  persona_why: (n, avg, reviews, genre) => `${n} films${avg ? `, ${avg}★ average` : ""}, ${reviews} reviews${genre ? `, ${genre.toLowerCase()} on top` : ""}.`,
  persona_power: (k, n) =>
    "Special ability: " +
    { marathon: `${n} films in a single day.`, streak: `${n} days in a row with a film.`, reviews: `${n} reviews – you still have things to say after the credits.`, hours: `${n} hours in the dark, no complaints.` }[k],
  persona_tagline: (genre) => (genre && TAGLINE_EN[genre]) || "At home in every genre.",
  poster_presents: (u) => `@${u} presents`,
  poster_starring: "Starring",
  poster_directed: "Directed by",
  poster_guest: "Special guest",
  poster_release: (y) => `Only on your couch · ${y}`,
  poster_billing: (n, h) => `${n} FILMS · ${h} HOURS`,
  s_habits_kicker: "Little habits",
  s_habits_liked: "likes",
  s_habits_rewatch: "rewatches",
  s_habits_reviews: "reviews",
  s_summary_kicker: "Year in movies",
  s_sum_films: "films",
  s_sum_hours: "hours",
  s_sum_avg: "average",
  s_sum_genre: "Top 3 genres",
  s_sum_director: "Top director",
  s_sum_top4: (y) => `Top 4 of ${y}`,
  s_sum_actor: "Top actor",
  s_world_top10: "Top 10 countries",
  s_span_oldest: "The oldest",
  s_span_newest: "The newest",
  s_span_title: (n) => `${n} years of film history in a single diary.`,
  s_span_body: (n) => `That's how far apart these two are. You watched both this year – probably on the same couch.`,
  s_wolves_runtime: (m) => `${Math.floor(m / 60)} h ${m % 60} min`,
  s_wolves_you: (r) => `you ${fmtNum(r, 1)}★`,
  s_wolves_crowd: (a) => `crowd ${a}★`,
  s_wolves_heart: "still ♥",
  noCrew: "No writer or cinematographer data came through from the film pages, so the crew may be incomplete.",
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
