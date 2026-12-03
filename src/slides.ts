import {
  C,
  FONT_BODY,
  FONT_DISPLAY,
  FONT_SERIF,
  H,
  PAD,
  W,
  avatar,
  bg,
  blobs,
  clamp,
  easeBack,
  easeInOut,
  easeOut,
  ellipsize,
  filmStrip,
  fitSize,
  font,
  grain,
  poster,
  prog,
  reveal,
  rrect,
  stars,
  textBlock,
  wrap,
  type Ctx,
} from "./draw";
import { fmtNum, t as tr } from "./i18n";
import type { Ranked, Wrapped } from "./stats";

export interface Slide {
  id: string;
  duration: number;
  draw: (ctx: Ctx, t: number) => void;
  /** Optional: swap to another pick (e.g. another review) and replay. */
  shuffle?: () => void;
}

// ---------- shared chrome ----------
function chrome(ctx: Ctx, w: Wrapped, fg: string) {
  ctx.save();
  ctx.fillStyle = fg;
  ctx.globalAlpha = 0.75;
  font(ctx, 30, 700, FONT_BODY);
  ctx.textAlign = "left";
  ctx.fillText(`@${w.profile.username}`, PAD, H - 90);
  ctx.textAlign = "right";
  ctx.fillText(`A YEAR IN MOVIES · ${w.year}`, W - PAD, H - 90);
  ctx.restore();
}

function kicker(ctx: Ctx, text: string, t: number, color: string, y = 250) {
  reveal(ctx, prog(t, 0.1, 0.5), () => {
    font(ctx, 40, 700, FONT_BODY);
    ctx.fillStyle = color;
    ctx.textAlign = "left";
    ctx.fillText(text.toUpperCase(), PAD, y);
    ctx.fillRect(PAD, y + 26, 90 * easeOut(prog(t, 0.2, 0.6)), 8);
  });
}

function countUp(t: number, start: number, dur: number, target: number) {
  return Math.round(target * easeInOut(prog(t, start, dur)));
}

/** Ranked list with proportional bars. */
function rankList(ctx: Ctx, items: Ranked[], t: number, y0: number, fg: string, bar: string, start = 0.6, rowH = 150) {
  const max = items[0]?.count ?? 1;
  items.forEach((it, i) => {
    const p = prog(t, start + i * 0.18, 0.6);
    reveal(ctx, p, () => {
      const y = y0 + i * rowH;
      font(ctx, 44, 800, FONT_DISPLAY);
      ctx.fillStyle = fg;
      ctx.globalAlpha *= 0.55;
      ctx.textAlign = "left";
      ctx.fillText(String(i + 1).padStart(2, "0"), PAD, y + 46);
      ctx.globalAlpha /= 0.55;
      font(ctx, 52, 800, FONT_DISPLAY);
      ctx.fillText(ellipsize(ctx, it.name, W - PAD * 2 - 260), PAD + 90, y + 46);
      font(ctx, 40, 700, FONT_BODY);
      ctx.textAlign = "right";
      ctx.fillText(String(it.count), W - PAD, y + 46);
      const bw = (W - PAD * 2 - 90) * (it.count / max) * easeOut(prog(t, start + 0.2 + i * 0.18, 0.8));
      ctx.fillStyle = bar;
      rrect(ctx, PAD + 90, y + 72, Math.max(bw, 12), 18, 9);
      ctx.fill();
    });
  });
}

