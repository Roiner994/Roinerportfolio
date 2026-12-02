import { useEffect, useRef, type RefObject } from 'react';
import { VIDEO_H, VIDEO_W } from './HeroCrtTransition';

/**
 * Circuit traces with light pulses running along them, drawn on a canvas over
 * the whole hero (the old hero video had them baked in; the new one does not).
 *
 * Traces are generated once per layout on an 8 px grid (straight runs and 45°
 * turns) and avoid the hero text blocks and the busy part of the scene
 * (Roiner, his desk and the robots). Pulses are short bright heads with a
 * fading tail. Reduced motion: the traces stay, the pulses do not run.
 */

type Pt = { x: number; y: number };
type Rect = { l: number; t: number; r: number; b: number };
type Trace = {
  pts: Pt[];
  /** cumulative length at each point */
  acc: number[];
  len: number;
  speed: number; // px/s
  tail: number; // px
  wait: number; // s between runs
  offset: number; // s
};

const GRID = 8;
/** Busy parts of the 1280x720 scene the traces stay out of. */
const SCENE_BUSY = [
  { x: 318, y: 168, w: 962, h: 552 }, // Roiner, chair, desk, monitors
  { x: 505, y: 0, w: 590, h: 280 }, // the four robots
];
const LINE = 'rgba(77, 255, 176, 0.15)';
const NODE = 'rgba(77, 255, 176, 0.3)';

