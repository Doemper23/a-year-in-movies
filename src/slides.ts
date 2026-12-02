import {
  C,
  FONT_BODY,
  FONT_DISPLAY,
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
  type Ctx,
} from "./draw";
import { fmtNum, t as tr } from "./i18n";
import type { Ranked, Wrapped } from "./stats";

export interface Slide {
  id: string;
  duration: number;
  draw: (ctx: Ctx, t: number) => void;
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
    duration: 6,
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
        ctx.fillText(T.s_count_unit, PAD, 940);
      });
      if (hours > 0) {
        reveal(ctx, prog(t, 2.6), () => {
          font(ctx, 58, 800, FONT_DISPLAY);
          ctx.fillStyle = C.ink;
          textBlock(ctx, T.s_count_hours(countUp(t, 2.6, 1.4, hours)), PAD, 1180, W - PAD * 2, 70);
          font(ctx, 42, 500, FONT_BODY);
          ctx.fillText(T.s_count_days(fmtNum(w.minutes / 1440, 1)), PAD, 1340);
          if (w.runtimeCoverage < 0.9) {
            font(ctx, 30, 500, FONT_BODY);
            ctx.globalAlpha *= 0.7;
            ctx.fillText(T.s_count_partial(Math.round(w.runtimeCoverage * 100)), PAD, 1400);
            ctx.globalAlpha /= 0.7;
          }
        });
      }
      reveal(ctx, prog(t, 3.4), () => {
        ctx.fillStyle = C.ink;
        rrect(ctx, PAD, 1500, W - PAD * 2, 140, 70);
        ctx.fill();
        ctx.fillStyle = C.orange;
        font(ctx, 52, 800, FONT_DISPLAY);
        ctx.textAlign = "center";
        ctx.fillText(T.s_count_unique(w.unique), W / 2, 1588);
      });
      chrome(ctx, w, C.ink);
    },
  });

  // 3. First & last
  S.push({
    id: "firstlast",
    duration: 6,
    draw(ctx, t) {
      bg(ctx, C.ink);
      blobs(ctx, t, [C.sky, C.violet], 3);
      kicker(ctx, T.s_first_kicker, t, C.sky);
      const pw = 400;
      const items = [
        { w: w.first, label: T.s_first, x: PAD, y: 360, s: 0.4 },
        { w: w.last, label: T.s_last, x: W - PAD - pw, y: 1060, s: 1.6 },
      ];
      for (const it of items) {
        const p = prog(t, it.s, 0.9);
        if (p <= 0) continue;
        ctx.save();
        const e = easeBack(p);
        ctx.globalAlpha = clamp(p * 2);
        ctx.translate(it.x + pw / 2, it.y + pw * 0.75);
        ctx.rotate((it === items[0] ? -0.05 : 0.05) * e);
        ctx.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e);
        poster(ctx, it.w, -pw / 2, -pw * 0.75, pw);
        ctx.restore();
        reveal(ctx, prog(t, it.s + 0.5), () => {
          const left = it === items[0];
          const tx = left ? PAD + pw + 50 : PAD;
          const maxW = W - PAD * 2 - pw - 50;
          ctx.textAlign = "left";
          font(ctx, 36, 700, FONT_BODY);
          ctx.fillStyle = C.sky;
          ctx.fillText(it.label.toUpperCase(), tx, it.y + 120);
          font(ctx, 60, 800, FONT_DISPLAY);
          ctx.fillStyle = C.cream;
          const yy = textBlock(ctx, it.w.film?.title ?? it.w.title, tx, it.y + 200, maxW, 66, 4);
          font(ctx, 36, 500, FONT_BODY);
          ctx.globalAlpha *= 0.75;
          ctx.fillText(T.fmtDate(it.w.date), tx, yy + 20);
          if (it.w.rating) stars(ctx, it.w.rating, tx, yy + 90, 44, C.lemon);
        });
      }
      chrome(ctx, w, C.cream);
      grain(ctx, t);
    },
  });

  // 4. Months
  S.push({
    id: "months",
    duration: 6,
    draw(ctx, t) {
      bg(ctx, C.mint);
      kicker(ctx, T.s_months_kicker, t, C.ink);
      const max = Math.max(...w.months, 1);
      const chartTop = 450;
      const chartH = 900;
      const gap = 14;
      const bw = (W - PAD * 2 - gap * 11) / 12;
      w.months.forEach((n, i) => {
        const p = easeBack(prog(t, 0.4 + i * 0.08, 0.7));
        const h = Math.max(8, (chartH * n) / max) * p;
        const x = PAD + i * (bw + gap);
        const y = chartTop + chartH - h;
        ctx.fillStyle = i === w.busiestMonth ? C.ink : "rgba(13,14,18,0.28)";
        rrect(ctx, x, y, bw, h, 14);
        ctx.fill();
        if (p > 0.5) {
          ctx.textAlign = "center";
          font(ctx, 32, 800, FONT_BODY);
          ctx.fillStyle = C.ink;
          ctx.globalAlpha = clamp((p - 0.5) * 2);
          ctx.fillText(String(n), x + bw / 2, y - 18);
          ctx.globalAlpha = 1;
        }
        font(ctx, 28, 700, FONT_BODY);
        ctx.fillStyle = C.ink;
        ctx.textAlign = "center";
        ctx.save();
        ctx.translate(x + bw / 2, chartTop + chartH + 50);
        ctx.fillText(T.months[i], 0, 0);
        ctx.restore();
      });
      reveal(ctx, prog(t, 1.8), () => {
        ctx.textAlign = "left";
        font(ctx, 76, 800, FONT_DISPLAY);
        ctx.fillStyle = C.ink;
        const m = T.monthsLong[w.busiestMonth];
        textBlock(ctx, T.s_months_peak(m.charAt(0).toUpperCase() + m.slice(1), w.months[w.busiestMonth]), PAD, 1550, W - PAD * 2, 86);
      });
      chrome(ctx, w, C.ink);
    },
  });

  // 5. Rhythm
  S.push({
    id: "rhythm",
    duration: 6,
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
      reveal(ctx, prog(t, 1.0), () => {
        ctx.textAlign = "left";
        font(ctx, 56, 800, FONT_DISPLAY);
        ctx.fillStyle = C.cream;
        textBlock(ctx, T.s_rhythm_day(T.weekdaysLong[w.busiestWeekday]), PAD, 720, W - PAD * 2, 66);
      });
      const blocks = [
        { label: T.s_rhythm_streak, big: String(w.streak.days), sub: `${T.s_rhythm_days} · ${T.fmtDate(w.streak.start)}`, s: 1.8 },
        {
          label: T.s_rhythm_marathon,
          big: String(w.marathon.count),
          sub: T.fmtDate(w.marathon.date),
          s: 2.8,
        },
      ];
      blocks.forEach((b, i) => {
        reveal(ctx, prog(t, b.s), () => {
          const y = 900 + i * 400;
          ctx.fillStyle = "rgba(13,14,18,0.35)";
          rrect(ctx, PAD, y, W - PAD * 2, 340, 36);
          ctx.fill();
          ctx.textAlign = "left";
          font(ctx, 36, 700, FONT_BODY);
          ctx.fillStyle = C.lemon;
          ctx.fillText(b.label.toUpperCase(), PAD + 50, y + 80);
          font(ctx, 180, 800, FONT_DISPLAY);
          ctx.fillStyle = C.cream;
          ctx.fillText(b.big, PAD + 40, y + 260);
          const bigW = ctx.measureText(b.big).width;
          font(ctx, 36, 500, FONT_BODY);
          textBlock(ctx, b.sub, PAD + 80 + bigW, y + 190, W - PAD * 2 - bigW - 130, 44, 2);
          if (i === 1 && w.marathon.count > 1) {
            font(ctx, 28, 500, FONT_BODY);
            ctx.globalAlpha *= 0.8;
            const titles = w.marathon.watches.map((x) => x.film?.title ?? x.title).join(" · ");
            ctx.fillText(ellipsize(ctx, titles, W - PAD * 2 - bigW - 130), PAD + 80 + bigW, y + 290);
          }
        });
      });
      chrome(ctx, w, C.cream);
      grain(ctx, t);
    },
  });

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

  // 7. Directors
  if (meta && w.directors.length && w.directors[0].count >= 2) {
    const top = w.directors.slice(0, 5);
    const d0 = top[0];
    S.push({
      id: "directors",
      duration: 6.5,
      draw(ctx, t) {
        bg(ctx, C.ink);
        blobs(ctx, t, [C.orange, C.mint], 7);
        kicker(ctx, T.s_directors_kicker, t, C.orange);
        // Fan of posters for the #1 director.
        const films = d0.films.slice(0, 5);
        const pw = 250;
        films.forEach((f, i) => {
          const p = easeBack(prog(t, 0.3 + i * 0.12, 0.8));
          if (p <= 0) return;
          const mid = (films.length - 1) / 2;
          ctx.save();
          ctx.translate(W / 2 + (i - mid) * 150 * p, 640 + Math.abs(i - mid) * 30);
          ctx.rotate((i - mid) * 0.12 * p);
          ctx.globalAlpha = clamp(p * 2);
          poster(ctx, f, -pw / 2, -pw * 0.75, pw);
          ctx.restore();
        });
        reveal(ctx, prog(t, 1.1), () => {
          ctx.textAlign = "center";
          fitSize(ctx, d0.name, W - PAD * 2, 100, 800);
          ctx.fillStyle = C.cream;
          ctx.fillText(d0.name, W / 2, 1010);
          font(ctx, 40, 500, FONT_BODY);
          ctx.fillStyle = C.orange;
          ctx.fillText(T.s_directors_line(d0.count), W / 2, 1075);
        });
        rankList(ctx, top.slice(1), t, 1180, C.cream, C.orange, 1.6, 140);
        chrome(ctx, w, C.cream);
        grain(ctx, t);
      },
    });
  }

  // 8. Actors
  if (meta && w.actors.length && w.actors[0].count >= 2) {
    const top = w.actors.slice(0, 6);
    S.push({
      id: "actors",
      duration: 6,
      draw(ctx, t) {
        bg(ctx, C.lemon);
        kicker(ctx, T.s_actors_kicker, t, C.ink);
        reveal(ctx, prog(t, 0.3), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          fitSize(ctx, top[0].name, W - PAD * 2, 140, 800);
          ctx.fillText(top[0].name, PAD - 4, 470);
        });
        rankList(ctx, top, t, 620, C.ink, C.ink, 0.8, 165);
        chrome(ctx, w, C.ink);
      },
    });
  }

  // 9. Decades
  if (w.decades.length && w.oldest) {
    const oldest = w.oldest;
    S.push({
      id: "decades",
      duration: 6.5,
      draw(ctx, t) {
        bg(ctx, C.cream);
        kicker(ctx, T.s_decades_kicker, t, C.ink);
        const ds = w.decades.slice(-8);
        const max = Math.max(...ds.map((d) => d.count));
        const rowH = Math.min(90, 640 / ds.length);
        ds.forEach((d, i) => {
          const p = easeOut(prog(t, 0.4 + i * 0.08, 0.7));
          const y = 360 + i * rowH;
          font(ctx, Math.min(40, rowH * 0.5), 800, FONT_DISPLAY);
          ctx.fillStyle = C.ink;
          ctx.textAlign = "left";
          ctx.globalAlpha = clamp(p * 2);
          ctx.fillText(`${d.decade}s`, PAD, y + rowH * 0.62);
          ctx.fillStyle = d.count === max ? C.orange : C.ink;
          rrect(ctx, PAD + 170, y + rowH * 0.2, Math.max(10, (W - PAD * 2 - 260) * (d.count / max) * p), rowH * 0.55, rowH * 0.27);
          ctx.fill();
          ctx.fillStyle = C.ink;
          font(ctx, Math.min(32, rowH * 0.4), 700, FONT_BODY);
          ctx.textAlign = "right";
          ctx.fillText(String(d.count), W - PAD, y + rowH * 0.62);
          ctx.globalAlpha = 1;
        });
        const y0 = 360 + ds.length * rowH + 80;
        reveal(ctx, prog(t, 1.6), () => {
          poster(ctx, oldest, PAD, y0, 260);
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 34, 700, FONT_BODY);
          ctx.fillText(T.s_decades_oldest.toUpperCase(), PAD + 310, y0 + 60, W - PAD * 2 - 310);
          font(ctx, 58, 800, FONT_DISPLAY);
          const yy = textBlock(ctx, oldest.film?.title ?? oldest.title, PAD + 310, y0 + 140, W - PAD * 2 - 310, 64, 3);
          font(ctx, 110, 800, FONT_DISPLAY);
          ctx.fillStyle = C.orange;
          ctx.fillText(String(oldest.film?.year ?? oldest.year), PAD + 305, yy + 100);
        });
        reveal(ctx, prog(t, 2.6), () => {
          ctx.textAlign = "left";
          ctx.fillStyle = C.ink;
          font(ctx, 40, 600, FONT_BODY);
          textBlock(ctx, T.s_decades_fresh(Math.round(w.freshShare * 100)), PAD, Math.max(y0 + 480, 1560), W - PAD * 2, 52);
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

  // 11. Ratings
  S.push({
    id: "ratings",
    duration: 6,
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
      const avg = w.avgRating! * easeInOut(prog(t, 0.3, 1.6));
      ctx.textAlign = "left";
      ctx.fillStyle = C.lemon;
      font(ctx, 330, 800, FONT_DISPLAY);
      ctx.fillText(fmtNum(avg, 2), PAD - 10, 690);
      reveal(ctx, prog(t, 1.2), () => {
        font(ctx, 44, 600, FONT_BODY);
        ctx.fillStyle = C.cream;
        ctx.fillText(T.s_ratings_avg, PAD, 780);
      });
      const max = Math.max(...w.ratingHist, 1);
      const gap = 12;
      const bw = (W - PAD * 2 - gap * 9) / 10;
      const base = 1450;
      w.ratingHist.forEach((n, i) => {
        const p = easeBack(prog(t, 0.8 + i * 0.07, 0.6));
        const h = Math.max(8, (480 * n) / max) * p;
        ctx.fillStyle = i === 9 ? C.lemon : `rgba(255,210,63,${0.3 + (0.5 * i) / 9})`;
        rrect(ctx, PAD + i * (bw + gap), base - h, bw, h, 10);
        ctx.fill();
        if (n && p > 0.6) {
          font(ctx, 28, 700, FONT_BODY);
          ctx.fillStyle = C.cream;
          ctx.textAlign = "center";
          ctx.fillText(String(n), PAD + i * (bw + gap) + bw / 2, base - h - 14);
        }
      });
      font(ctx, 40, 700, FONT_BODY);
      ctx.fillStyle = C.lemon;
      ctx.textAlign = "left";
      ctx.fillText("½", PAD + bw / 2 - 10, base + 56);
      ctx.textAlign = "right";
      ctx.fillText("★★★★★", W - PAD, base + 56);
      reveal(ctx, prog(t, 2.4), () => {
        ctx.textAlign = "left";
        font(ctx, 54, 800, FONT_DISPLAY);
        ctx.fillStyle = C.cream;
        textBlock(ctx, T.s_ratings_five(w.fiveStars), PAD, 1640, W - PAD * 2, 64);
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

  // 13. Opinions
  const op = w.unpopular ?? w.underrated;
  if (op || w.hiddenGem) {
    S.push({
      id: "opinions",
      duration: 7,
      draw(ctx, t) {
        bg(ctx, C.paper);
        kicker(ctx, T.s_opinion_kicker, t, C.ink);
        let y = 380;
        if (op) {
          const isUnpop = op === w.unpopular;
          reveal(ctx, prog(t, 0.3), () => {
            poster(ctx, op.watch, PAD, y, 300);
            ctx.textAlign = "left";
            ctx.fillStyle = isUnpop ? C.pink : C.mint;
            font(ctx, 34, 800, FONT_BODY);
            ctx.fillText((isUnpop ? T.s_unpopular : T.s_underrated).toUpperCase(), PAD + 340, y + 40, W - PAD * 2 - 340);
            ctx.fillStyle = C.ink;
            font(ctx, 56, 800, FONT_DISPLAY);
            textBlock(ctx, op.watch.film?.title ?? op.watch.title, PAD + 340, y + 120, W - PAD * 2 - 340, 62, 3);
          });
          const bars = [
            { l: T.s_you, v: op.watch.rating!, c: isUnpop ? C.pink : C.mint },
            { l: T.s_crowd, v: op.watch.film!.avgRating!, c: C.ink },
          ];
          bars.forEach((b, i) =>
            reveal(ctx, prog(t, 0.9 + i * 0.3), () => {
              const by = y + 520 + i * 110;
              ctx.textAlign = "left";
              ctx.fillStyle = C.ink;
              font(ctx, 36, 700, FONT_BODY);
              ctx.fillText(b.l, PAD, by + 40);
              ctx.fillStyle = b.c;
              const bw = (W - PAD * 2 - 330) * (b.v / 5) * easeOut(prog(t, 1.0 + i * 0.3, 0.9));
              rrect(ctx, PAD + 200, by, Math.max(bw, 10), 56, 28);
              ctx.fill();
              ctx.fillStyle = C.ink;
              font(ctx, 40, 800, FONT_DISPLAY);
              ctx.textAlign = "right";
              ctx.fillText(fmtNum(b.v, 1), W - PAD, by + 44);
            }),
          );
          y += 820;
        }
        const gem = w.hiddenGem;
        if (gem && gem.slug !== op?.watch.slug) {
          reveal(ctx, prog(t, op ? 2.2 : 0.4), () => {
            ctx.fillStyle = C.ink;
            rrect(ctx, PAD - 20, y, W - PAD * 2 + 40, op ? 520 : 900, 40);
            ctx.fill();
            const pw = op ? 280 : 420;
            poster(ctx, gem, PAD + 20, y + 40, pw * (op ? 1 : 1), { shadow: false });
            const tx = PAD + pw + 60;
            const mw = W - PAD - tx;
            ctx.textAlign = "left";
            ctx.fillStyle = C.mint;
            font(ctx, 34, 800, FONT_BODY);
            ctx.fillText(T.s_gem.toUpperCase(), tx, y + 90);
            ctx.fillStyle = C.cream;
            font(ctx, 52, 800, FONT_DISPLAY);
            const yy = textBlock(ctx, gem.film?.title ?? gem.title, tx, y + 170, mw, 58, 3);
            if (gem.rating) stars(ctx, gem.rating, tx, yy + 30, 44, C.mint);
            font(ctx, 30, 500, FONT_BODY);
            ctx.fillStyle = C.cream;
            textBlock(ctx, T.s_gem_line(fmtNum(gem.film!.ratingCount!)), tx, yy + 100, mw, 40, 3);
          });
        }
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
