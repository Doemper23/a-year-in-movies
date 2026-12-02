import { FONT_BODY, FONT_DISPLAY, posterUrl, preload } from "./draw";
import { LoadError, enrichCsv, entriesFromCsv, loadFromLetterboxd, readExportFile, type Loaded, type Progress } from "./data";
import { demoData } from "./demo";
import { allPngsZip, canEncodeMp4, download, exportMp4, exportRecorder, slidePng } from "./export";
import { lang, setLang, t } from "./i18n";
import { Player } from "./player";
import { buildSlides, type Slide } from "./slides";
import { computeWrapped, type Wrapped } from "./stats";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const home = $("home");
const story = $("story");
const status = $("status");
const form = $<HTMLFormElement>("form");
const userInput = $<HTMLInputElement>("user");
const yearSel = $<HTMLSelectElement>("year");

let player: Player | null = null;
let slides: Slide[] = [];
let current: Wrapped | null = null;
let busy = false;

// ---------- i18n ----------
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll<HTMLElement>("[data-t]").forEach((el) => {
    const v = (t as any)[el.dataset.t!];
    if (typeof v === "string") el.textContent = v;
  });
  document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
}
document.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach((b) =>
  b.addEventListener("click", () => {
    setLang(b.dataset.lang as "hu" | "en");
    applyLang();
    if (current) show(current); // rebuild slide texts
  }),
);

// ---------- year picker: default to the current year, but last year in January ----------
const now = new Date();
const defaultYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
for (let y = now.getFullYear(); y >= 2011; y--) yearSel.add(new Option(String(y), String(y), false, y === defaultYear));

// ---------- loading ----------
function setStatus(msg: string, error = false) {
  status.textContent = msg;
  status.classList.toggle("error", error);
}

const progress: Progress = (m) => {
  if (m.kind === "profile") setStatus(t.loadingProfile);
  else if (m.kind === "diary") setStatus(t.loadingDiary(m.n, m.page));
  else if (m.kind === "films") setStatus(t.loadingFilms(m.done, m.total));
  else setStatus(t.resolving(m.done, m.total));
};

function errorText(e: unknown, year: number): string {
  if (e instanceof LoadError) {
    if (e.code === "notFound") return t.errNotFound;
    if (e.code === "blocked") return t.errBlocked;
    if (e.code === "noEntries") return t.errNoEntries(year);
    return t.errGeneric + e.message;
  }
  if (e instanceof Error && e.message === "NO_ENTRIES") return t.errNoEntries(year);
  return t.errGeneric + (e instanceof Error ? e.message : String(e));
}

async function run(load: () => Promise<Loaded>, year: number) {
  if (busy) return;
  busy = true;
  document.querySelectorAll<HTMLButtonElement>("#home button").forEach((b) => (b.disabled = true));
  try {
    const data = await load();
    const w = computeWrapped(year, data.profile, data.entries, data.films);
    setStatus(t.loadingPosters);
    await Promise.all([
      document.fonts.load(`800 100px ${FONT_DISPLAY}`),
      document.fonts.load(`500 40px ${FONT_BODY}`),
      document.fonts.load(`800 40px ${FONT_BODY}`),
    ]).catch(() => {});
    await preload([w.profile.avatar, ...w.watches.map(posterUrl)].slice(0, 400));
    setStatus("");
    current = w;
    show(w);
    history.pushState({ story: true }, "", `#${w.profile.username}/${year}`);
  } catch (e) {
    console.error(e);
    setStatus(errorText(e, year), true);
  } finally {
    busy = false;
    document.querySelectorAll<HTMLButtonElement>("#home button").forEach((b) => (b.disabled = false));
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const user = userInput.value.trim().replace(/^@/, "").replace(/^https?:\/\/letterboxd\.com\//, "").replace(/\/.*$/, "");
  const year = Number(yearSel.value);
  try {
    localStorage.setItem("aym-user", user);
  } catch {}
  run(() => loadFromLetterboxd(user, year, progress), year);
});

$<HTMLInputElement>("file").addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const year = Number(yearSel.value);
  run(async () => {
    const bundle = await readExportFile(file);
    const { entries, username } = entriesFromCsv(bundle);
    if (!entries.some((x) => x.date.startsWith(String(year)))) throw new LoadError("noEntries");
    const inYear = entries.filter((x) => x.date.startsWith(String(year)));
    const films = await enrichCsv(inYear, progress).catch(() => ({}));
    const name = username ?? (userInput.value.trim() || "letterboxd");
    let profile = { username: name, displayName: name, avatar: null as string | null };
    if (username) {
      try {
        const r = await fetch(`/api/profile?user=${encodeURIComponent(username)}`);
        if (r.ok) profile = await r.json();
      } catch {}
    }
    return { profile, entries: inYear, films };
  }, year);
  (e.target as HTMLInputElement).value = "";
});