function rand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function HeroCircuitLights({
  host,
  frame,
  ui,
  reduceMotion,
  active,
}: {
  /** Element the canvas covers (the hero's sticky box). */
  host: RefObject<HTMLElement | null>;
  /** 1280x720 frame overlay aligned to the rendered video. */
  frame: RefObject<HTMLElement | null>;
  /** Hero text column (its direct blocks are kept clear). */
  ui: RefObject<HTMLElement | null>;
  reduceMotion: boolean;
  /** False while a section is open: the loop stops. */
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    const hostEl = host.current;
    if (!canvas || !hostEl) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let traces: Trace[] = [];
    let W = 0;
    let H = 0;
    let dpr = 1;
    let raf = 0;
    let t0 = performance.now();
    let base: HTMLCanvasElement | null = null;

    const obstacles = (): Rect[] => {
      const hr = hostEl.getBoundingClientRect();
      const out: Rect[] = [];
      const pad = (r: DOMRect, p: number): Rect => ({
        l: r.left - hr.left - p,
        t: r.top - hr.top - p,
        r: r.right - hr.left + p,
        b: r.bottom - hr.top + p,
      });
      const col = ui.current?.firstElementChild as HTMLElement | null;
      if (col) {
        for (const child of Array.from(col.children)) {
          const r = child.getBoundingClientRect();
          if (r.width && r.height) out.push(pad(r, 14));
        }
      }
      const fr = frame.current?.getBoundingClientRect();
      if (fr && fr.width) {
        const s = fr.width / VIDEO_W;
        for (const b of SCENE_BUSY) {
          out.push({
            l: fr.left - hr.left + b.x * s,
            t: fr.top - hr.top + b.y * s,
            r: fr.left - hr.left + (b.x + b.w) * s,
            // a block that reaches the frame's bottom edge also covers the
            // strip under the video (the scene continues there visually)
            b: b.y + b.h >= VIDEO_H ? Infinity : fr.top - hr.top + (b.y + b.h) * s,
          });
        }
      }
      return out;
    };

    const build = () => {
      const r = hostEl.getBoundingClientRect();
      W = Math.round(r.width);
      H = Math.round(r.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;

      const obs = obstacles();
      const blocked = (x: number, y: number) =>
        x < 2 || y < 2 || x > W - 2 || y > H - 2 || obs.some((o) => x >= o.l && x <= o.r && y >= o.t && y <= o.b);
      const used = new Set<string>();
      const key = (x: number, y: number) => `${Math.round(x / GRID)},${Math.round(y / GRID)}`;

      const rnd = rand(W * 31 + H);
      const target = Math.max(12, Math.round((W * H) / 38000));
      const out: Trace[] = [];
      let tries = 0;
      while (out.length < target && tries < target * 40) {
        tries++;
        let x = Math.round((rnd() * W) / GRID) * GRID;
        let y = Math.round((rnd() * H) / GRID) * GRID;
        if (blocked(x, y) || used.has(key(x, y))) continue;
        // mostly horizontal runs, a 45° turn now and then
        let dx = rnd() < 0.5 ? 1 : -1;
        let dy = 0;
        const pts: Pt[] = [{ x, y }];
        const cells: string[] = [key(x, y)];
        const steps = 14 + Math.floor(rnd() * 46);
        let run = 0;
        for (let i = 0; i < steps; i++) {
          if (run > 4 && rnd() < 0.12) {
            if (dy === 0) dy = rnd() < 0.5 ? 1 : -1;
            else dy = 0;
            run = 0;
            pts.push({ x, y });
          }
          const nx = x + dx * GRID;
          const ny = y + dy * GRID;
          const k = key(nx, ny);
          if (blocked(nx, ny) || used.has(k)) break;
          x = nx;
          y = ny;
          cells.push(k);
          run++;
        }
        pts.push({ x, y });
        const acc = [0];
        for (let i = 1; i < pts.length; i++) {
          acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
        }
        const len = acc[acc.length - 1];
        if (len < GRID * 10) continue;
        cells.forEach((c) => used.add(c));
        out.push({
          pts,
          acc,
          len,
          speed: 110 + rnd() * 140,
          tail: 50 + rnd() * 70,
          wait: 0.3 + rnd() * 2.4,
          offset: rnd() * 5,
        });
      }
      traces = out;

      // static layer: dim traces + end nodes
      base = document.createElement('canvas');
      base.width = canvas.width;
      base.height = canvas.height;
      const b = base.getContext('2d');
      if (b) {
        b.scale(dpr, dpr);
        b.lineWidth = 1;
        b.lineCap = 'square';
        b.strokeStyle = LINE;
        for (const tr of traces) {
          b.beginPath();
          tr.pts.forEach((p, i) => (i ? b.lineTo(p.x + 0.5, p.y + 0.5) : b.moveTo(p.x + 0.5, p.y + 0.5)));
          b.stroke();
          const end = tr.pts[tr.pts.length - 1];
          b.strokeStyle = NODE;
          b.strokeRect(end.x - 2.5, end.y - 2.5, 6, 6);
          b.strokeStyle = LINE;
        }
      }
      draw(performance.now());
    };

    const at = (tr: Trace, d: number): Pt => {
      let i = 1;
      while (i < tr.acc.length - 1 && tr.acc[i] < d) i++;
      const a = tr.pts[i - 1];
      const c = tr.pts[i];
      const seg = tr.acc[i] - tr.acc[i - 1] || 1;
      const k = Math.min(1, Math.max(0, (d - tr.acc[i - 1]) / seg));
      return { x: a.x + (c.x - a.x) * k, y: a.y + (c.y - a.y) * k };
    };

    const draw = (now: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (base) ctx.drawImage(base, 0, 0);
      if (reduceMotion) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'butt';
      const time = (now - t0) / 1000;
      for (const tr of traces) {
        const cycle = (tr.len + tr.tail) / tr.speed + tr.wait;
        const local = (time + tr.offset) % cycle;
        const head = local * tr.speed;
        if (head > tr.len + tr.tail) continue;
        const SEG = 6;
        for (let d = Math.max(0, head - tr.tail); d < Math.min(head, tr.len); d += SEG) {
          const a = at(tr, d);
          const c = at(tr, Math.min(d + SEG, head, tr.len));
          const k = 1 - (head - d) / tr.tail; // 0 at tail end, 1 at head
          ctx.strokeStyle = `rgba(110, 255, 190, ${(0.15 + 0.85 * k * k).toFixed(3)})`;
          ctx.lineWidth = 1.5 + 1.5 * k;
          ctx.beginPath();
          ctx.moveTo(a.x + 0.5, a.y + 0.5);
          ctx.lineTo(c.x + 0.5, c.y + 0.5);
          ctx.stroke();
        }
        if (head <= tr.len) {
          const p = at(tr, head);
          ctx.fillStyle = 'rgba(77, 255, 176, 0.25)';
          ctx.fillRect(Math.round(p.x) - 4, Math.round(p.y) - 4, 9, 9);
          ctx.fillStyle = 'rgba(214, 255, 236, 1)';
          ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4);
        }
      }
    };

    const loop = (now: number) => {
      raf = 0;
      if (!activeRef.current || document.hidden) return;
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const kick = () => {
      if (!raf && !reduceMotion && activeRef.current) raf = requestAnimationFrame(loop);
    };
    kickRef.current = kick;

    let resizeT = 0;
    const onResize = () => {
      window.clearTimeout(resizeT);
      resizeT = window.setTimeout(build, 120);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(hostEl);
    if (frame.current) ro.observe(frame.current);
    document.addEventListener('visibilitychange', kick);
    // first layout after fonts and the video frame settle
    const first = window.setTimeout(() => {
      build();
      t0 = performance.now();
      kick();
    }, 350);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeT);
      window.clearTimeout(first);
      ro.disconnect();
      document.removeEventListener('visibilitychange', kick);
    };
  }, [host, frame, ui, reduceMotion]);

  useEffect(() => {
    if (active) kickRef.current();
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-[5]"
    />
  );
}
