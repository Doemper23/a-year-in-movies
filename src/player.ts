import type { Slide } from "./slides";

/** Story-style player: tap to pause/play, swipe (or arrow keys) to page, hold to pause briefly, auto-advance. */
export class Player {
  index = 0;
  private t = 0;
  private last = 0;
  private raf = 0;
  paused = false;
  private holding = false;
  onChange?: (i: number) => void;

  constructor(
    private canvas: HTMLCanvasElement,
    private bars: HTMLElement,
    public slides: Slide[],
  ) {
    this.bars.innerHTML = slides.map(() => `<div class="bar"><i></i></div>`).join("");
    this.bind();
    this.last = performance.now();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.abort.abort();
  }

  go(i: number) {
    this.index = Math.max(0, Math.min(this.slides.length - 1, i));
    this.t = 0;
    this.onChange?.(this.index);
  }
  next() {
    if (this.index < this.slides.length - 1) this.go(this.index + 1);
    else this.t = this.slides[this.index].duration; // stay on last, fully drawn
  }
  prev() {
    // Like stories: if well into a slide, restart it first.
    if (this.t > 1.2 || this.index === 0) this.go(this.index);
    else this.go(this.index - 1);
  }
  toggle() {
    this.paused = !this.paused;
    this.onChange?.(this.index);
  }

  private loop(now: number) {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const s = this.slides[this.index];
    if (!this.paused && !this.holding && !document.hidden) {
      this.t += dt;
      if (this.t >= s.duration + 0.6 && this.index < this.slides.length - 1) this.go(this.index + 1);
    }
    const ctx = this.canvas.getContext("2d")!;
    ctx.save();
    this.slides[this.index].draw(ctx, Math.min(this.t, s.duration));
    ctx.restore();
    [...this.bars.children].forEach((b, i) => {
      const fill = i < this.index ? 1 : i > this.index ? 0 : Math.min(1, this.t / (s.duration + 0.6));
      (b.firstElementChild as HTMLElement).style.transform = `scaleX(${fill})`;
    });
    this.raf = requestAnimationFrame(this.loop);
  }

  private abort = new AbortController();
  private bind() {
    const sig = { signal: this.abort.signal };
    let x0 = 0;
    let y0 = 0;
    let down = 0;
    const el = this.canvas;
    el.addEventListener(
      "pointerdown",
      (e) => {
        x0 = e.clientX;
        y0 = e.clientY;
        down = performance.now();
        this.holding = true;
        el.setPointerCapture?.(e.pointerId);
      },
      sig,
    );
    el.addEventListener(
      "pointerup",
      (e) => {
        if (!this.holding) return;
        this.holding = false;
        const dx = e.clientX - x0;
        const dy = e.clientY - y0;
        // Horizontal flick pages: left = next, right = previous.
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? this.next() : this.prev();
        if (Math.abs(dx) > 15 || Math.abs(dy) > 15) return;
        if (performance.now() - down > 350) return; // long press = pause only while held
        this.toggle();
      },
      sig,
    );
    el.addEventListener("pointercancel", () => (this.holding = false), sig);
    window.addEventListener(
      "keydown",
      (e) => {
        if ((e.target as HTMLElement)?.closest?.("input,button,select")) return;
        if (e.key === "ArrowRight") this.next();
        else if (e.key === "ArrowLeft") this.prev();
        else if (e.key === " ") {
          e.preventDefault();
          this.toggle();
        }
      },
      sig,
    );
  }
}
