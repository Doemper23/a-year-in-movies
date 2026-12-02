// Canvas drawing toolkit. All slides draw on a 1080×1920 logical canvas,
// as pure functions of time, so playback and video export render identical frames.
import type { Watch } from "./stats";

export const W = 1080;
export const H = 1920;
export const PAD = 90;

export const FONT_DISPLAY = "'Bricolage Grotesque', 'Arial Black', sans-serif";
export const FONT_SERIF = "'Playfair Display', Georgia, serif";
export const FONT_BODY = "'Inter', 'Helvetica Neue', Arial, sans-serif";

export const C = {
  ink: "#0d0e12",
  paper: "#f6f1e7",
  orange: "#ff7a1a",
  mint: "#2fe08a",
  sky: "#45c3ff",
  pink: "#ff4f8b",
  lemon: "#ffd23f",
  violet: "#8b6cff",
  cream: "#fff6e0",
};

export type Ctx = CanvasRenderingContext2D;

// ---------- easing / timing ----------
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOut = (x: number) => {
  x = clamp(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeBack = (x: number) => {
  x = clamp(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
/** Progress 0→1 of an animation that starts at `start` seconds and lasts `dur`. */
export const prog = (t: number, start: number, dur = 0.6) => clamp((t - start) / dur);

// ---------- text ----------
export function font(ctx: Ctx, size: number, weight = 400, family = FONT_BODY) {
  ctx.font = `${weight} ${size}px ${family}`;
}

export function wrap(ctx: Ctx, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Draw wrapped text; returns the y below the last line. */
export function textBlock(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  maxLines = 99,
): number {
  let lines = wrap(ctx, text, maxW);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = ellipsize(ctx, lines[maxLines - 1] + "…", maxW);
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  return y + lines.length * lineH;
}

export function ellipsize(ctx: Ctx, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text.replace(/…$/, "");
  while (s.length > 1 && ctx.measureText(s + "…").width > maxW) s = s.slice(0, -1);
  return s.trimEnd() + "…";
}

/** Largest font size (≤ max) at which `text` fits in maxW on one line. */
export function fitSize(ctx: Ctx, text: string, maxW: number, max: number, weight = 800, family = FONT_DISPLAY) {
  let size = max;
  font(ctx, size, weight, family);
  const w = ctx.measureText(text).width;
  if (w > maxW) size = Math.floor((max * maxW) / w);
  font(ctx, size, weight, family);
  return size;
}

/** Text revealed with a rise + fade. */
export function reveal(ctx: Ctx, p: number, draw: () => void, rise = 40) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha *= easeOut(p);
  ctx.translate(0, (1 - easeOut(p)) * rise);
  draw();
  ctx.restore();
}

// ---------- shapes ----------
export function rrect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function bg(ctx: Ctx, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
}

/** Slowly drifting soft blobs for background motion.
 *  Drawn blurred at 1/8 scale and upscaled: same look, a fraction of the cost of a full-size blur. */
let blobLayer: HTMLCanvasElement | null = null;
const BS = 8;
export function blobs(ctx: Ctx, t: number, colors: string[], seed = 1) {
  blobLayer ??= Object.assign(document.createElement("canvas"), { width: W / BS, height: H / BS });
  const b = blobLayer.getContext("2d")!;
  b.clearRect(0, 0, W / BS, H / BS);
  b.filter = `blur(${90 / BS}px)`;
  colors.forEach((c, i) => {
    const a = seed * 1.7 + i * 2.1;
    const x = W * (0.5 + 0.38 * Math.sin(a + t * 0.25));
    const y = H * (0.5 + 0.38 * Math.cos(a * 1.3 + t * 0.2));
    b.fillStyle = c;
    b.globalAlpha = 0.55;
    b.beginPath();
    b.arc(x / BS, y / BS, (330 + 60 * Math.sin(t * 0.5 + i)) / BS, 0, Math.PI * 2);
    b.fill();
  });
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(blobLayer, 0, 0, W, H);
  ctx.restore();
}

/** Film-strip band across the canvas, scrolling with time. */
export function filmStrip(ctx: Ctx, y: number, t: number, color: string, hole: string, speed = 60, h = 110) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(0, y, W, h);
  ctx.fillStyle = hole;
  const step = 60;
  const off = (t * speed) % step;
  for (let x = -step + off; x < W + step; x += step) {
    rrect(ctx, x, y + 12, 34, 22, 5);
    ctx.fill();
    rrect(ctx, x, y + h - 34, 34, 22, 5);
    ctx.fill();
  }
  ctx.restore();
}

export function grain(ctx: Ctx, t: number) {
  // Cheap deterministic film grain: a few hundred faint specks.
  ctx.save();
  ctx.globalAlpha = 0.06;
  let s = Math.floor(t * 24) * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 260; i++) ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
  ctx.restore();
}

export function stars(ctx: Ctx, rating: number, x: number, y: number, size: number, color: string) {
  font(ctx, size, 700, FONT_BODY);
  ctx.fillStyle = color;
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  ctx.fillText("★".repeat(full) + (half ? "½" : ""), x, y);
}

// ---------- images ----------
const cache = new Map<string, HTMLImageElement | null>();

export function proxied(url: string): string {
  return `/api/lb?img=${encodeURIComponent(url)}`;
}

/** Load images up front; failures are remembered as null and drawn as placeholders. */
export async function preload(urls: (string | null | undefined)[], timeoutMs = 12000): Promise<void> {
  const todo = [...new Set(urls.filter((u): u is string => !!u && !cache.has(u)))];
  await Promise.all(
    todo.map(
      (u) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          const timer = setTimeout(() => {
            cache.set(u, null);
            resolve();
          }, timeoutMs);
          img.onload = () => {
            clearTimeout(timer);
            cache.set(u, img);
            resolve();
          };
          img.onerror = () => {
            clearTimeout(timer);
            cache.set(u, null);
            resolve();
          };
          img.src = u.startsWith("data:") || u.startsWith("/") ? u : proxied(u);
        }),
    ),
  );
}