// ---------- slides ----------
export function buildSlides(w: Wrapped): Slide[] {
  const S: Slide[] = [];
  const T = tr;
  const meta = w.metaCoverage > 0.2;

  // 1. Intro
  S.push({
    id: "intro",
    duration: 5,
    draw(ctx, t) {
      bg(ctx, C.ink);
      blobs(ctx, t, [C.orange, C.violet, C.pink], 1);
      filmStrip(ctx, 140, t, "rgba(255,255,255,0.08)", C.ink, 50);
      filmStrip(ctx, H - 330, t, "rgba(255,255,255,0.08)", C.ink, -50);
      const p = easeBack(prog(t, 0.2, 0.9));
      avatar(ctx, w.profile.avatar, w.profile.displayName, W / 2, 560, 130 * p, C.orange);
      reveal(ctx, prog(t, 0.6), () => {
        ctx.textAlign = "center";
        fitSize(ctx, w.profile.displayName, W - PAD * 2, 72, 800);
        ctx.fillStyle = C.cream;
        ctx.fillText(w.profile.displayName, W / 2, 820);
        font(ctx, 40, 600, FONT_BODY);
        ctx.globalAlpha *= 0.8;
        ctx.fillText(T.s_intro_kicker.toUpperCase(), W / 2, 890);
      });
      const yp = easeOut(prog(t, 1.0, 1.2));
      ctx.save();
      ctx.textAlign = "center";
      font(ctx, 400, 800, FONT_DISPLAY);
      ctx.fillStyle = C.orange;
      ctx.globalAlpha = yp;
      ctx.translate(W / 2, 1290 + (1 - yp) * 120);
      ctx.scale(0.85 + 0.15 * yp, 0.85 + 0.15 * yp);
      ctx.fillText(String(w.year), 0, 0);
      ctx.restore();
      reveal(ctx, prog(t, 2.2), () => {
        ctx.textAlign = "center";
        font(ctx, 44, 500, FONT_BODY);
        ctx.fillStyle = C.cream;
        ctx.fillText(T.s_intro_line, W / 2, 1440);
      });
      grain(ctx, t);
    },
  });

  // 2. Count
  const hours = Math.round(w.minutes / 60);
  S.push({
    id: "count",
    duration: 5.5,
    draw(ctx, t) {
      bg(ctx, C.orange);
      blobs(ctx, t, [C.lemon, C.pink], 2);
      kicker(ctx, T.s_count_kicker, t, C.ink);
      const n = countUp(t, 0.4, 2.0, w.count);
      ctx.textAlign = "left";
      ctx.fillStyle = C.ink;
      font(ctx, w.count >= 1000 ? 380 : 460, 800, FONT_DISPLAY);
      ctx.fillText(String(n), PAD - 10, 820);
      reveal(ctx, prog(t, 1.6), () => {
        font(ctx, 90, 800, FONT_DISPLAY);
        ctx.fillStyle = C.ink;
        ctx.fillText(T.s_count_unit + ".", PAD, 940);
      });
      reveal(ctx, prog(t, 2.6), () => {
        font(ctx, 64, 800, FONT_DISPLAY);
        ctx.fillStyle = C.ink;
        textBlock(ctx, T.s_count_evenings(w.count), PAD, 1180, W - PAD * 2, 76, 3);
      });
      reveal(ctx, prog(t, 3.4), () => {
        ctx.fillStyle = C.ink;
        rrect(ctx, PAD, 1580, W - PAD * 2, 130, 65);
        ctx.fill();
        ctx.fillStyle = C.orange;
        font(ctx, 52, 800, FONT_DISPLAY);
        ctx.textAlign = "center";
        ctx.fillText(T.s_count_unique(w.unique), W / 2, 1663);
      });
      chrome(ctx, w, C.ink);
    },
  });

  // 3. Cold open: the first logged film of the year, on a clapperboard
  {
    const first = w.first;
    const title = first.film?.title ?? first.title;
    const newYearsDay = first.date.endsWith("-01-01");
    S.push({
      id: "opening",
      duration: 7,
      draw(ctx, t) {
        bg(ctx, C.ink);
        blobs(ctx, t, [C.sky, C.violet], 3);
        kicker(ctx, T.s_open_kicker, t, C.sky);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 66, 800, FONT_DISPLAY);
          textBlock(ctx, T.s_open_title, PAD, 370, W - PAD * 2, 76, 3);
        });
        // Clapperboard: the hinged stick snaps shut, then the poster drops in.
        const bx = PAD, by = 620, bw = W - PAD * 2, bh = 300;
        ctx.save();
        ctx.fillStyle = "#1c1d22";
        rrect(ctx, bx, by, bw, bh, 18);
        ctx.fill();
        ctx.fillStyle = C.cream;
        font(ctx, 30, 700, FONT_BODY);
        ctx.textAlign = "left";
        ctx.fillText(T.s_open_slate, bx + 40, by + 80);
        font(ctx, 54, 800, FONT_DISPLAY);
        ctx.fillText(ellipsize(ctx, title, bw - 80), bx + 40, by + 170);
        font(ctx, 32, 600, FONT_BODY);
        ctx.globalAlpha = 0.75;
        ctx.fillText(T.fmtDate(first.date), bx + 40, by + 240);
        ctx.restore();
        const close = easeBack(prog(t, 0.9, 0.35));
        ctx.save();
        ctx.translate(bx, by - 8);
        ctx.rotate(-0.45 * (1 - close));
        const stick = (yy: number) => {
          ctx.fillStyle = C.cream;
          rrect(ctx, 0, yy - 70, bw, 70, 10);
          ctx.fill();
          ctx.fillStyle = C.ink;
          for (let x = 20; x < bw; x += 110) {
            ctx.beginPath();
            ctx.moveTo(x, yy - 70);
            ctx.lineTo(x + 55, yy - 70);
            ctx.lineTo(x + 20, yy);
            ctx.lineTo(x - 35, yy);
            ctx.fill();
          }
        };
        stick(0);
        ctx.restore();
        const pp = easeBack(prog(t, 1.4, 0.8));
        if (pp > 0) {
          ctx.save();
          ctx.translate(W - PAD - 150, 1180);
          ctx.rotate(0.06 * pp);
          ctx.scale(pp, pp);
          poster(ctx, first, -150, -225, 300);
          ctx.restore();
        }
        reveal(ctx, prog(t, 2.0), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 38, 500, FONT_BODY);
          const yy = textBlock(ctx, T.s_open_body(title, newYearsDay), PAD, 1460, W - PAD * 2, 52, 6);
          if (first.rating) stars(ctx, first.rating, PAD, Math.min(yy + 40, 1790), 44, C.lemon);
        });
        chrome(ctx, w, C.cream);
        grain(ctx, t);
      },
    });
  }

  // 4. Peak season
  S.push({
    id: "months",
    duration: 7,
    draw(ctx, t) {
      bg(ctx, C.mint);
      kicker(ctx, T.s_months_kicker, t, C.ink);
      const m = T.monthsLong[w.busiestMonth];
      reveal(ctx, prog(t, 0.3), () => {
        ctx.textAlign = "left";
        ctx.fillStyle = C.ink;
        font(ctx, 66, 800, FONT_DISPLAY);
        textBlock(ctx, T.s_months_title(m.charAt(0).toUpperCase() + m.slice(1)), PAD, 370, W - PAD * 2, 76, 3);
      });
      const max = Math.max(...w.months, 1);
      const chartTop = 640;
      const chartH = 560;
      const gap = 14;
      const bw = (W - PAD * 2 - gap * 11) / 12;
      w.months.forEach((n, i) => {
        const p = easeBack(prog(t, 0.6 + i * 0.07, 0.7));
        const h = Math.max(8, (chartH * n) / max) * p;
        const x = PAD + i * (bw + gap);
        const y = chartTop + chartH - h;
        ctx.fillStyle = i === w.busiestMonth ? C.ink : "rgba(13,14,18,0.28)";
        rrect(ctx, x, y, bw, h, 14);
        ctx.fill();
        if (p > 0.5) {
          ctx.textAlign = "center";
          font(ctx, 30, 800, FONT_BODY);
          ctx.fillStyle = C.ink;
          ctx.globalAlpha = clamp((p - 0.5) * 2);
          ctx.fillText(String(n), x + bw / 2, y - 16);
          ctx.globalAlpha = 1;
        }
        font(ctx, 26, 700, FONT_BODY);
        ctx.fillStyle = C.ink;
        ctx.textAlign = "center";
        ctx.fillText(T.months[i], x + bw / 2, chartTop + chartH + 46);
      });
      reveal(ctx, prog(t, 2.0), () => {
        ctx.textAlign = "left";
        ctx.fillStyle = C.ink;
        font(ctx, 38, 500, FONT_BODY);
        textBlock(
          ctx,
          T.s_months_body(w.months[w.busiestMonth], T.weekdaysLong[w.busiestWeekday], w.count, fmtNum(hours)),
          PAD,
          1360,
          W - PAD * 2,
          52,
          7,
        );
      });
      chrome(ctx, w, C.ink);
    },
  });

  // 5. Rhythm
  S.push({
    id: "rhythm",
    duration: 7,
    draw(ctx, t) {
      bg(ctx, C.violet);
      blobs(ctx, t, [C.pink, C.sky], 5);
      kicker(ctx, T.s_rhythm_kicker, t, C.cream);
      const max = Math.max(...w.weekdays, 1);
      const cw = (W - PAD * 2) / 7;
      w.weekdays.forEach((n, i) => {
        const p = easeBack(prog(t, 0.4 + i * 0.07, 0.6));
        const r = 20 + 50 * Math.sqrt(n / max);
        ctx.fillStyle = i === w.busiestWeekday ? C.lemon : "rgba(255,246,224,0.35)";
        ctx.beginPath();
        ctx.arc(PAD + cw * (i + 0.5), 460, r * p, 0, Math.PI * 2);
        ctx.fill();
        font(ctx, 30, 700, FONT_BODY);
        ctx.textAlign = "center";
        ctx.fillStyle = C.cream;
        ctx.fillText(T.weekdays[i], PAD + cw * (i + 0.5), 580);
      });
      reveal(ctx, prog(t, 0.8), () => {
        ctx.textAlign = "left";
        font(ctx, 60, 800, FONT_DISPLAY);
        ctx.fillStyle = C.cream;
        textBlock(ctx, T.s_rhythm_title, PAD, 720, W - PAD * 2, 70, 2);
      });
      const blocks = [
        { label: T.s_rhythm_streak, big: String(w.streak.days), sub: `${T.s_rhythm_days} · ${T.fmtDate(w.streak.start)}`, extra: "" },
        {
          label: T.s_rhythm_marathon,
          big: String(w.marathon.count),
          sub: T.fmtDate(w.marathon.date),
          extra: w.marathon.count > 1 ? w.marathon.watches.map((x) => x.film?.title ?? x.title).join(" · ") : "",
        },
        ...(w.longestBreak && w.longestBreak.days >= 2
          ? [
              {
                label: T.s_rhythm_break,
                big: String(w.longestBreak.days),
                sub: T.s_rhythm_break_days(T.fmtDate(w.longestBreak.from), T.fmtDate(w.longestBreak.to)),
                extra: "",
              },
            ]
          : []),
      ];
      const bh = blocks.length === 3 ? 280 : 340;
      blocks.forEach((b, i) => {
        reveal(ctx, prog(t, 1.6 + i * 0.8), () => {
          const y = 860 + i * (bh + 30);
          ctx.fillStyle = "rgba(13,14,18,0.35)";
          rrect(ctx, PAD, y, W - PAD * 2, bh, 36);
          ctx.fill();
          ctx.textAlign = "left";
          font(ctx, 34, 700, FONT_BODY);
          ctx.fillStyle = C.lemon;
          ctx.fillText(b.label.toUpperCase(), PAD + 50, y + 70);
          font(ctx, bh === 280 ? 150 : 180, 800, FONT_DISPLAY);
          ctx.fillStyle = C.cream;
          ctx.fillText(b.big, PAD + 40, y + bh - 50);
          const bigW = ctx.measureText(b.big).width;
          const tx = PAD + 80 + bigW;
          const tw = W - PAD * 2 - bigW - 130;
          font(ctx, 34, 500, FONT_BODY);
          const yy = textBlock(ctx, b.sub, tx, y + bh * 0.55, tw, 42, 2);
          if (b.extra) {
            font(ctx, 26, 500, FONT_BODY);
            ctx.globalAlpha *= 0.8;
            ctx.fillText(ellipsize(ctx, b.extra, tw), tx, yy + 6);
          }
        });
      });
      chrome(ctx, w, C.cream);
      grain(ctx, t);
    },
  });

  // 5b. Rewatches on VHS
  if (w.repeats.length) {
    const reps = w.repeats.slice(0, 4);
    const top = reps[0];
    const topViews = top.yearViews >= 2 ? top.yearViews : top.totalViews;
    S.push({
      id: "rewatch",
      duration: 7,
      draw(ctx, t) {
        bg(ctx, "#1a0f24");
        blobs(ctx, t, [C.pink, C.violet], 21);
        kicker(ctx, T.s_repeat_kicker, t, C.pink);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 66, 800, FONT_DISPLAY);
          textBlock(ctx, T.s_repeat_title, PAD, 370, W - PAD * 2, 76, 2);
        });
        reveal(ctx, prog(t, 0.9), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 36, 500, FONT_BODY);
          textBlock(ctx, T.s_repeat_body(w.rewatchViews, top.watch.film?.title ?? top.watch.title, topViews), PAD, 540, W - PAD * 2, 48, 5);
        });
        const ch = 190;
        const gap = 26;
        const y0 = 860;
        reps.forEach((r, i) => {
          const p = easeOut(prog(t, 1.6 + i * 0.25, 0.8));
          if (p <= 0) return;
          const x = PAD + (1 - p) * W;
          const y = y0 + i * (ch + gap);
          const cw = W - PAD * 2;
          ctx.save();
          ctx.rotate(0);
          // Cassette body.
          ctx.shadowColor = "rgba(0,0,0,0.5)";
          ctx.shadowBlur = 30;
          ctx.shadowOffsetY = 10;
          ctx.fillStyle = "#16161a";
          rrect(ctx, x, y, cw, ch, 18);
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.fillStyle = "rgba(255,255,255,0.06)";
          ctx.fillRect(x + 18, y + 10, cw - 36, 6);
          // Label.
          const lx = x + 24;
          const lw = cw * 0.62;
          ctx.fillStyle = C.cream;
          rrect(ctx, lx, y + 28, lw, ch - 56, 8);
          ctx.fill();
          ctx.fillStyle = [C.orange, C.pink, C.sky, C.mint, C.lemon][i % 5];
          ctx.fillRect(lx, y + 28, 16, ch - 56);
          poster(ctx, r.watch, lx + 32, y + 40, 80, { shadow: false });
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 40, 800, FONT_DISPLAY);
          ctx.fillText(ellipsize(ctx, r.watch.film?.title ?? r.watch.title, lw - 150), lx + 132, y + 92);
          font(ctx, 26, 600, FONT_BODY);
          const sub =
            r.yearViews >= 2 ? `${T.s_repeat_year(r.yearViews)} · ${T.s_repeat_total(r.totalViews)}` : `${T.s_repeat_rewatch} · ${T.s_repeat_total(r.totalViews)}`;
          ctx.fillText(ellipsize(ctx, sub, lw - 150), lx + 132, y + 136);
          // Reel windows with spinning hubs.
          const wx = lx + lw + 30;
          const ww = cw - lw - 78;
          ctx.fillStyle = "#2a2a31";
          rrect(ctx, wx, y + 50, ww, ch - 100, 50);
          ctx.fill();
          for (const k of [0, 1]) {
            const cx = wx + ww * (k ? 0.75 : 0.25);
            const cy = y + ch / 2;
            ctx.fillStyle = C.cream;
            ctx.beginPath();
            ctx.arc(cx, cy, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(t * 3 * (k ? 1 : 1.3));
            ctx.fillStyle = "#16161a";
            for (let s = 0; s < 6; s++) {
              ctx.rotate(Math.PI / 3);
              ctx.fillRect(-4, 10, 8, 16);
            }
            ctx.restore();
          }
          // Count badge.
          const n = r.yearViews >= 2 ? r.yearViews : r.totalViews;
          if (p > 0.95) {
            const bp = easeBack(prog(t, 2.4 + i * 0.25, 0.5));
            ctx.save();
            ctx.translate(x + cw - 20, y + 10);
            ctx.rotate(0.15);
            ctx.scale(bp, bp);
            ctx.fillStyle = C.orange;
            ctx.beginPath();
            ctx.arc(0, 0, 56, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = C.ink;
            ctx.textAlign = "center";
            font(ctx, 44, 800, FONT_DISPLAY);
            ctx.fillText(`${n}×`, 0, 15);
            ctx.restore();
          }
          ctx.restore();
        });
        chrome(ctx, w, C.cream);
        grain(ctx, t);
      },
    });
  }

  // 5c. Top 10 of the year's releases, as a countdown
  if (w.yearTop.length >= 3) {
    const top = w.yearTop;
    const seenFresh = new Set(w.watches.filter((x) => (x.film?.year ?? x.year) === w.year).map((x) => x.slug ?? x.title)).size;
    S.push({
      id: "yeartop",
      duration: 9,
      draw(ctx, t) {
        bg(ctx, C.cream);
        kicker(ctx, T.s_top_kicker(w.year), t, C.ink, 230);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 34, 500, FONT_BODY);
          textBlock(ctx, T.s_top_sub(seenFresh, w.year), PAD, 340, W - PAD * 2, 44, 2);
        });
        const rowH = 128;
        const y0 = 450;
        // Countdown: last place appears first, #1 last.
        top.forEach((f, i) => {
          const order = top.length - 1 - i;
          const p = prog(t, 0.8 + order * 0.38, 0.5);
          if (p <= 0) return;
          const y = y0 + i * rowH;
          const medal = i === 0 ? C.orange : i < 3 ? C.ink : "rgba(13,14,18,0.45)";
          ctx.save();
          ctx.globalAlpha = easeOut(p);
          ctx.translate((1 - easeOut(p)) * -60, 0);
          if (i === 0) {
            ctx.fillStyle = C.lemon;
            rrect(ctx, PAD - 24, y - 12, W - PAD * 2 + 48, rowH - 6, 24);
            ctx.fill();
          }
          ctx.textAlign = "right";
          ctx.fillStyle = medal;
          font(ctx, i < 3 ? 76 : 56, 800, FONT_DISPLAY);
          ctx.fillText(String(i + 1), PAD + 88, y + 82);
          poster(ctx, f, PAD + 112, y, 70, { shadow: false });
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, i === 0 ? 50 : 42, 800, FONT_DISPLAY);
          ctx.fillText(ellipsize(ctx, f.film?.title ?? f.title, W - PAD * 2 - 230), PAD + 208, y + 50);
          stars(ctx, f.rating!, PAD + 208, y + 96, 34, i === 0 ? C.orange : C.ink);
          if (f.liked) {
            font(ctx, 32, 700, FONT_BODY);
            ctx.textAlign = "right";
            ctx.fillStyle = C.pink;
            ctx.fillText("♥", W - PAD, y + 96);
          }
          ctx.restore();
        });
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 6. Genres
  if (meta && w.genres.length >= 2) {
    const top = w.genres.slice(0, 6);
    S.push({
      id: "genres",
      duration: 6,
      draw(ctx, t) {
        bg(ctx, C.pink);
        blobs(ctx, t, [C.orange, C.lemon], 6);
        kicker(ctx, T.s_genres_kicker, t, C.ink);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          font(ctx, 40, 600, FONT_BODY);
          ctx.fillStyle = C.ink;
          ctx.fillText(T.s_genres_top, PAD, 400);
          fitSize(ctx, top[0].name, W - PAD * 2, 170, 800);
          ctx.fillText(top[0].name, PAD - 6, 560);
        });
        rankList(ctx, top, t, 720, C.ink, C.ink, 0.9, 160);
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 7. Cast and crew: top director and top actor
  {
    const d0 = meta && w.directors[0]?.count >= 2 ? w.directors[0] : null;
    const a0 = meta && w.actors[0]?.count >= 2 ? w.actors[0] : null;
    if (d0 || a0) {
      const body = d0 && a0 ? T.s_crew_both(d0.name, d0.count, a0.name, a0.count) : d0 ? T.s_crew_dir(d0.name, d0.count) : T.s_crew_actor(a0!.name, a0!.count);
      const cards = [
        d0 && { label: T.s_crew_director_label, r: d0, color: C.orange },
        a0 && { label: T.s_crew_actor_label, r: a0, color: C.sky },
      ].filter(Boolean) as { label: string; r: Ranked; color: string }[];
      S.push({
        id: "crew",
        duration: 7.5,
        draw(ctx, t) {
          bg(ctx, C.ink);
          blobs(ctx, t, [C.orange, C.sky], 7);
          kicker(ctx, T.s_crew_kicker, t, C.orange);
          reveal(ctx, prog(t, 0.3), () => {
            ctx.textAlign = "left";
            ctx.fillStyle = C.cream;
            font(ctx, 62, 800, FONT_DISPLAY);
            textBlock(ctx, T.s_crew_title, PAD, 370, W - PAD * 2, 72, 3);
          });
          const ch = 400;
          cards.forEach((c, i) => {
            const p = prog(t, 0.9 + i * 0.6, 0.7);
            reveal(ctx, p, () => {
              const y = 620 + i * (ch + 40);
              ctx.fillStyle = "rgba(255,246,224,0.07)";
              rrect(ctx, PAD, y, W - PAD * 2, ch, 32);
              ctx.fill();
              ctx.fillStyle = c.color;
              ctx.fillRect(PAD, y + 40, 10, 80);
              ctx.textAlign = "left";
              font(ctx, 30, 700, FONT_BODY);
              ctx.fillText(c.label.toUpperCase(), PAD + 40, y + 70);
              ctx.fillStyle = C.cream;
              fitSize(ctx, c.r.name, W - PAD * 2 - 80, 76, 800);
              ctx.fillText(c.r.name, PAD + 40, y + 150);
              font(ctx, 34, 600, FONT_BODY);
              ctx.fillStyle = c.color;
              ctx.fillText(T.s_crew_films(c.r.count), PAD + 40, y + 205);
              c.r.films.slice(0, 5).forEach((f, k) => {
                const pp = easeBack(prog(t, 1.3 + i * 0.6 + k * 0.1, 0.5));
                if (pp <= 0) return;
                ctx.save();
                ctx.translate(PAD + 40 + k * 120 + 50, y + 240 + 75);
                ctx.scale(pp, pp);
                poster(ctx, f, -50, -75, 100, { shadow: false });
                ctx.restore();
              });
            });
          });
          reveal(ctx, prog(t, 2.4), () => {
            ctx.textAlign = "left";
            ctx.fillStyle = C.cream;
            font(ctx, 36, 500, FONT_BODY);
            textBlock(ctx, body, PAD, 620 + cards.length * (ch + 40) + 50, W - PAD * 2, 48, 6);
          });
          chrome(ctx, w, C.cream);
          grain(ctx, t);
        },
      });
    }
  }

  // 9. Film age: median release year vs. now, and the favourite decade
  if (w.decades.length && w.filmAge != null && w.favDecade != null) {
    const fresh = w.thisYearShare >= 0.5;
    const age = w.filmAge;
    const title = fresh ? T.s_age_fresh_title : T.s_age_title(w.favDecade);
    const body = fresh ? T.s_age_fresh(Math.round(w.thisYearShare * 100)) : age >= 15 ? T.s_age_old(age) : T.s_age_mid(age);
    S.push({
      id: "filmage",
      duration: 7,
      draw(ctx, t) {
        bg(ctx, C.cream);
        kicker(ctx, T.s_age_kicker, t, C.ink);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 62, 800, FONT_DISPLAY);
          textBlock(ctx, title, PAD, 370, W - PAD * 2, 72, 3);
        });
        ctx.textAlign = "left";
        ctx.fillStyle = C.orange;
        font(ctx, 300, 800, FONT_DISPLAY);
        const shown = String(countUp(t, 0.8, 1.4, age));
        ctx.fillText(shown, PAD - 10, 880);
        const nw = ctx.measureText(shown).width;
        reveal(ctx, prog(t, 1.6), () => {
          ctx.fillStyle = C.ink;
          font(ctx, 72, 800, FONT_DISPLAY);
          ctx.fillText(T.s_age_unit, PAD + nw + 10, 880);
          font(ctx, 32, 600, FONT_BODY);
          ctx.fillText(T.s_age_label, PAD + nw + 14, 820 - 90);
        });
        const ds = w.decades.slice(-8);
        const max = Math.max(...ds.map((d) => d.count));
        const rowH = Math.min(62, 440 / ds.length);
        ds.forEach((d, i) => {
          const p = easeOut(prog(t, 1.2 + i * 0.08, 0.7));
          const y = 950 + i * rowH;
          ctx.globalAlpha = clamp(p * 2);
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, Math.min(32, rowH * 0.55), 800, FONT_DISPLAY);
          ctx.fillText(`${d.decade}s`, PAD, y + rowH * 0.66);
          ctx.fillStyle = d.decade === w.favDecade ? C.orange : C.ink;
          rrect(ctx, PAD + 140, y + rowH * 0.2, Math.max(10, (W - PAD * 2 - 230) * (d.count / max) * p), rowH * 0.56, rowH * 0.28);
          ctx.fill();
          ctx.fillStyle = C.ink;
          font(ctx, Math.min(28, rowH * 0.45), 700, FONT_BODY);
          ctx.textAlign = "right";
          ctx.fillText(String(d.count), W - PAD, y + rowH * 0.66);
          ctx.globalAlpha = 1;
        });
        reveal(ctx, prog(t, 2.4), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 38, 500, FONT_BODY);
          textBlock(ctx, body, PAD, 950 + ds.length * rowH + 90, W - PAD * 2, 52, 5);
        });
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 10. World
  if (meta && w.countries.length >= 2) {
    const top = w.countries.slice(0, 5);
    S.push({
      id: "world",
      duration: 6,
      draw(ctx, t) {
        bg(ctx, C.sky);
        blobs(ctx, t, [C.mint, C.violet], 10);
        kicker(ctx, T.s_world_kicker, t, C.ink);
        // Orbiting globe rings.
        ctx.save();
        ctx.translate(W / 2, 640);
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 6;
        const gp = easeOut(prog(t, 0.2, 1.2));
        ctx.beginPath();
        ctx.arc(0, 0, 230 * gp, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          const rx = Math.abs(230 * Math.cos(t * 0.6 + (i * Math.PI) / 4)) * gp;
          ctx.ellipse(0, 0, rx, 230 * gp, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.ellipse(0, 0, 230 * gp, 80 * gp, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        const stats = [
          { n: w.countries.length, l: T.s_world_countries, x: PAD },
          { n: w.languages.length, l: T.s_world_languages, x: W / 2 + 20 },
        ];
        stats.forEach((s, i) =>
          reveal(ctx, prog(t, 0.8 + i * 0.3), () => {
            ctx.textAlign = "left";
            ctx.fillStyle = C.ink;
            font(ctx, 170, 800, FONT_DISPLAY);
            ctx.fillText(String(countUp(t, 0.8, 1.2, s.n)), s.x, 1080);
            font(ctx, 44, 700, FONT_BODY);
            ctx.fillText(s.l, s.x + 6, 1140);
          }),
        );
        top.forEach((c, i) =>
          reveal(ctx, prog(t, 1.8 + i * 0.15), () => {
            const y = 1260 + i * 86;
            ctx.textAlign = "left";
            ctx.fillStyle = C.ink;
            font(ctx, 48, 800, FONT_DISPLAY);
            ctx.fillText(ellipsize(ctx, c.name, W - PAD * 2 - 160), PAD, y);
            font(ctx, 40, 700, FONT_BODY);
            ctx.textAlign = "right";
            ctx.fillText(String(c.count), W - PAD, y);
          }),
        );
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 11. Strictness index
  S.push({
    id: "ratings",
    duration: 7,
    draw(ctx, t) {
      bg(ctx, C.ink);
      blobs(ctx, t, [C.lemon, C.orange], 11);
      kicker(ctx, T.s_ratings_kicker, t, C.lemon);
      if (!w.rated) {
        reveal(ctx, prog(t, 0.4), () => {
          ctx.fillStyle = C.cream;
          font(ctx, 80, 800, FONT_DISPLAY);
          textBlock(ctx, T.s_ratings_none, PAD, 700, W - PAD * 2, 92);
        });
        chrome(ctx, w, C.cream);
        return;
      }
      const avgStr = fmtNum(w.avgRating!, 2);
      const tier = w.avgRating! < 3 ? "low" : w.avgRating! > 4 ? "high" : "mid";
      const title = tier === "low" ? T.s_ratings_low_title : tier === "high" ? T.s_ratings_high_title : T.s_ratings_mid_title;
      const body =
        tier === "low" ? T.s_ratings_low(avgStr, w.fiveStars) : tier === "high" ? T.s_ratings_high(avgStr) : T.s_ratings_mid(avgStr, w.fiveStars, w.halfStars);
      reveal(ctx, prog(t, 0.3), () => {
        ctx.textAlign = "left";
        ctx.fillStyle = C.cream;
        font(ctx, 60, 800, FONT_DISPLAY);
        textBlock(ctx, title, PAD, 370, W - PAD * 2, 70, 3);
      });
      const avg = w.avgRating! * easeInOut(prog(t, 0.6, 1.6));
      ctx.textAlign = "left";
      ctx.fillStyle = C.lemon;
      font(ctx, 240, 800, FONT_DISPLAY);
      ctx.fillText(fmtNum(avg, 2), PAD - 8, 800);
      reveal(ctx, prog(t, 1.4), () => {
        font(ctx, 36, 600, FONT_BODY);
        ctx.fillStyle = C.cream;
        ctx.fillText(T.s_ratings_avg, PAD, 860);
      });
      const max = Math.max(...w.ratingHist, 1);
      const gap = 12;
      const bw = (W - PAD * 2 - gap * 9) / 10;
      const base = 1260;
      w.ratingHist.forEach((n, i) => {
        const p = easeBack(prog(t, 1.0 + i * 0.07, 0.6));
        const h = Math.max(8, (300 * n) / max) * p;
        ctx.fillStyle = i === 9 || i === 0 ? C.lemon : `rgba(255,210,63,${0.3 + (0.5 * i) / 9})`;
        rrect(ctx, PAD + i * (bw + gap), base - h, bw, h, 10);
        ctx.fill();
        if (n && p > 0.6) {
          font(ctx, 26, 700, FONT_BODY);
          ctx.fillStyle = C.cream;
          ctx.textAlign = "center";
          ctx.fillText(String(n), PAD + i * (bw + gap) + bw / 2, base - h - 12);
        }
      });
      font(ctx, 36, 700, FONT_BODY);
      ctx.fillStyle = C.lemon;
      ctx.textAlign = "left";
      ctx.fillText("½", PAD + bw / 2 - 10, base + 50);
      ctx.textAlign = "right";
      ctx.fillText("★★★★★", W - PAD, base + 50);
      reveal(ctx, prog(t, 2.4), () => {
        ctx.textAlign = "left";
        font(ctx, 38, 500, FONT_BODY);
        ctx.fillStyle = C.cream;
        textBlock(ctx, body, PAD, 1400, W - PAD * 2, 52, 6);
      });
      chrome(ctx, w, C.cream);
      grain(ctx, t);
    },
  });

  // 12. Favourites grid
  if (w.favorites.length >= 3) {
    const favs = w.favorites.slice(0, w.favorites.length >= 9 ? 9 : w.favorites.length >= 6 ? 6 : 3);
    S.push({
      id: "favorites",
      duration: 7,
      draw(ctx, t) {
        bg(ctx, C.orange);
        blobs(ctx, t, [C.pink, C.lemon], 12);
        kicker(ctx, T.s_fav_kicker, t, C.ink);
        const cols = 3;
        const gap = 36;
        const rows = Math.ceil(favs.length / cols);
        const avail = 1700 - 360 - (rows - 1) * (gap + 60) - 60;
        const pw = Math.min((W - PAD * 2 - gap * (cols - 1)) / cols, avail / rows / 1.5);
        const x0 = (W - (pw * cols + gap * (cols - 1))) / 2;
        const gridH = rows * pw * 1.5 + (rows - 1) * (gap + 60);
        const y0 = 360 + Math.max(0, (1380 - gridH) / 2);
        favs.forEach((f, i) => {
          const p = easeBack(prog(t, 0.4 + i * 0.15, 0.7));
          if (p <= 0) return;
          const x = x0 + (i % cols) * (pw + gap);
          const y = y0 + Math.floor(i / cols) * (pw * 1.5 + gap + 60);
          ctx.save();
          ctx.translate(x + pw / 2, y + pw * 0.75);
          ctx.scale(p, p);
          poster(ctx, f, -pw / 2, -pw * 0.75, pw);
          ctx.restore();
          if (p > 0.8) {
            if (f.rating) stars(ctx, f.rating, x, y + pw * 1.5 + 46, 34, C.ink);
            if (f.liked) {
              font(ctx, 34, 700, FONT_BODY);
              ctx.textAlign = "right";
              ctx.fillStyle = C.ink;
              ctx.fillText("♥", x + pw, y + pw * 1.5 + 46);
              ctx.textAlign = "left";
            }
          }
        });
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 12b. A review on a billboard
  if (w.reviewPicks.length) {
    const picks = w.reviewPicks;
    let pick = 0;
    let seed = 7;
    const quoteOf = (text: string) => {
      if (text.length <= 300) return text;
      const cut = text.slice(0, 290);
      return cut.slice(0, cut.lastIndexOf(" ")) + "…";
    };
    // Deterministic skyline so playback and export match.
    const buildings = Array.from({ length: 14 }, (_, i) => {
      const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      return { x: i * 80 - 20, w: 70 + r * 40, h: 160 + r * 240, lit: r };
    });
    S.push({
      id: "review",
      duration: 9,
      shuffle: () => {
        // Hop to a random other review (the first pick is the most billboard-worthy).
        seed = (seed * 16807) % 2147483647;
        pick = (pick + 1 + (seed % Math.max(1, picks.length - 1))) % picks.length;
      },
      draw(ctx, t) {
        const r = picks[pick];
        // Dusk sky.
        const sky = ctx.createLinearGradient(0, 0, 0, 1500);
        sky.addColorStop(0, "#15123a");
        sky.addColorStop(0.6, "#5b2a6e");
        sky.addColorStop(1, "#ff8a5c");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "rgba(255,246,224,0.7)";
        for (let i = 0; i < 40; i++) {
          const sx = (i * 263) % W;
          const sy = (i * 151) % 700;
          const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
          ctx.globalAlpha = 0.3 + 0.5 * tw;
          ctx.fillRect(sx, sy, 3, 3);
        }
        ctx.globalAlpha = 1;
        kicker(ctx, T.s_review_kicker, t, C.cream, 170);
        // Skyline.
        for (const b of buildings) {
          ctx.fillStyle = "#1b1433";
          ctx.fillRect(b.x, 1500 - b.h, b.w, b.h);
          ctx.fillStyle = C.lemon;
          for (let wy = 1500 - b.h + 20; wy < 1480; wy += 40)
            for (let wx = b.x + 12; wx < b.x + b.w - 16; wx += 26)
              if (Math.sin(wx * 7 + wy * 3 + b.lit * 50) > 0.55) {
                ctx.globalAlpha = 0.55;
                ctx.fillRect(wx, wy, 10, 14);
              }
          ctx.globalAlpha = 1;
        }
        // Street with moving lane marks.
        ctx.fillStyle = C.ink;
        ctx.fillRect(0, 1500, W, H - 1500);
        ctx.fillStyle = "rgba(255,246,224,0.35)";
        const off = (t * 220) % 160;
        for (let x = -160 + off; x < W; x += 160) ctx.fillRect(x, 1590, 80, 10);
        // Posts and catwalk.
        ctx.fillStyle = "#26222f";
        ctx.fillRect(300, 1140, 40, 360);
        ctx.fillRect(740, 1140, 40, 360);
        ctx.fillRect(60, 1130, W - 120, 18);
        ctx.strokeStyle = "#26222f";
        ctx.lineWidth = 4;
        for (let x = 70; x < W - 60; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 1130);
          ctx.lineTo(x, 1090);
          ctx.stroke();
        }
        // Frame.
        const bx = 70, by = 290, bw = W - 140, bh = 800;
        ctx.fillStyle = "#26222f";
        rrect(ctx, bx - 16, by - 16, bw + 32, bh + 32, 10);
        ctx.fill();
        // Paper pasted in strips, wheat-paste style.
        const strips = 4;
        const sw = bw / strips;
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < strips; i++) {
          const sp = easeInOut(prog(t, 0.4 + i * 0.25, 0.45));
          ctx.rect(bx + i * sw, by, sw + 1, bh * sp);
        }
        ctx.clip();
        ctx.fillStyle = C.cream;
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = C.orange;
        ctx.fillRect(bx, by + bh - 70, bw, 70);
        // Poster content.
        ctx.textAlign = "left";
        ctx.fillStyle = C.ink;
        font(ctx, 26, 700, FONT_BODY);
        ctx.fillText("A YEAR IN MOVIES PRESENTS", bx + 60, by + 70);
        if (r.rating) stars(ctx, r.rating, bx + 60, by + 130, 48, C.orange);
        const quote = T.quote(quoteOf(r.text));
        const maxW = bw - 120;
        const maxH = bh - 330;
        let size = 84;
        let lines: string[] = [];
        for (; size >= 34; size -= 4) {
          font(ctx, size, 900, FONT_SERIF);
          ctx.font = `italic 900 ${size}px ${FONT_SERIF}`;
          lines = wrap(ctx, quote, maxW);
          if (lines.length * size * 1.12 <= maxH) break;
        }
        ctx.font = `italic 900 ${size}px ${FONT_SERIF}`;
        ctx.fillStyle = C.ink;
        const qy = by + 200 + size;
        lines.forEach((l, i) => ctx.fillText(l, bx + 60, qy + i * size * 1.12));
        font(ctx, 30, 700, FONT_BODY);
        ctx.fillStyle = C.ink;
        const film = `${r.title}${r.year ? ` (${r.year})` : ""}`;
        ctx.fillText(ellipsize(ctx, T.s_review_by(w.profile.username, film), maxW), bx + 60, by + bh - 110);
        ctx.fillStyle = C.ink;
        font(ctx, 28, 800, FONT_BODY);
        ctx.fillText(T.fmtDate(r.date).toUpperCase(), bx + 60, by + bh - 24);
        // Paste seams.
        ctx.fillStyle = "rgba(13,14,18,0.08)";
        for (let i = 1; i < strips; i++) ctx.fillRect(bx + i * sw - 1, by, 2, bh);
        ctx.restore();
        // Lamps switching on with a flicker.
        const on = t > 2.0 && !(t > 2.1 && t < 2.2) ? 1 : 0;
        for (const lx of [250, 540, 830]) {
          ctx.fillStyle = "#26222f";
          ctx.fillRect(lx - 4, by - 60, 8, 50);
          ctx.fillRect(lx - 30, by - 70, 60, 16);
          if (on) {
            const g = ctx.createRadialGradient(lx, by - 50, 10, lx, by + 260, 420);
            g.addColorStop(0, "rgba(255,246,200,0.35)");
            g.addColorStop(1, "rgba(255,246,200,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(lx - 20, by - 55);
            ctx.lineTo(lx + 20, by - 55);
            ctx.lineTo(lx + 260, by + 520);
            ctx.lineTo(lx - 260, by + 520);
            ctx.fill();
          }
        }
        reveal(ctx, prog(t, 2.4), () => {
          ctx.textAlign = "center";
          ctx.fillStyle = C.cream;
          font(ctx, 40, 700, FONT_BODY);
          ctx.fillText(T.s_review_stats(w.reviews, fmtNum(w.reviewWords)), W / 2, 1720);
        });
        chrome(ctx, w, C.cream);
        grain(ctx, t);
      },
    });
  }

  // 13. Two wolves: the serious favourite vs. the liked guilty pleasure
  if (w.wolves) {
    const { art, light } = w.wolves;
    const artTitle = art.film?.title ?? art.title;
    const lightTitle = light.film?.title ?? light.title;
    S.push({
      id: "wolves",
      duration: 7.5,
      draw(ctx, t) {
        bg(ctx, C.ink);
        // Split screen: monochrome left, pink right; the seam slides in.
        const seam = W / 2 + (1 - easeInOut(prog(t, 0.2, 1.0))) * (W / 2);
        ctx.fillStyle = "#26262b";
        ctx.fillRect(0, 0, seam, H);
        ctx.fillStyle = C.pink;
        ctx.fillRect(seam, 0, W - seam, H);
        kicker(ctx, T.s_wolves_kicker, t, C.cream, 230);
        reveal(ctx, prog(t, 0.6), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 72, 800, FONT_DISPLAY);
          textBlock(ctx, T.s_wolves_title, PAD, 360, W - PAD * 2, 82, 2);
        });
        const pw = 360;
        const sides = [
          { w: art, cx: W / 4, s: 1.0, gray: true },
          { w: light, cx: (W * 3) / 4, s: 1.5, gray: false },
        ];
        for (const sd of sides) {
          const p = easeBack(prog(t, sd.s, 0.8));
          if (p <= 0) continue;
          ctx.save();
          ctx.translate(sd.cx, 560 + pw * 0.75);
          ctx.rotate((sd.gray ? -0.04 : 0.05) * p);
          ctx.scale(p, p);
          if (sd.gray) ctx.filter = "grayscale(1) contrast(1.15)";
          poster(ctx, sd.w, -pw / 2, -pw * 0.75, pw);
          ctx.filter = "none";
          ctx.restore();
          reveal(ctx, prog(t, sd.s + 0.4), () => {
            ctx.textAlign = "center";
            ctx.fillStyle = sd.gray ? C.cream : C.ink;
            font(ctx, 40, 800, FONT_DISPLAY);
            textBlock(ctx, sd.w.film?.title ?? sd.w.title, sd.cx, 1160, W / 2 - 80, 46, 2);
            if (sd.w.rating) stars(ctx, sd.w.rating, sd.cx - 90, 1280, 36, sd.gray ? C.cream : C.ink);
            if (!sd.gray) {
              font(ctx, 60, 800, FONT_BODY);
              ctx.fillText("♥", sd.cx + 150, 1285);
            }
          });
        }
        reveal(ctx, prog(t, 2.6), () => {
          ctx.fillStyle = "rgba(13,14,18,0.82)";
          rrect(ctx, PAD - 30, 1380, W - PAD * 2 + 60, 380, 32);
          ctx.fill();
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 38, 500, FONT_BODY);
          textBlock(ctx, T.s_wolves_body(artTitle, lightTitle), PAD + 10, 1450, W - PAD * 2 - 20, 52, 6);
        });
        chrome(ctx, w, C.cream);
        grain(ctx, t);
      },
    });
  }

  // 13b. Watchlist
  if (w.watchlist && w.watchlist.count > 0) {
    const wl = w.watchlist;
    S.push({
      id: "watchlist",
      duration: 6.5,
      draw(ctx, t) {
        bg(ctx, C.mint);
        kicker(ctx, T.s_watchlist_kicker, t, C.ink);
        // Ticket roll unspooling across the slide.
        ctx.save();
        ctx.translate(W / 2, 640);
        ctx.rotate(-0.08);
        const tw = 300;
        const roll = (t * 90) % tw;
        for (let x = -W - tw + roll; x < W; x += tw) {
          ctx.fillStyle = C.orange;
          rrect(ctx, x, -80, tw - 14, 160, 12);
          ctx.fill();
          ctx.fillStyle = C.mint;
          ctx.beginPath();
          ctx.arc(x - 7, 0, 22, 0, Math.PI * 2);
          ctx.arc(x + tw - 7, 0, 22, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.ink;
          ctx.textAlign = "center";
          font(ctx, 34, 800, FONT_DISPLAY);
          ctx.fillText("ADMIT ONE", x + tw / 2 - 7, 12);
        }
        ctx.restore();
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 62, 800, FONT_DISPLAY);
          textBlock(ctx, T.s_watchlist_title, PAD, 370, W - PAD * 2, 72, 2);
        });
        const big = wl.addedThisYear > 0 ? wl.addedThisYear : wl.count;
        ctx.textAlign = "left";
        ctx.fillStyle = C.ink;
        font(ctx, 240, 800, FONT_DISPLAY);
        ctx.fillText(fmtNum(countUp(t, 0.6, 1.6, big)), PAD - 8, 980);
        reveal(ctx, prog(t, 1.2), () => {
          font(ctx, 44, 800, FONT_DISPLAY);
          ctx.fillStyle = C.ink;
          ctx.fillText(wl.addedThisYear > 0 ? T.s_watchlist_big_added : T.s_watchlist_big_total, PAD, 1050);
        });
        reveal(ctx, prog(t, 2.0), () => {
          font(ctx, 36, 500, FONT_BODY);
          ctx.fillStyle = C.ink;
          const body = wl.addedThisYear > 0 ? T.s_watchlist_added(wl.addedThisYear) : T.s_watchlist_none(wl.count);
          const pace =
            wl.yearsToFinish < 1
              ? T.s_watchlist_pace_m(Math.max(1, Math.round(wl.yearsToFinish * 12)))
              : T.s_watchlist_pace(fmtNum(wl.yearsToFinish, 1));
          textBlock(ctx, `${body} ${wl.addedThisYear > 0 ? `${fmtNum(wl.count)} ${T.s_watchlist_big_total}. ` : ""}${pace}`, PAD, 1140, W - PAD * 2, 48, 7);
        });
        if (wl.oldest)
          reveal(ctx, prog(t, 3.0), () => {
            ctx.fillStyle = "rgba(13,14,18,0.12)";
            rrect(ctx, PAD, 1560, W - PAD * 2, 200, 30);
            ctx.fill();
            font(ctx, 32, 600, FONT_BODY);
            ctx.fillStyle = C.ink;
            const o = wl.oldest!;
            textBlock(ctx, T.s_watchlist_oldest(`${o.title}${o.year ? ` (${o.year})` : ""}`, T.fmtDate(o.added)), PAD + 40, 1620, W - PAD * 2 - 80, 44, 3);
          });
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 14. Habits
  S.push({
    id: "habits",
    duration: 5.5,
    draw(ctx, t) {
      bg(ctx, C.ink);
      blobs(ctx, t, [C.pink, C.sky, C.mint], 14);
      kicker(ctx, T.s_habits_kicker, t, C.pink);
      const items = [
        { n: w.liked, l: T.s_habits_liked, c: C.pink, icon: "♥" },
        { n: w.rewatches, l: T.s_habits_rewatch, c: C.sky, icon: "↻" },
        { n: w.reviews, l: T.s_habits_reviews, c: C.mint, icon: "✎" },
      ];
      items.forEach((it, i) => {
        const y = 400 + i * 440;
        const p = prog(t, 0.3 + i * 0.4, 0.7);
        reveal(ctx, p, () => {
          ctx.fillStyle = it.c;
          ctx.beginPath();
          ctx.arc(PAD + 130, y + 170, 130 * easeBack(p), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = C.ink;
          ctx.textAlign = "center";
          font(ctx, 130, 800, FONT_BODY);
          ctx.fillText(it.icon, PAD + 130, y + 215);
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 200, 800, FONT_DISPLAY);
          ctx.fillText(String(countUp(t, 0.3 + i * 0.4, 1.2, it.n)), PAD + 310, y + 210);
          font(ctx, 48, 700, FONT_BODY);
          ctx.fillStyle = it.c;
          ctx.fillText(it.l, PAD + 318, y + 280);
        });
      });
      chrome(ctx, w, C.cream);
      grain(ctx, t);
    },
  });

  // 15. Persona
  const [pTitle, pDesc] = T.personas[w.persona];
  S.push({
    id: "persona",
    duration: 6.5,
    draw(ctx, t) {
      bg(ctx, C.violet);
      blobs(ctx, t, [C.orange, C.pink, C.lemon], 15);
      // Spotlight cone.
      ctx.save();
      const sp = easeOut(prog(t, 0.2, 1.2));
      const grd = ctx.createRadialGradient(W / 2, 700, 10, W / 2, 700, 700 * sp);
      grd.addColorStop(0, "rgba(255,246,224,0.75)");
      grd.addColorStop(1, "rgba(255,246,224,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 60, 0);
      ctx.lineTo(W / 2 + 60, 0);
      ctx.lineTo(W / 2 + 520 * sp, 1150);
      ctx.lineTo(W / 2 - 520 * sp, 1150);
      ctx.fill();
      ctx.restore();
      kicker(ctx, T.s_persona_kicker, t, C.cream);
      const p = easeBack(prog(t, 1.0, 0.9));
      ctx.save();
      ctx.translate(W / 2, 880);
      ctx.scale(p, p);
      ctx.textAlign = "center";
      ctx.fillStyle = C.ink;
      const words = pTitle.split(" ");
      const size = Math.min(...words.map((x) => fitSize(ctx, x, W - PAD * 2, 170, 800)));
      font(ctx, size, 800, FONT_DISPLAY);
      words.forEach((x, i) => ctx.fillText(x, 0, (i - (words.length - 1) / 2) * size * 1.0));
      ctx.restore();
      reveal(ctx, prog(t, 2.0), () => {
        ctx.textAlign = "center";
        ctx.fillStyle = C.cream;
        font(ctx, 50, 600, FONT_BODY);
        textBlock(ctx, pDesc, W / 2, 1350, W - PAD * 2, 66);
      });
      chrome(ctx, w, C.cream);
      grain(ctx, t);
    },
  });

  // 16. Summary card
  S.push({
    id: "summary",
    duration: 8,
    draw(ctx, t) {
      bg(ctx, C.ink);
      blobs(ctx, t, [C.orange, C.violet], 16);
      const p0 = prog(t, 0.1, 0.8);
      reveal(ctx, p0, () => {
        ctx.fillStyle = C.orange;
        rrect(ctx, 60, 120, W - 120, H - 300, 48);
        ctx.fill();
      });
      reveal(ctx, prog(t, 0.4), () => {
        avatar(ctx, w.profile.avatar, w.profile.displayName, 200, 290, 80, C.ink);
        ctx.textAlign = "left";
        ctx.fillStyle = C.ink;
        fitSize(ctx, w.profile.displayName, W - 460, 64, 800);
        ctx.fillText(w.profile.displayName, 320, 290);
        font(ctx, 34, 700, FONT_BODY);
        ctx.fillText(`${T.s_summary_kicker.toUpperCase()} · ${w.year}`, 320, 345);
      });
      // Top posters row
      const tops = (w.favorites.length ? w.favorites : w.watches).slice(0, 4);
      const pw = (W - 240 - 3 * 24) / 4;
      tops.forEach((f, i) => {
        const p = easeBack(prog(t, 0.7 + i * 0.12, 0.6));
        if (p <= 0) return;
        ctx.save();
        ctx.translate(120 + i * (pw + 24) + pw / 2, 440 + pw * 0.75);
        ctx.scale(p, p);
        poster(ctx, f, -pw / 2, -pw * 0.75, pw);
        ctx.restore();
      });
      const gy = 440 + pw * 1.5 + 90;
      const cells = [
        { v: fmtNum(w.count), l: T.s_sum_films },
        { v: fmtNum(Math.round(w.minutes / 60)), l: T.s_sum_hours },
        { v: w.avgRating ? fmtNum(w.avgRating, 2) + "★" : "—", l: T.s_sum_avg },
      ];
      cells.forEach((c, i) =>
        reveal(ctx, prog(t, 1.4 + i * 0.15), () => {
          const cw = (W - 240) / 3;
          const x = 120 + i * cw;
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          fitSize(ctx, c.v, cw - 20, 110, 800);
          ctx.fillText(c.v, x, gy + 90);
          font(ctx, 34, 700, FONT_BODY);
          ctx.fillText(c.l, x + 4, gy + 140);
        }),
      );
      const lines: [string, string][] = [];
      if (w.genres[0]) lines.push([T.s_sum_genre, w.genres[0].name]);
      if (w.directors[0]) lines.push([T.s_sum_director, w.directors[0].name]);
      lines.push([T.s_persona_kicker, pTitle]);
      lines.forEach(([k, v], i) =>
        reveal(ctx, prog(t, 2.0 + i * 0.2), () => {
          const y = gy + 250 + i * 130;
          ctx.fillStyle = "rgba(13,14,18,0.18)";
          ctx.fillRect(120, y - 70, W - 240, 3);
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 30, 700, FONT_BODY);
          ctx.fillText(k.toUpperCase(), 120, y - 20);
          font(ctx, 54, 800, FONT_DISPLAY);
          ctx.fillText(ellipsize(ctx, v, W - 240), 120, y + 40);
        }),
      );
      reveal(ctx, prog(t, 2.8), () => {
        ctx.textAlign = "center";
        ctx.fillStyle = C.cream;
        font(ctx, 34, 700, FONT_BODY);
        ctx.fillText(`@${w.profile.username} · A YEAR IN MOVIES`, W / 2, H - 100);
      });
      grain(ctx, t);
    },
  });

  return S;
}
