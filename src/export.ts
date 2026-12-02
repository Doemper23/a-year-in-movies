import { H, W } from "./draw";
import type { Slide } from "./slides";

const FPS = 30;

function makeCanvas() {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  return c;
}

export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Final (fully animated-in) frame of a slide. */
export async function slidePng(slide: Slide): Promise<Blob> {
  const c = makeCanvas();
  slide.draw(c.getContext("2d")!, slide.duration - 0.05);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), "image/png"));
}

export async function allPngsZip(slides: Slide[], base: string): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (let i = 0; i < slides.length; i++) {
    zip.file(`${base}-${String(i + 1).padStart(2, "0")}-${slides[i].id}.png`, await slidePng(slides[i]));
  }
  return zip.generateAsync({ type: "blob" });
}

const FADE = 0.25;

/** Draw frame at global time `gt` across all slides, with a short dip-to-black between slides. */
function drawGlobal(ctx: CanvasRenderingContext2D, slides: Slide[], gt: number) {
  let acc = 0;
  for (const s of slides) {
    if (gt < acc + s.duration || s === slides[slides.length - 1]) {
      const lt = Math.min(gt - acc, s.duration);
      ctx.save();
      s.draw(ctx, lt);
      ctx.restore();
      const edge = Math.min(lt, s.duration - lt);
      if (edge < FADE && s !== slides[0]) {
        ctx.fillStyle = `rgba(0,0,0,${1 - edge / FADE})`;
        ctx.fillRect(0, 0, W, H);
      }
      return;
    }
    acc += s.duration;
  }
}

export function totalDuration(slides: Slide[]) {
  return slides.reduce((a, s) => a + s.duration, 0);
}

export function canEncodeMp4(): boolean {
  return typeof (window as any).VideoEncoder === "function";
}

/** Offline, frame-exact MP4 (H.264) via WebCodecs — faster than real time on most machines. */
export async function exportMp4(slides: Slide[], onProgress: (p: number) => void): Promise<Blob> {
  const { Muxer, ArrayBufferTarget } = await import("mp4-muxer");
  const VideoEncoderCtor = (window as any).VideoEncoder;
  const codecs = ["avc1.640033", "avc1.640032", "avc1.4d0033", "avc1.42003e"];
  let codec: string | null = null;
  for (const c of codecs) {
    const s = await VideoEncoderCtor.isConfigSupported({ codec: c, width: W, height: H, bitrate: 8e6, framerate: FPS });
    if (s.supported) {
      codec = c;
      break;
    }
  }
  if (!codec) throw new Error("H.264 encoding not supported");

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: "avc", width: W, height: H, frameRate: FPS },
    fastStart: "in-memory",
  });
  let error: Error | null = null;
  const encoder = new VideoEncoderCtor({
    output: (chunk: any, meta: any) => muxer.addVideoChunk(chunk, meta),
    error: (e: Error) => (error = e),
  });
  encoder.configure({ codec, width: W, height: H, bitrate: 8e6, framerate: FPS });

  const c = makeCanvas();
  const ctx = c.getContext("2d")!;
  const total = totalDuration(slides);
  const frames = Math.ceil(total * FPS);
  for (let f = 0; f < frames; f++) {
    if (error) throw error;
    drawGlobal(ctx, slides, f / FPS);
    const frame = new (window as any).VideoFrame(c, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    encoder.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
    frame.close();
    while (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 1));
    if (f % 10 === 0) {
      onProgress(f / frames);
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  await encoder.flush();
  if (error) throw error;
  muxer.finalize();
  onProgress(1);
  return new Blob([muxer.target.buffer], { type: "video/mp4" });
}

/** Fallback: real-time capture with MediaRecorder (WebM or MP4, whatever the browser offers). */
export async function exportRecorder(slides: Slide[], onProgress: (p: number) => void): Promise<{ blob: Blob; ext: string }> {
  const c = makeCanvas();
  const ctx = c.getContext("2d")!;
  const types = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  const mimeType = types.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
  const stream = c.captureStream(FPS);
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8e6 });
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const done = new Promise<void>((r) => (rec.onstop = () => r()));
  const total = totalDuration(slides);
  drawGlobal(ctx, slides, 0);
  rec.start(500);
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const gt = (performance.now() - t0) / 1000;
      if (gt >= total) return resolve();
      drawGlobal(ctx, slides, gt);
      onProgress(gt / total);
      requestAnimationFrame(tick);
    };
    tick();
  });
  rec.stop();
  await done;
  const type = rec.mimeType || mimeType || "video/webm";
  return { blob: new Blob(parts, { type }), ext: type.includes("mp4") ? "mp4" : "webm" };
}