export function getImg(url: string | null | undefined): HTMLImageElement | null {
  return url ? cache.get(url) ?? null : null;
}

/** Upscale Letterboxd's resized poster URL (…-0-230-0-345-crop.jpg) for sharper output. */
export function posterUrl(w: Watch | null | undefined): string | null {
  const p = w?.film?.poster;
  if (!p) return null;
  return p.replace(/-0-\d+-0-\d+-crop/, "-0-500-0-750-crop");
}

const PLACEHOLDER = [C.orange, C.mint, C.sky, C.pink, C.lemon, C.violet];

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/** Poster (2:3) with rounded corners and shadow; draws a typographic placeholder if missing. */
export function poster(ctx: Ctx, w: Watch, x: number, y: number, width: number, opts: { shadow?: boolean } = {}) {
  const h = width * 1.5;
  const r = Math.max(6, width * 0.04);
  ctx.save();
  if (opts.shadow !== false) {
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = width * 0.12;
    ctx.shadowOffsetY = width * 0.04;
  }
  rrect(ctx, x, y, width, h, r);
  const img = getImg(posterUrl(w));
  const base = PLACEHOLDER[hash(w.title) % PLACEHOLDER.length];
  ctx.fillStyle = img ? "#222" : base;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  if (img) {
    ctx.drawImage(img, x, y, width, h);
  } else {
    // Placeholder: stripes + title.
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    for (let i = -h; i < width + h; i += width * 0.22) {
      ctx.beginPath();
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i + width * 0.11, y);
      ctx.lineTo(x + i + width * 0.11 - h, y + h);
      ctx.lineTo(x + i - h, y + h);
      ctx.fill();
    }
    ctx.fillStyle = C.ink;
    const fs = Math.max(14, width * 0.13);
    font(ctx, fs, 800, FONT_DISPLAY);
    ctx.textBaseline = "top";
    textBlock(ctx, w.film?.title ?? w.title, x + width * 0.08, y + width * 0.1, width * 0.84, fs * 1.05, 5);
    font(ctx, fs * 0.7, 600, FONT_BODY);
    const yr = w.film?.year ?? w.year;
    if (yr) ctx.fillText(String(yr), x + width * 0.08, y + h - width * 0.1 - fs * 0.7);
    ctx.textBaseline = "alphabetic";
  }
  ctx.restore();
}

export function avatar(ctx: Ctx, url: string | null, name: string, cx: number, cy: number, r: number, ring: string) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
  ctx.fillStyle = ring;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const img = getImg(url);
  if (img) ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  else {
    ctx.fillStyle = C.ink;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = ring;
    font(ctx, r, 800, FONT_DISPLAY);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((name[0] ?? "?").toUpperCase(), cx, cy + r * 0.05);
  }
  ctx.restore();
}