$("demo").addEventListener("click", () => {
  const year = Number(yearSel.value);
  run(async () => demoData(year), year);
});

// ---------- story ----------
const warn = $("warn");
const exportStatus = $("exportStatus");

function show(w: Wrapped) {
  slides = buildSlides(w);
  player?.destroy();
  home.hidden = true;
  story.hidden = false;
  player = new Player($<HTMLCanvasElement>("canvas"), $("bars"), slides);
  player.onChange = () => ($("pause").textContent = player!.paused ? "▶" : "❚❚");
  warn.textContent = w.metaCoverage < 0.8 ? t.partialMeta(Math.round(w.metaCoverage * 100)) : "";
  $("share").hidden = !("canShare" in navigator);
  if (import.meta.env.DEV) (window as any).__aym = { slides, wrapped: w };
}

function back() {
  player?.destroy();
  player = null;
  current = null;
  story.hidden = true;
  home.hidden = false;
}
$("back").addEventListener("click", () => history.back());
window.addEventListener("popstate", () => {
  if (!story.hidden) back();
});

$("prev").addEventListener("click", () => player?.prev());
$("next").addEventListener("click", () => player?.next());
$("pause").addEventListener("click", () => player?.toggle());

const fileBase = () => `year-in-movies-${current!.profile.username}-${current!.year}`;

async function exporting(fn: () => Promise<void>) {
  const buttons = document.querySelectorAll<HTMLButtonElement>(".controls button");
  buttons.forEach((b) => (b.disabled = true));
  const wasPaused = player?.paused;
  if (player && !wasPaused) player.toggle();
  try {
    await fn();
  } catch (e) {
    console.error(e);
    exportStatus.textContent = t.errGeneric + (e as Error).message;
    exportStatus.classList.add("error");
    return;
  } finally {
    buttons.forEach((b) => (b.disabled = false));
    if (player && !wasPaused) player.toggle();
  }
  exportStatus.textContent = "";
  exportStatus.classList.remove("error");
}

$("png").addEventListener("click", () =>
  exporting(async () => {
    const s = slides[player!.index];
    download(await slidePng(s), `${fileBase()}-${String(player!.index + 1).padStart(2, "0")}-${s.id}.png`);
  }),
);

$("zip").addEventListener("click", () =>
  exporting(async () => {
    exportStatus.textContent = "…";
    download(await allPngsZip(slides, fileBase()), `${fileBase()}.zip`);
  }),
);

$("video").addEventListener("click", () =>
  exporting(async () => {
    exportStatus.classList.remove("error");
    if (canEncodeMp4()) {
      try {
        const blob = await exportMp4(slides, (p) => (exportStatus.textContent = t.exporting(Math.round(p * 100))));
        download(blob, `${fileBase()}.mp4`);
        return;
      } catch (e) {
        console.warn("WebCodecs export failed, falling back to MediaRecorder", e);
      }
    }
    const { blob, ext } = await exportRecorder(slides, (p) => (exportStatus.textContent = t.recording(Math.round(p * 100))));
    download(blob, `${fileBase()}.${ext}`);
  }),
);

$("share").addEventListener("click", () =>
  exporting(async () => {
    const s = slides[player!.index];
    const file = new File([await slidePng(s)], `${fileBase()}-${s.id}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "A Year in Movies" }).catch(() => {});
    } else download(file, file.name);
  }),
);

// ---------- boot ----------
applyLang();
try {
  userInput.value = localStorage.getItem("aym-user") ?? "";
} catch {}
const m = location.hash.match(/^#([A-Za-z0-9_]{1,30})\/(\d{4})$/);
if (m) {
  userInput.value = m[1];
  yearSel.value = m[2];
  history.replaceState(null, "", location.pathname);
  if (m[1] === "demo") $("demo").click();
  else form.requestSubmit();
}
