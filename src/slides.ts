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
    const reps = w.repeats.slice(0, 5);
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
        const ch = 160;
        const gap = 18;
        const y0 = 830;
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
          poster(ctx, r.watch, lx + 32, y + 36, 58, { shadow: false });
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 36, 800, FONT_DISPLAY);
          ctx.fillText(ellipsize(ctx, r.watch.film?.title ?? r.watch.title, lw - 130), lx + 110, y + 76);
          font(ctx, 24, 600, FONT_BODY);
          const sub =
            r.yearViews >= 2 ? `${T.s_repeat_year(r.yearViews)} · ${T.s_repeat_total(r.totalViews)}` : `${T.s_repeat_rewatch} · ${T.s_repeat_total(r.totalViews)}`;
          ctx.fillText(ellipsize(ctx, sub, lw - 130), lx + 110, y + 114);
          // Reel windows with spinning hubs.
          const wx = lx + lw + 30;
          const ww = cw - lw - 78;
          ctx.fillStyle = "#2a2a31";
          rrect(ctx, wx, y + 42, ww, ch - 84, 38);
          ctx.fill();
          for (const k of [0, 1]) {
            const cx = wx + ww * (k ? 0.75 : 0.25);
            const cy = y + ch / 2;
            ctx.fillStyle = C.cream;
            ctx.beginPath();
            ctx.arc(cx, cy, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(t * 3 * (k ? 1 : 1.3));
            ctx.fillStyle = "#16161a";
            for (let s = 0; s < 6; s++) {
              ctx.rotate(Math.PI / 3);
              ctx.fillRect(-3, 8, 6, 12);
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
            ctx.arc(0, 0, 48, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = C.ink;
            ctx.textAlign = "center";
            font(ctx, 38, 800, FONT_DISPLAY);
            ctx.fillText(`${n}×`, 0, 13);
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
    const top = w.genres.slice(0, 6).map((g) => ({ ...g, name: T.genre(g.name).charAt(0).toUpperCase() + T.genre(g.name).slice(1) }));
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

  // 7. Cast and crew: a full crew when the diary supports it, otherwise one favourite filmmaker
  {
    const ok = (r?: Ranked) => (meta && r && r.count >= 2 ? r : null);
    const d0 = ok(w.directors[0]);
    const wr0 = ok(w.writers[0]);
    const dp0 = ok(w.dops[0]);
    const cast = meta ? w.actors.filter((a) => a.count >= 2).slice(0, 4) : [];
    const full = !!(d0 && wr0 && dp0 && cast.length >= 3);
    const star = d0 ?? cast[0] ?? null;
    if (star) {
      const starRole = star === d0 ? T.s_role_director : T.s_role_actor;
      const rated = star.films.filter((f) => f.rating != null);
      const avg = rated.length ? fmtNum(rated.reduce((s, f) => s + f.rating!, 0) / rated.length, 1) : null;
      const why = T.s_crew_why(star.count, star.films.length, avg);
      const rows: [string, Ranked][] = full
        ? [[T.s_role_writer, wr0!], [T.s_role_dop, dp0!], ...cast.map((c, i): [string, Ranked] => [i === 0 ? T.s_role_cast : "", c])]
        : [];
      const actorLine = !full && cast[0] && cast[0] !== star ? T.s_crew_also_actor(cast[0].name, cast[0].count) : null;
      S.push({
        id: "crew",
        duration: 8,
        draw(ctx, t) {
          bg(ctx, C.ink);
          blobs(ctx, t, [C.orange, C.sky], 7);
          kicker(ctx, T.s_crew_kicker, t, C.orange);
          reveal(ctx, prog(t, 0.3), () => {
            ctx.textAlign = "left";
            ctx.fillStyle = C.cream;
            font(ctx, 60, 800, FONT_DISPLAY);
            textBlock(ctx, full ? T.s_crew_title_full : T.s_crew_title_one, PAD, 370, W - PAD * 2, 70, 3);
          });
          // The first name gets the big card, with the reason it came first.
          const cy = 580;
          const ch = 610;
          reveal(ctx, prog(t, 0.8, 0.7), () => {
            ctx.fillStyle = "rgba(255,246,224,0.08)";
            rrect(ctx, PAD - 20, cy, W - PAD * 2 + 40, ch, 32);
            ctx.fill();
            ctx.fillStyle = C.orange;
            ctx.fillRect(PAD - 20, cy + 40, 10, 90);
            ctx.textAlign = "left";
            font(ctx, 30, 700, FONT_BODY);
            ctx.fillText(`${starRole.toUpperCase()} · #1`, PAD + 20, cy + 70);
            ctx.fillStyle = C.cream;
            fitSize(ctx, star.name, W - PAD * 2 - 40, 88, 800);
            ctx.fillText(star.name, PAD + 20, cy + 160);
            font(ctx, 34, 600, FONT_BODY);
            ctx.fillStyle = C.orange;
            ctx.fillText(T.s_crew_views(star.count), PAD + 20, cy + 215);
          });
          star.films.slice(0, 5).forEach((f, k) => {
            const pp = easeBack(prog(t, 1.2 + k * 0.1, 0.5));
            if (pp <= 0) return;
            ctx.save();
            ctx.translate(PAD + 20 + k * 150 + 65, cy + 250 + 97);
            ctx.scale(pp, pp);
            poster(ctx, f, -65, -97, 130, { shadow: false });
            ctx.restore();
          });
          reveal(ctx, prog(t, 1.8), () => {
            ctx.textAlign = "left";
            ctx.fillStyle = C.cream;
            font(ctx, 32, 500, FONT_BODY);
            textBlock(ctx, why, PAD + 20, cy + 500, W - PAD * 2 - 40, 44, 2);
          });
          if (full) {
            const ry = cy + ch + 70;
            rows.forEach(([label, r], i) =>
              reveal(ctx, prog(t, 2.4 + i * 0.2), () => {
                const y = ry + i * 74;
                ctx.textAlign = "left";
                ctx.fillStyle = C.sky;
                font(ctx, 26, 700, FONT_BODY);
                if (label) ctx.fillText(label.toUpperCase(), PAD, y);
                ctx.fillStyle = C.cream;
                font(ctx, 44, 800, FONT_DISPLAY);
                ctx.fillText(ellipsize(ctx, r.name, W - PAD * 2 - 420), PAD + 300, y);
                ctx.textAlign = "right";
                font(ctx, 30, 600, FONT_BODY);
                ctx.globalAlpha *= 0.7;
                ctx.fillText(`${r.count}×`, W - PAD, y);
              }),
            );
            reveal(ctx, prog(t, 3.8), () => {
              ctx.textAlign = "left";
              ctx.fillStyle = C.orange;
              font(ctx, 34, 700, FONT_BODY);
              ctx.fillText(T.s_crew_outro, PAD, ry + rows.length * 74 + 20);
            });
          } else if (actorLine) {
            reveal(ctx, prog(t, 2.4), () => {
              ctx.textAlign = "left";
              ctx.fillStyle = C.cream;
              font(ctx, 40, 600, FONT_BODY);
              textBlock(ctx, actorLine, PAD, cy + ch + 110, W - PAD * 2, 54, 4);
            });
          }
          chrome(ctx, w, C.cream);
          grain(ctx, t);
        },
      });
    }
  }

  // 9. Time machine: the current year vs. the decade you actually watched
  if (w.decades.length && w.favDecade != null) {
    const present = w.favDecade === Math.floor(w.year / 10) * 10;
    const fav = w.favDecade;
    const o = w.oldest;
    const oy = o ? (o.film?.year ?? o.year) : null;
    const ot = o ? (o.film?.title ?? o.title) : null;
    const pct = (x: number) => Math.round(x * 100);
    const line2 = present ? T.s_age_present : T.s_age_past(fav);
    const body = present
      ? T.s_age_present_body(pct(w.thisYearShare), pct(w.recentShare), oy && oy < w.year - 4 ? ot : null, oy)
      : T.s_age_past_body(pct(w.favDecadeShare), ot!, oy!, w.year - oy!);
    S.push({
      id: "filmage",
      duration: 7.5,
      draw(ctx, t) {
        bg(ctx, C.cream);
        kicker(ctx, T.s_age_kicker, t, C.ink);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 60, 800, FONT_DISPLAY);
          ctx.fillText(T.s_age_now(w.year), PAD, 380);
        });
        reveal(ctx, prog(t, 0.6), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 280, 800, FONT_DISPLAY);
          ctx.fillText(String(w.year), PAD - 10, 650);
          if (!present) {
            const sp = easeInOut(prog(t, 1.3, 0.5));
            const yw = ctx.measureText(String(w.year)).width;
            ctx.fillStyle = C.orange;
            ctx.save();
            ctx.translate(PAD - 20, 560);
            ctx.rotate(-0.06);
            ctx.fillRect(0, 0, (yw + 20) * sp, 26);
            ctx.restore();
          }
        });
        reveal(ctx, prog(t, 1.9), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 58, 800, FONT_DISPLAY);
          textBlock(ctx, line2, PAD, 760, W - PAD * 2, 68, 2);
          if (!present) {
            ctx.fillStyle = C.orange;
            const label = T.s_age_decade(fav);
            fitSize(ctx, label, W - PAD * 2, 150, 800);
            ctx.fillText(label, PAD - 6, 1020);
          }
        });
        const ds = w.decades.slice(-8);
        const max = Math.max(...ds.map((d) => d.count));
        const rowH = Math.min(54, 400 / ds.length);
        const by = present ? 920 : 1090;
        ds.forEach((d, i) => {
          const p = easeOut(prog(t, 2.3 + i * 0.08, 0.7));
          const y = by + i * rowH;
          ctx.globalAlpha = clamp(p * 2);
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, Math.min(30, rowH * 0.55), 800, FONT_DISPLAY);
          ctx.fillText(`${d.decade}s`, PAD, y + rowH * 0.66);
          ctx.fillStyle = d.decade === fav ? C.orange : "rgba(13,14,18,0.75)";
          rrect(ctx, PAD + 140, y + rowH * 0.2, Math.max(10, (W - PAD * 2 - 230) * (d.count / max) * p), rowH * 0.56, rowH * 0.28);
          ctx.fill();
          ctx.fillStyle = C.ink;
          font(ctx, Math.min(26, rowH * 0.45), 700, FONT_BODY);
          ctx.textAlign = "right";
          ctx.fillText(String(d.count), W - PAD, y + rowH * 0.66);
          ctx.globalAlpha = 1;
        });
        reveal(ctx, prog(t, 3.0), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 36, 500, FONT_BODY);
          textBlock(ctx, body, PAD, by + ds.length * rowH + 80, W - PAD * 2, 50, 5);
        });
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 10. Passport: country stamps, languages
  if (meta && w.countries.length >= 2) {
    const stampsData = w.countries.slice(0, 6);
    const top = w.countries[0];
    const other = w.languages.find((l) => l.name !== "English") ?? null;
    const body = T.s_world_body(
      T.country(top.name),
      top.count,
      w.languages.length,
      other ? T.language(other.name) : null,
      other?.count ?? 0,
      w.languageCoverage >= 0.5 ? Math.round(w.nonEnglish * 100) : null,
    );
    const INKS = ["#c0392b", "#1f4e9c", "#2e7d4f", "#7b3fa0", "#b5651d", "#0f6b78"];
    const jit = (i: number, k: number) => (Math.abs(Math.sin(i * 91.7 + k * 13.3) * 4375.85) % 1) - 0.5;
    S.push({
      id: "world",
      duration: 7.5,
      draw(ctx, t) {
        bg(ctx, "#14213d");
        blobs(ctx, t, [C.sky, C.violet], 10);
        kicker(ctx, T.s_world_kicker, t, C.sky);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 60, 800, FONT_DISPLAY);
          textBlock(ctx, T.s_world_title(w.countries.length), PAD, 370, W - PAD * 2, 70, 3);
        });
        // Passport page.
        const px = PAD - 30, py = 560, pw = W - PAD * 2 + 60, ph = 780;
        const pp = easeOut(prog(t, 0.6, 0.7));
        ctx.save();
        ctx.translate(0, (1 - pp) * 300);
        ctx.globalAlpha = pp;
        ctx.fillStyle = "#f3ecd9";
        rrect(ctx, px, py, pw, ph, 24);
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "rgba(31,78,156,0.12)";
        ctx.lineWidth = 2;
        for (let k = 0; k < 18; k++) {
          ctx.beginPath();
          for (let x = 0; x <= pw; x += 12) {
            const y = py + 40 + k * 44 + Math.sin(x / 60 + k) * 10;
            if (x) ctx.lineTo(px + x, y);
            else ctx.moveTo(px, y);
          }
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = "rgba(13,14,18,0.55)";
        font(ctx, 24, 700, FONT_BODY);
        ctx.textAlign = "right";
        ctx.fillText(T.s_passport, px + pw - 40, py + 50);
        ctx.textAlign = "left";
        ctx.fillText(`${w.year}`, px + 40, py + 50);
        ctx.restore();
        // Stamps land with a thump.
        stampsData.forEach((c, i) => {
          const sp = prog(t, 1.2 + i * 0.35, 0.35);
          if (sp <= 0 || pp < 1) return;
          const col = i % 3;
          const row = Math.floor(i / 3);
          const cx = px + pw * (0.2 + col * 0.3) + jit(i, 1) * 40;
          const cy = py + 250 + row * 300 + jit(i, 2) * 40;
          const s = 1 + (1 - easeOut(sp)) * 0.8;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(jit(i, 3) * 0.6);
          ctx.scale(s, s);
          ctx.globalAlpha = 0.85 * easeOut(sp);
          ctx.strokeStyle = ctx.fillStyle = INKS[i % INKS.length];
          ctx.lineWidth = 6;
          const name = T.country(c.name).toUpperCase();
          if (i % 2 === 0) {
            ctx.beginPath();
            ctx.arc(0, 0, 118, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 100, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            rrect(ctx, -135, -90, 270, 180, 14);
            ctx.stroke();
            ctx.lineWidth = 3;
            rrect(ctx, -120, -75, 240, 150, 8);
            ctx.stroke();
          }
          ctx.textAlign = "center";
          fitSize(ctx, name, 190, 40, 800);
          ctx.fillText(name, 0, 4);
          font(ctx, 26, 700, FONT_BODY);
          ctx.fillText(T.s_world_stamp_unit(c.count), 0, 46);
          font(ctx, 20, 700, FONT_BODY);
          ctx.fillText("★ ★ ★", 0, -44);
          ctx.restore();
        });
        reveal(ctx, prog(t, 3.4), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.cream;
          font(ctx, 36, 500, FONT_BODY);
          textBlock(ctx, body, PAD, py + ph + 80, W - PAD * 2, 50, 7);
        });
        chrome(ctx, w, C.cream);
        grain(ctx, t);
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
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 32, 600, FONT_BODY);
          textBlock(ctx, T.s_fav_sub, PAD, 345, W - PAD * 2, 40, 2);
        });
        const cols = 3;
        const gap = 36;
        const rows = Math.ceil(favs.length / cols);
        const avail = 1700 - 430 - (rows - 1) * (gap + 60) - 60;
        const pw = Math.min((W - PAD * 2 - gap * (cols - 1)) / cols, avail / rows / 1.5);
        const x0 = (W - (pw * cols + gap * (cols - 1))) / 2;
        const gridH = rows * pw * 1.5 + (rows - 1) * (gap + 60);
        const y0 = 430 + Math.max(0, (1310 - gridH) / 2);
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

  // 12b. A review on the front page of a newspaper
  if (w.reviewPicks.length) {
    const readable = w.reviewPicks.filter((r) => r.text.length <= 700);
    const longMode = readable.length === 0;
    const picks = longMode ? [...w.reviewPicks].sort((a, b) => b.text.length - a.text.length) : readable;
    let pick = 0;
    let seed = 7;
    const BODY_FONT = "Georgia, 'Times New Roman', serif";
    S.push({
      id: "review",
      duration: 9.5,
      shuffle:
        !longMode && picks.length > 1
          ? () => {
              seed = (seed * 16807) % 2147483647;
              pick = (pick + 1 + (seed % Math.max(1, picks.length - 1))) % picks.length;
            }
          : undefined,
      draw(ctx, t) {
        const r = picks[pick];
        bg(ctx, "#2a2521");
        const px = 50, py = 140, pw = W - 100, ph = 1520;
        const ip = easeOut(prog(t, 0, 0.9));
        ctx.save();
        ctx.translate(W / 2, py + ph / 2 + (1 - ip) * 1400);
        ctx.rotate(-0.012 - (1 - ip) * 0.2);
        ctx.translate(-W / 2, -(py + ph / 2));
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 40;
        ctx.fillStyle = "#efe8d6";
        ctx.fillRect(px, py, pw, ph);
        ctx.shadowColor = "transparent";
        const L = px + 60;
        const R = px + pw - 60;
        const cw = R - L;
        ctx.fillStyle = C.ink;
        ctx.textAlign = "center";
        fitSize(ctx, T.s_review_masthead, cw, 110, 900, FONT_SERIF);
        ctx.fillText(T.s_review_masthead, W / 2, py + 150);
        ctx.fillRect(L, py + 180, cw, 5);
        ctx.fillRect(L, py + 192, cw, 2);
        font(ctx, 24, 600, FONT_BODY);
        ctx.fillText(T.s_review_dateline(T.fmtDate(r.date), w.year).toUpperCase(), W / 2, py + 232);
        ctx.fillRect(L, py + 252, cw, 2);
        ctx.textAlign = "left";
        let y = py + 340;
        if (longMode) {
          font(ctx, 72, 900, FONT_SERIF);
          y = textBlock(ctx, T.s_review_long_title, L, y, cw, 80, 3);
          font(ctx, 40, 600, FONT_BODY);
          y = textBlock(ctx, T.s_review_long_sub(fmtNum(w.reviewChars)), L, y + 10, cw, 52, 2) + 30;
        } else {
          const film = `${r.title}${r.year ? ` (${r.year})` : ""}`;
          font(ctx, 76, 900, FONT_SERIF);
          y = textBlock(ctx, film, L, y, cw, 84, 2);
          if (r.rating) stars(ctx, r.rating, L, y + 10, 46, C.orange);
          font(ctx, 28, 700, FONT_BODY);
          ctx.fillStyle = C.ink;
          ctx.textAlign = "right";
          ctx.fillText(T.s_review_byline(w.profile.username), R, y + 6);
          ctx.textAlign = "left";
          y += 70;
        }
        ctx.fillRect(L, y - 20, cw, 2);
        // Two columns of body text, shrinking until it fits; otherwise cut with a jump line.
        const statsTop = py + ph - 290;
        const colGap = 44;
        const colW = (cw - colGap) / 2;
        const colH = statsTop - y - 40;
        const text = longMode ? r.text : T.quote(r.text);
        // Short reviews get one wide column in a larger size; long ones get two columns.
        let size = 56;
        let lines: string[] = [];
        let perCol = 0;
        let ncol = 1;
        for (; size >= 36; size -= 2) {
          ctx.font = `italic 400 ${size}px ${BODY_FONT}`;
          lines = wrap(ctx, text, cw);
          perCol = Math.floor(colH / (size * 1.32));
          if (lines.length <= perCol) break;
        }
        if (lines.length > perCol) {
          ncol = 2;
          // A long piece stays readable and gets cut with a jump line instead of shrinking.
          for (size = 36; size >= (longMode ? 32 : 24); size -= 2) {
            ctx.font = `400 ${size}px ${BODY_FONT}`;
            lines = wrap(ctx, text, colW);
            perCol = Math.floor(colH / (size * 1.32));
            if (lines.length <= perCol * 2) break;
          }
        }
        ctx.font = `${ncol === 1 ? "italic " : ""}400 ${size}px ${BODY_FONT}`;
        if (lines.length > perCol * ncol) {
          lines = lines.slice(0, perCol * ncol);
          const tail = longMode ? T.s_review_cont : "…";
          lines[lines.length - 1] = ellipsize(ctx, lines[lines.length - 1] + " " + tail, colW);
          if (longMode) lines[lines.length - 1] = T.s_review_cont;
        }
        const shown = Math.floor(lines.length * easeInOut(prog(t, 0.9, 2.2)));
        ctx.fillStyle = C.ink;
        lines.slice(0, Math.max(shown, 0)).forEach((l, i) => {
          const c = Math.floor(i / perCol);
          ctx.fillText(l, L + c * (colW + colGap), y + size * 0.9 + (i % perCol) * size * 1.32);
        });
        if (ncol === 2) ctx.fillRect(L + colW + colGap / 2 - 1, y, 2, Math.min(lines.length, perCol) * size * 1.32 + 10);
        // Big numbers at the foot of the page.
        ctx.fillRect(L, statsTop, cw, 5);
        const cells = [
          { v: fmtNum(w.reviews), l: T.s_review_n },
          { v: fmtNum(w.reviewWords), l: T.s_review_words },
          { v: fmtNum(w.reviewChars), l: T.s_review_chars },
        ];
        cells.forEach((c, i) =>
          reveal(ctx, prog(t, 3.0 + i * 0.25), () => {
            const x = L + (i * cw) / 3;
            ctx.textAlign = "left";
            ctx.fillStyle = C.ink;
            fitSize(ctx, c.v, cw / 3 - 24, 110, 800);
            ctx.fillText(c.v, x, statsTop + 150);
            font(ctx, 34, 700, FONT_BODY);
            ctx.fillStyle = C.orange;
            ctx.fillText(c.l.toUpperCase(), x + 4, statsTop + 210);
          }),
        );
        ctx.restore();
        kicker(ctx, T.s_review_kicker, t, C.cream, 90);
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

  // 13b. Watchlist: total, new this year, first-time watches, and the verdict
  if (w.watchlist && w.watchlist.count > 0) {
    const wl = w.watchlist;
    const first = w.firstWatches;
    const pace = first > 0 ? wl.count / first : null;
    const verdict =
      pace == null
        ? ""
        : wl.addedThisYear > first
          ? T.s_watchlist_growing(fmtNum(pace, 1))
          : pace < 1
            ? T.s_watchlist_soon
            : T.s_watchlist_years(fmtNum(pace, 1));
    const tickets = [
      { n: wl.count, l: T.s_watchlist_total, c: C.orange },
      { n: wl.addedThisYear, l: T.s_watchlist_new, c: C.pink },
      { n: first, l: T.s_watchlist_first, c: C.sky },
    ];
    S.push({
      id: "watchlist",
      duration: 8,
      draw(ctx, t) {
        bg(ctx, C.mint);
        kicker(ctx, T.s_watchlist_kicker, t, C.ink);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 62, 800, FONT_DISPLAY);
          textBlock(ctx, T.s_watchlist_title, PAD, 370, W - PAD * 2, 72, 2);
        });
        tickets.forEach((tk, i) => {
          const p = easeOut(prog(t, 0.8 + i * 0.4, 0.7));
          if (p <= 0) return;
          const y = 560 + i * 210;
          const x = PAD + (1 - p) * -W;
          const tw = W - PAD * 2;
          ctx.save();
          ctx.fillStyle = tk.c;
          rrect(ctx, x, y, tw, 180, 14);
          ctx.fill();
          ctx.fillStyle = C.mint;
          ctx.beginPath();
          ctx.arc(x, y + 90, 26, 0, Math.PI * 2);
          ctx.arc(x + tw, y + 90, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.setLineDash([10, 10]);
          ctx.strokeStyle = "rgba(13,14,18,0.35)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(x + 330, y + 18);
          ctx.lineTo(x + 330, y + 162);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.ink;
          ctx.textAlign = "center";
          const v = fmtNum(countUp(t, 0.8 + i * 0.4, 1.2, tk.n));
          fitSize(ctx, v, 280, 120, 800);
          ctx.fillText(v, x + 170, y + 130);
          ctx.textAlign = "left";
          font(ctx, 38, 700, FONT_BODY);
          textBlock(ctx, tk.l, x + 370, y + 80, tw - 410, 46, 2);
          ctx.restore();
        });
        reveal(ctx, prog(t, 2.4), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 36, 500, FONT_BODY);
          let y = textBlock(ctx, T.s_watchlist_body(wl.count, wl.addedThisYear, first), PAD, 1250, W - PAD * 2, 50, 4);
          if (verdict) {
            font(ctx, 36, 800, FONT_BODY);
            y = textBlock(ctx, verdict, PAD, y + 24, W - PAD * 2, 50, 4);
          }
          font(ctx, 24, 500, FONT_BODY);
          ctx.globalAlpha *= 0.6;
          textBlock(ctx, T.s_watchlist_note, PAD, Math.max(y + 30, 1700), W - PAD * 2, 32, 2);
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

  // 15. Alter ego: cinephile level, name, why, special ability
  const P = w.persona;
  const pName = T.persona_name(P.genre, P.role);
  const pGenre = P.genre ? T.genre(P.genre) : null;
  S.push({
    id: "persona",
    duration: 8,
    draw(ctx, t) {
      bg(ctx, C.violet);
      blobs(ctx, t, [C.orange, C.pink, C.lemon], 15);
      ctx.save();
      const sp = easeOut(prog(t, 0.2, 1.2));
      const grd = ctx.createRadialGradient(W / 2, 640, 10, W / 2, 640, 700 * sp);
      grd.addColorStop(0, "rgba(255,246,224,0.7)");
      grd.addColorStop(1, "rgba(255,246,224,0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 60, 0);
      ctx.lineTo(W / 2 + 60, 0);
      ctx.lineTo(W / 2 + 520 * sp, 1050);
      ctx.lineTo(W / 2 - 520 * sp, 1050);
      ctx.fill();
      ctx.restore();
      kicker(ctx, T.s_persona_kicker, t, C.cream);
      const p = easeBack(prog(t, 1.0, 0.9));
      ctx.save();
      ctx.translate(W / 2, 680);
      ctx.scale(p, p);
      ctx.textAlign = "center";
      ctx.fillStyle = C.ink;
      const words = pName.split(" ");
      // Article stays on the line with the next word.
      const lines = words.length > 2 ? [words.slice(0, 2).join(" "), ...words.slice(2)] : words;
      const size = Math.min(...lines.map((x) => fitSize(ctx, x, W - PAD * 2, 150, 800)));
      font(ctx, size, 800, FONT_DISPLAY);
      lines.forEach((x, i) => ctx.fillText(x, 0, (i - (lines.length - 1) / 2) * size * 1.02 + size * 0.35));
      ctx.restore();
      // Level meter: five film frames.
      const fw = 140;
      const gap = 24;
      const mx = (W - (fw * 5 + gap * 4)) / 2;
      for (let i = 0; i < 5; i++) {
        const fp = easeBack(prog(t, 2.0 + i * 0.15, 0.4));
        if (fp <= 0) continue;
        ctx.save();
        ctx.translate(mx + i * (fw + gap) + fw / 2, 1100);
        ctx.scale(fp, fp);
        ctx.fillStyle = i < P.level ? C.lemon : "rgba(255,246,224,0.25)";
        rrect(ctx, -fw / 2, -fw / 2, fw, fw, 16);
        ctx.fill();
        ctx.fillStyle = i < P.level ? C.ink : "rgba(13,14,18,0.3)";
        for (const sx of [-fw / 2 + 12, fw / 2 - 24])
          for (let k = 0; k < 4; k++) ctx.fillRect(sx, -fw / 2 + 14 + k * 32, 12, 18);
        font(ctx, 54, 800, FONT_DISPLAY);
        ctx.textAlign = "center";
        ctx.fillText(String(i + 1), 0, 20);
        ctx.restore();
      }
      reveal(ctx, prog(t, 2.9), () => {
        ctx.textAlign = "center";
        ctx.fillStyle = C.cream;
        font(ctx, 46, 800, FONT_DISPLAY);
        ctx.fillText(`${T.persona_level(P.level)} – ${T.persona_levels[P.level - 1]}`, W / 2, 1270);
        font(ctx, 38, 500, FONT_BODY);
        const avg = w.avgRating != null ? fmtNum(w.avgRating, 2) : null;
        textBlock(ctx, T.persona_why(w.count, avg, w.reviews, pGenre), W / 2, 1370, W - PAD * 2, 52, 2);
      });
      reveal(ctx, prog(t, 3.6), () => {
        ctx.textAlign = "center";
        ctx.fillStyle = C.lemon;
        font(ctx, 40, 700, FONT_BODY);
        textBlock(ctx, T.persona_power(P.power.kind, P.power.n), W / 2, 1530, W - PAD * 2, 54, 3);
      });
      chrome(ctx, w, C.cream);
      grain(ctx, t);
    },
  });

  // 15b. The alter ego's movie poster
  {
    type Art = { bg: [string, string]; motif: string };
    const g = P.genre ?? "";
    const art: Art =
      g === "Drama" ? { bg: ["#1b2a49", "#4a6fa5"], motif: "rain" }
      : g === "Horror" ? { bg: ["#140000", "#7a0a0a"], motif: "moon" }
      : g === "Comedy" || g === "Family" ? { bg: ["#ffb000", "#ff6a2b"], motif: "confetti" }
      : g === "Animation" ? { bg: ["#6b4cff", "#ff6fb5"], motif: "confetti" }
      : g === "Science Fiction" ? { bg: ["#050816", "#2b1b5a"], motif: "planet" }
      : g === "Romance" ? { bg: ["#d81b60", "#ff9ab8"], motif: "heart" }
      : g === "Crime" || g === "Thriller" || g === "Mystery" ? { bg: ["#0a0a0a", "#3a3a3a"], motif: "spot" }
      : g === "Documentary" || g === "History" || g === "War" ? { bg: ["#2e241a", "#a68a64"], motif: "rays" }
      : g === "Action" || g === "Adventure" || g === "Western" ? { bg: ["#e2401b", "#ffcf3f"], motif: "rays" }
      : g === "Music" ? { bg: ["#06302d", "#21c4a3"], motif: "rings" }
      : g === "Fantasy" ? { bg: ["#1f0d3d", "#6b3fa0"], motif: "crescent" }
      : { bg: ["#14213d", "#fca311"], motif: "spot" };
    const rnd = (i: number) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1;
    const billing = [
      `${T.poster_starring.toUpperCase()} @${w.profile.username.toUpperCase()}`,
      w.actors[0] ? `${T.poster_guest.toUpperCase()} ${w.actors[0].name.toUpperCase()}` : "",
      w.directors[0] ? `${T.poster_directed.toUpperCase()} ${w.directors[0].name.toUpperCase()}` : "",
    ]
      .filter(Boolean)
      .join("   ·   ");
    S.push({
      id: "poster",
      duration: 7,
      draw(ctx, t) {
        bg(ctx, "#0b0b0e");
        kicker(ctx, T.s_poster_kicker, t, C.lemon, 120);
        const pw = 800, ph = 1200, px = (W - pw) / 2, py = 200;
        const ap = easeOut(prog(t, 0.2, 0.9));
        ctx.save();
        ctx.translate(W / 2, py + ph / 2);
        ctx.scale(0.9 + 0.1 * ap, 0.9 + 0.1 * ap);
        ctx.globalAlpha = ap;
        ctx.translate(-W / 2, -(py + ph / 2));
        ctx.shadowColor = "rgba(255,210,63,0.35)";
        ctx.shadowBlur = 80;
        const gr = ctx.createLinearGradient(0, py, 0, py + ph);
        gr.addColorStop(0, art.bg[0]);
        gr.addColorStop(1, art.bg[1]);
        ctx.fillStyle = gr;
        ctx.fillRect(px, py, pw, ph);
        ctx.shadowColor = "transparent";
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();
        const cx = W / 2;
        const my = py + ph * 0.42;
        if (art.motif === "rain") {
          ctx.strokeStyle = "rgba(220,235,255,0.35)";
          ctx.lineWidth = 2;
          for (let i = 0; i < 90; i++) {
            const x = px + rnd(i) * pw;
            const y = py + ((rnd(i + 99) * ph + t * 600) % ph);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 8, y + 40);
            ctx.stroke();
          }
        } else if (art.motif === "moon" || art.motif === "crescent") {
          ctx.fillStyle = art.motif === "moon" ? "#e03a2f" : "#f6e7b0";
          ctx.beginPath();
          ctx.arc(cx, my - 120, 200, 0, Math.PI * 2);
          ctx.fill();
          if (art.motif === "crescent") {
            ctx.fillStyle = art.bg[0];
            ctx.beginPath();
            ctx.arc(cx + 80, my - 170, 180, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = "#fff6e0";
          for (let i = 0; i < 50; i++) {
            ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(t * 2 + i));
            ctx.fillRect(px + rnd(i) * pw, py + rnd(i + 7) * ph * 0.6, 3, 3);
          }
          ctx.globalAlpha = 1;
        } else if (art.motif === "confetti") {
          const cols = [C.lemon, C.pink, C.sky, C.mint, C.cream, C.violet];
          for (let i = 0; i < 80; i++) {
            ctx.fillStyle = cols[i % cols.length];
            const x = px + rnd(i) * pw;
            const y = py + ((rnd(i + 50) * ph + t * 120 * (0.5 + rnd(i + 3))) % ph);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(t * 2 + i);
            ctx.fillRect(-8, -4, 16, 8);
            ctx.restore();
          }
        } else if (art.motif === "planet") {
          ctx.fillStyle = "#fff6e0";
          for (let i = 0; i < 120; i++) {
            ctx.globalAlpha = 0.2 + 0.7 * Math.abs(Math.sin(t * 1.5 + i));
            ctx.fillRect(px + rnd(i) * pw, py + rnd(i + 11) * ph, 2, 2);
          }
          ctx.globalAlpha = 1;
          const pg = ctx.createRadialGradient(cx - 60, my - 200, 20, cx, my - 140, 220);
          pg.addColorStop(0, "#ff9a5c");
          pg.addColorStop(1, "#7b2cbf");
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(cx, my - 140, 200, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(255,246,224,0.8)";
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.ellipse(cx, my - 140, 330, 60, -0.3, 0, Math.PI * 2);
          ctx.stroke();
        } else if (art.motif === "heart") {
          ctx.fillStyle = "rgba(255,246,224,0.85)";
          const s = 1 + 0.04 * Math.sin(t * 6);
          ctx.save();
          ctx.translate(cx, my - 140);
          ctx.scale(s * 11, s * 11);
          ctx.beginPath();
          ctx.moveTo(0, 6);
          ctx.bezierCurveTo(-24, -10, -12, -28, 0, -16);
          ctx.bezierCurveTo(12, -28, 24, -10, 0, 6);
          ctx.fill();
          ctx.restore();
        } else if (art.motif === "rays") {
          ctx.save();
          ctx.translate(cx, my);
          ctx.rotate(t * 0.15);
          ctx.fillStyle = "rgba(255,246,224,0.22)";
          for (let i = 0; i < 18; i++) {
            ctx.rotate((Math.PI * 2) / 18);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-60, -1200);
            ctx.lineTo(60, -1200);
            ctx.fill();
          }
          ctx.restore();
        } else if (art.motif === "rings") {
          ctx.strokeStyle = "rgba(255,246,224,0.35)";
          ctx.lineWidth = 6;
          for (let i = 0; i < 8; i++) {
            const r = ((i * 90 + t * 120) % 720) + 20;
            ctx.beginPath();
            ctx.arc(cx, my - 60, r, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else {
          const sg = ctx.createRadialGradient(cx, my - 40, 20, cx, my - 40, 520);
          sg.addColorStop(0, "rgba(255,246,224,0.55)");
          sg.addColorStop(1, "rgba(255,246,224,0)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(cx - 40, py);
          ctx.lineTo(cx + 40, py);
          ctx.lineTo(cx + 380, py + ph * 0.75);
          ctx.lineTo(cx - 380, py + ph * 0.75);
          ctx.fill();
        }
        // The hero's silhouette.
        ctx.fillStyle = "rgba(8,8,10,0.92)";
        ctx.beginPath();
        ctx.arc(cx, my + 40, 78, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - 230, py + ph * 0.8);
        ctx.bezierCurveTo(cx - 220, my + 150, cx - 120, my + 130, cx, my + 130);
        ctx.bezierCurveTo(cx + 120, my + 130, cx + 220, my + 150, cx + 230, py + ph * 0.8);
        ctx.fill();
        // Darken the foot for the credits.
        const fg = ctx.createLinearGradient(0, py + ph * 0.6, 0, py + ph);
        fg.addColorStop(0, "rgba(0,0,0,0)");
        fg.addColorStop(1, "rgba(0,0,0,0.9)");
        ctx.fillStyle = fg;
        ctx.fillRect(px, py + ph * 0.6, pw, ph * 0.4);
        ctx.restore();
        // Type.
        ctx.textAlign = "center";
        ctx.fillStyle = C.cream;
        font(ctx, 24, 700, FONT_BODY);
        ctx.fillText(T.poster_presents(w.profile.username).toUpperCase(), cx, py + 70);
        ctx.font = `italic 700 34px ${FONT_SERIF}`;
        ctx.fillText(T.persona_tagline(P.genre), cx, py + 125);
        const tl = pName.toUpperCase().split(" ");
        const tLines = tl.length > 2 ? [tl.slice(0, 2).join(" "), tl.slice(2).join(" ")] : [tl.join(" ")];
        const ts = Math.min(...tLines.map((x) => fitSize(ctx, x, pw - 80, 110, 800)));
        font(ctx, ts, 800, FONT_DISPLAY);
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.shadowBlur = 20;
        tLines.forEach((x, i) => ctx.fillText(x, cx, py + ph * 0.76 + i * ts * 0.98));
        ctx.shadowColor = "transparent";
        font(ctx, 19, 600, FONT_BODY);
        ctx.globalAlpha *= 0.85;
        textBlock(ctx, billing, cx, py + ph - 110, pw - 80, 26, 2);
        font(ctx, 26, 800, FONT_BODY);
        ctx.fillText(`${T.poster_billing(w.count, Math.round(w.minutes / 60))}  ·  ${T.poster_release(w.year).toUpperCase()}`, cx, py + ph - 40);
        ctx.restore();
        reveal(ctx, prog(t, 1.6), () => {
          ctx.textAlign = "center";
          ctx.fillStyle = C.cream;
          font(ctx, 44, 800, FONT_DISPLAY);
          ctx.fillText(pName, W / 2, py + ph + 110);
          font(ctx, 32, 600, FONT_BODY);
          ctx.fillStyle = C.lemon;
          ctx.fillText(`${T.persona_level(P.level)} – ${T.persona_levels[P.level - 1]}`, W / 2, py + ph + 165);
        });
        chrome(ctx, w, C.cream);
        grain(ctx, t);
      },
    });
  }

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
      // This year's releases first; older favourites fill the row if there are fewer than four.
      const seenTop = new Set<string>();
      const tops = [...w.yearTop, ...w.favorites, ...w.watches].filter((x) => {
        const k = x.slug ?? x.title;
        if (seenTop.has(k)) return false;
        seenTop.add(k);
        return true;
      }).slice(0, 4);
      reveal(ctx, prog(t, 0.6), () => {
        ctx.textAlign = "left";
        ctx.fillStyle = C.ink;
        font(ctx, 30, 800, FONT_BODY);
        ctx.fillText(T.s_sum_top4(w.year).toUpperCase(), 120, 425);
      });
      const pw = (W - 240 - 3 * 24) / 4;
      tops.forEach((f, i) => {
        const p = easeBack(prog(t, 0.7 + i * 0.12, 0.6));
        if (p <= 0) return;
        ctx.save();
        ctx.translate(120 + i * (pw + 24) + pw / 2, 450 + pw * 0.75);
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
      if (w.genres[0]) lines.push([T.s_sum_genre, T.genre(w.genres[0].name).charAt(0).toUpperCase() + T.genre(w.genres[0].name).slice(1)]);
      if (w.directors[0]) lines.push([T.s_sum_director, w.directors[0].name]);
      lines.push([T.s_persona_kicker, pName]);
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

  // Fixed running order (some slides are optional), and enough time to read.
  const ORDER = ["intro", "count", "opening", "months", "rhythm", "rewatch", "favorites", "yeartop", "genres", "crew", "filmage", "world", "ratings", "wolves", "review", "watchlist", "habits", "persona", "poster", "summary"];
  S.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  for (const s of S) s.duration = Math.round((s.duration * 1.25 + 2.5) * 10) / 10;
  return S;
}
