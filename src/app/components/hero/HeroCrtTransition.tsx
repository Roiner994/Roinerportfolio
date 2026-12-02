import { useEffect, useRef, type RefObject } from 'react';

/**
 * Scroll-linked "robot -> pixels -> CRT -> terminal" transition for the hero.
 *
 * All geometry is expressed in the 1280x720 video frame (hero.mp4 / hero.webm).
 * The video only shows Roiner at his desk; the four agent robots are separate
 * sprites (public/hero/agents/*.png) laid over it in the same frame
 * coordinates and bobbing with CSS. On the way into the CRT the Cursor robot
 * stops bobbing, eases back to its rest box and dissolves into pixels that
 * fly into the CRT screen.
 */
export const VIDEO_W = 1280;
export const VIDEO_H = 720;

type Box = { x: number; y: number; w: number; h: number };
export type RobotSprite = Box & {
  id: 'claude' | 'chatgpt' | 'gemini' | 'cursor';
  /** First idle frame (also the source of the dissolve particles). */
  src: string;
  /** The 4 idle frames side by side. */
  strip: string;
  /** Size of one frame (px). */
  srcW: number;
  srcH: number;
  /** Idle bob period / phase (s). */
  bob: number;
  phase: number;
};

const ROBOT_H = 154;
const sprite = (
  id: RobotSprite['id'],
  srcW: number,
  srcH: number,
  x: number,
  y: number,
  bob: number,
  phase: number,
): RobotSprite => ({
  id,
  src: `/hero/agents/${id}-hero.png`,
  strip: `/hero/agents/${id}-hero-strip.png`,
  srcW,
  srcH,
  x,
  y,
  w: Math.round((ROBOT_H * srcW) / srcH),
  h: ROBOT_H,
  bob,
  phase,
});

/** The four robots above Roiner, left to right (rest position, video px). */
export const ROBOT_SPRITES: RobotSprite[] = [
  sprite('claude', 213, 305, 652, 92, 3.6, 0),
  sprite('chatgpt', 213, 306, 795, 38, 3.2, 0.9),
  sprite('gemini', 228, 310, 945, 46, 3.9, 1.7),
  sprite('cursor', 217, 311, 1104, 96, 3.4, 0.5),
];
/** Cursor robot: the one that dissolves into the CRT. */
export const ROBOT = ROBOT_SPRITES[3];
/** Claude (orange) robot: head point the hint bubble's tail aims at. */
const CLAUDE = ROBOT_SPRITES[0];
export const CLAUDE_HEAD = { x: CLAUDE.x + CLAUDE.w * 0.45, y: CLAUDE.y };
/** Left edge / middle of Claude's head (tail target for a left-side bubble). */
const CLAUDE_HEAD_LEFT = { x: CLAUDE.x + CLAUDE.w * 0.12, y: CLAUDE.y + CLAUDE.h * 0.2 };
/**
 * Robot bounding boxes padded by the bob amplitude, order Claude, ChatGPT,
 * Gemini, Cursor. FACE_BOX is Roiner's head (hair to chin).
 */
export const ROBOT_BOXES: Box[] = ROBOT_SPRITES.map((r) => ({
  x: r.x,
  y: r.y - 8,
  w: r.w,
  h: r.h + 8,
}));
export const FACE_BOX: Box = { x: 809, y: 236, w: 89, h: 108 };
/** Inner CRT screen (the green terminal glass). */
export const CRT = { x: 966, y: 288, w: 87, h: 74, cx: 1009, cy: 325 };

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;
export const boxStyle = (b: { x: number; y: number; w: number; h: number }) => ({
  left: pct(b.x, VIDEO_W),
  top: pct(b.y, VIDEO_H),
  width: pct(b.w, VIDEO_W),
  height: pct(b.h, VIDEO_H),
});

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const range = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Particle = {
  ox: number; oy: number; // origin (video px)
  cx: number; cy: number; // bezier control
  r: number; g: number; b: number;
  delay: number;
};

const PIXEL = 6; // source px per particle block (~3.6 video px)
const MOBILE_PAN_FROM = 72;
const MOBILE_PAN_TO = 92;
/**
 * Stacked hero (phones + portrait tablets): the video box sits above the
 * name, so the crop is framed on the robots instead of panned. Same query as
 * the `stacked` variant in tailwind.css.
 */
const STACKED_QUERY =
  '(max-width: 767.98px), (max-width: 1023.98px) and (orientation: portrait)';
/** Video px that may be cropped above the robots' heads (they start at y~40). */
const HEAD_ROOM = 24;

export type HeroTransitionRefs = {
  section: RefObject<HTMLElement | null>;
  sticky: RefObject<HTMLDivElement | null>;
  stage: RefObject<HTMLDivElement | null>;
  video: RefObject<HTMLVideoElement | null>;
  frame: RefObject<HTMLDivElement | null>;
  robot: RefObject<HTMLElement | null>;
  canvas: RefObject<HTMLCanvasElement | null>;
  ui: RefObject<HTMLDivElement | null>;
  shades: RefObject<HTMLDivElement | null>;
  crt: RefObject<HTMLDivElement | null>;
  typed: RefObject<HTMLSpanElement | null>;
  menu: RefObject<HTMLDivElement | null>;
  bubble?: RefObject<HTMLDivElement | null>;
};

/** Default end-of-transition command; HeroVideo can retarget via getCommand. */
export const CRT_COMMAND = 'cd about';

export function useHeroCrtTransition(
  refs: HeroTransitionRefs,
  opts: {
    reduceMotion: boolean;
    canPlay: () => boolean;
    /** Command typed on the CRT (e.g. `cd about`). */
    getCommand: () => string;
    /** Time-based transition progress, 0 (hero) .. 1 (inside the CRT). */
    getProgress: () => number;
    /** True while transitioning back from an opened section to the hero. */
    isReversing?: () => boolean;
  },
) {
  const optsRef = useRef(opts);
  optsRef.current = opts;
  /** Call to re-render the scene after changing progress. */
  const renderRef = useRef<() => void>(() => {});

  useEffect(() => {
    const r = refs;
    let particles: Particle[] = [];
    /** Cursor robot's bob offset (px) when the transition froze it. */
    let bobFrom: number | null = null;
    let raf = 0;
    let base = { vx: 0, vy: 0, vw: 0, vh: 0, W: 0, H: 0, cover: false, posY: 0.5, posX: 1, panFrom: MOBILE_PAN_FROM / 100, panTo: MOBILE_PAN_TO / 100 };

    // ---- particles from the cutout --------------------------------------
    const img = new Image();
    img.src = ROBOT.src;
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, c.width, c.height).data;
      const k = ROBOT.w / ROBOT.srcW;
      const list: Particle[] = [];
      for (let y = 0; y < c.height; y += PIXEL) {
        for (let x = 0; x < c.width; x += PIXEL) {
          const sx = Math.min(c.width - 1, x + (PIXEL >> 1));
          const sy = Math.min(c.height - 1, y + (PIXEL >> 1));
          const i = (sy * c.width + sx) * 4;
          if (data[i + 3] < 140) continue;
          const ox = ROBOT.x + x * k;
          const oy = ROBOT.y + y * k;
          const mx = (ox + CRT.cx) / 2;
          const my = (oy + CRT.cy) / 2;
          const swirl = (Math.random() - 0.3) * 90;
          list.push({
            ox, oy,
            cx: mx + swirl,
            cy: my - 20 - Math.random() * 40,
            r: data[i], g: data[i + 1], b: data[i + 2],
            // top of the robot breaks apart first, with some randomness
            delay: (y / c.height) * 0.3 + Math.random() * 0.3,
          });
        }
      }
      particles = list;
      schedule();
    };

    // ---- layout ----------------------------------------------------------
    const measure = () => {
      const stage = r.stage.current;
      const video = r.video.current;
      const sticky = r.sticky.current;
      if (!stage || !video || !sticky) return;
      const prev = stage.style.transform;
      stage.style.transform = 'none';
      video.style.objectPosition = '';
      const vr = video.getBoundingClientRect();
      const sr = sticky.getBoundingClientRect();
      stage.style.transform = prev;
      const cs = getComputedStyle(video);
      const [, py = '50%'] = cs.objectPosition.split(' ');
      const [px0] = cs.objectPosition.split(' ');
      base = {
        vx: vr.left - sr.left,
        vy: vr.top - sr.top,
        vw: vr.width,
        vh: vr.height,
        W: sr.width,
        H: sr.height,
        cover: cs.objectFit === 'cover',
        posX: parseFloat(px0) / 100 || 0,
        posY: parseFloat(py) / 100 || 0.5,
        panFrom: MOBILE_PAN_FROM / 100,
        panTo: MOBILE_PAN_TO / 100,
      };
      if (base.cover && window.matchMedia(STACKED_QUERY).matches) {
        // Phones: the video box is sized so the 4 robots fit the width; centre
        // them horizontally. Portrait tablets: the box is wider than the
        // robots need, so the same rule ends flush right (robots, Roiner and
        // the monitors in frame). Robot + CRT are already on screen either
        // way, so no pan during the dolly.
        const s = Math.max(base.vw / VIDEO_W, base.vh / VIDEO_H);
        const span = ROBOT_BOXES[3].x + ROBOT_BOXES[3].w - ROBOT_BOXES[0].x;
        const left = base.vw / 2 - (ROBOT_BOXES[0].x + span / 2) * s;
        const room = base.vw - VIDEO_W * s;
        const p = room < 0 ? Math.min(1, Math.max(0, left / room)) : 0.5;
        // A box wider than 16:9 crops vertically: keep the robots' heads and
        // take the rest off the floor.
        const roomY = base.vh - VIDEO_H * s;
        const py = roomY < -0.5 ? Math.min(-roomY, HEAD_ROOM * s) / -roomY : 0.5;
        base.panFrom = p;
        base.panTo = p;
        base.posY = py;
        video.style.objectPosition = `${(p * 100).toFixed(2)}% ${(py * 100).toFixed(2)}%`;
      }
      if (base.cover) base.posX = base.panFrom;
    };

    /** Rendered 1280x720 content rect inside the video element. */
    const contentRect = (posX: number) => {
      const s = base.cover
        ? Math.max(base.vw / VIDEO_W, base.vh / VIDEO_H)
        : Math.min(base.vw / VIDEO_W, base.vh / VIDEO_H);
      const cw = VIDEO_W * s;
      const ch = VIDEO_H * s;
      return { s, left: (base.vw - cw) * posX, top: (base.vh - ch) * base.posY, cw, ch };
    };

    // ---- hint bubble placement (never over a robot, the face or the UI) ---
    const placeBubble = (cr: { s: number; left: number; top: number }) => {
      const el = r.bubble?.current;
      if (!el) return;
      const bw = el.offsetWidth;
      const bh = el.offsetHeight;
      const s = cr.s;
      const ox = base.vx + cr.left;
      const oy = base.vy + cr.top;
      type R = { l: number; t: number; r: number; b: number };
      const toS = (b: Box): R => ({ l: ox + b.x * s, t: oy + b.y * s, r: ox + (b.x + b.w) * s, b: oy + (b.y + b.h) * s });
      const obstacles: R[] = [...ROBOT_BOXES, FACE_BOX].map(toS);
      const sticky = r.sticky.current?.getBoundingClientRect();
      const uiBox = (r.ui.current?.firstElementChild as HTMLElement | null)?.getBoundingClientRect();
      if (sticky && uiBox && uiBox.width) {
        obstacles.push({ l: uiBox.left - sticky.left, t: uiBox.top - sticky.top, r: uiBox.right - sticky.left, b: uiBox.bottom - sticky.top });
      }
      const claude = toS(ROBOT_BOXES[0]);
      const headL = { x: ox + CLAUDE_HEAD_LEFT.x * s, y: oy + CLAUDE_HEAD_LEFT.y * s };
      const headT = { x: ox + CLAUDE_HEAD.x * s, y: claude.t };
      const W = base.W;
      const H = base.H;
      const cands = [
        { l: claude.l - 6 - bw, t: headL.y - bh / 2, tail: 'right' },
        { l: claude.l - 6 - bw, t: claude.t - bh * 0.6, tail: 'right' },
        { l: claude.l + (claude.r - claude.l) * 0.25 - bw, t: claude.t - 14 - bh, tail: 'down' },
        { l: headT.x - bw * 0.5, t: claude.t - 14 - bh, tail: 'down' },
        { l: headT.x - bw * 0.85, t: claude.t - 14 - bh, tail: 'down' },
        // right edge tucked just left of the ChatGPT robot
        { l: toS(ROBOT_BOXES[1]).l - 4 - bw, t: claude.t - 14 - bh, tail: 'down' },
      ];
      const overlap = (a: R, b: R) =>
        Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) *
        Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
      let best = cands[0];
      let bestScore = Infinity;
      for (const c of cands) {
        c.l = Math.min(Math.max(8, c.l), W - bw - 8);
        c.t = Math.min(Math.max(8, c.t), H - bh - 8);
        const rect = { l: c.l, t: c.t, r: c.l + bw, b: c.t + bh };
        const score = obstacles.reduce((acc, o) => acc + overlap(rect, o), 0);
        if (score < bestScore) {
          best = c;
          bestScore = score;
        }
        if (score === 0) break;
      }
      el.style.left = `${best.l.toFixed(1)}px`;
      el.style.top = `${best.t.toFixed(1)}px`;
      el.dataset.tail = best.tail;
      // aim the tail at Claude's head
      if (best.tail === 'right') {
        el.style.setProperty('--tail-y', `${Math.min(bh - 10, Math.max(6, headL.y - best.t)).toFixed(1)}px`);
      } else {
        el.style.setProperty('--tail-x', `${Math.min(bw - 12, Math.max(6, headT.x - best.l)).toFixed(1)}px`);
      }
      el.style.visibility = 'visible';
    };

    // ---- per-frame update ------------------------------------------------
    const draw = (d: number, glow: number, s: number) => {
      const canvas = r.canvas.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, VIDEO_W, VIDEO_H);
      if (glow > 0.001) {
        ctx.fillStyle = `rgba(80,255,170,${(glow * 0.35).toFixed(3)})`;
        ctx.fillRect(CRT.x + 4, CRT.y + 4, CRT.w - 8, CRT.h - 8);
      }
      if (d <= 0 || d >= 1) return;
      // keep particles at least one screen pixel big
      const minSize = Math.max(1, Math.ceil(1 / Math.max(s, 0.0001)));
      for (const p of particles) {
        const t = clamp01((d - p.delay) / 0.4);
        if (t >= 1) continue;
        const e = t * t; // accelerate into the screen
        const u = 1 - e;
        const x = u * u * p.ox + 2 * u * e * p.cx + e * e * CRT.cx;
        const y = u * u * p.oy + 2 * u * e * p.cy + e * e * CRT.cy;
        const size = Math.max(minSize, Math.round(3 * (1 - e * 0.7)));
        ctx.globalAlpha = t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1;
        // tint towards CRT phosphor green as the pixel is pulled in
        const m = e * 0.85;
        ctx.fillStyle = `rgb(${Math.round(p.r + (77 - p.r) * m)},${Math.round(p.g + (255 - p.g) * m)},${Math.round(p.b + (176 - p.b) * m)})`;
        ctx.fillRect(Math.round(x), Math.round(y), size, size);
      }
      ctx.globalAlpha = 1;
    };

    const update = () => {
      raf = 0;
      const video = r.video.current;
      if (!video) return;
      const { reduceMotion, canPlay } = optsRef.current;
      const p = clamp01(optsRef.current.getProgress());
      const reversing = optsRef.current.isReversing?.() ?? false;

      // The loop keeps playing through the transition (only the Cursor robot
      // is swapped for the cutout). Safety net: back on the hero, make sure
      // the loop is running.
      if (!reduceMotion && p <= 0.005 && video.paused && canPlay() && video.readyState >= 2) {
        video.play()?.catch(() => {});
      }

      const setOpacity = (el: HTMLElement | null, o: number) => {
        if (!el) return;
        el.style.opacity = o.toFixed(3);
        el.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
      };

      if (reduceMotion) {
        const crr = contentRect(base.posX);
        if (r.frame.current) {
          r.frame.current.style.left = `${crr.left}px`;
          r.frame.current.style.top = `${crr.top}px`;
          r.frame.current.style.width = `${crr.cw}px`;
          r.frame.current.style.height = `${crr.ch}px`;
        }
        placeBubble(crr);
        const f = range(p, 0.25, 0.7);
        const uiFadeRm = reversing ? 0 : f;
        setOpacity(r.ui.current, 1 - uiFadeRm);
        setOpacity(r.crt.current, f);
        if (r.crt.current) r.crt.current.style.pointerEvents = f > 0.6 ? 'auto' : 'none';
        if (r.ui.current) r.ui.current.style.pointerEvents = uiFadeRm > 0.4 ? 'none' : '';
        if (r.typed.current) r.typed.current.textContent = optsRef.current.getCommand();
        setOpacity(r.menu.current, f);
        setOpacity(r.robot.current, p > 0.5 ? 0 : 1);
        if (r.stage.current) r.stage.current.style.transform = 'none';
        return;
      }

      // 1) mobile: pan the cover crop so the robot + CRT are on screen
      const pan = easeInOut(range(p, 0, 0.12));
      const posX = base.cover
        ? base.panFrom + (base.panTo - base.panFrom) * pan
        : base.posX;
      if (base.cover) {
        video.style.objectPosition = `${(posX * 100).toFixed(2)}% ${(base.posY * 100).toFixed(2)}%`;
      }
      const cr = contentRect(posX);
      const frame = r.frame.current;
      if (frame) {
        frame.style.left = `${cr.left}px`;
        frame.style.top = `${cr.top}px`;
        frame.style.width = `${cr.cw}px`;
        frame.style.height = `${cr.ch}px`;
      }

      placeBubble(cr);

      // 2) Cursor robot stops bobbing and eases back to its rest box (where
      // the particles start), 3) dissolves into pixels
      const swapped = p > 0.02;
      const d = range(p, 0.12, 0.45);
      const robot = r.robot.current;
      setOpacity(robot, d <= 0 ? 1 : 0);
      if (robot) {
        if (swapped) {
          if (bobFrom === null) {
            // freeze the CSS bob where it is right now
            bobFrom = new DOMMatrixReadOnly(getComputedStyle(robot).transform).m42;
            // only the name: duration / delay stay as set per robot
            robot.style.animationName = 'none';
          }
          const y = bobFrom * (1 - easeInOut(range(p, 0.02, 0.11)));
          robot.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        } else if (bobFrom !== null) {
          bobFrom = null;
          robot.style.animationName = '';
          robot.style.transform = '';
        }
      }

      // 4) dolly into the CRT screen
      const z = easeInOut(range(p, 0.42, 0.86));
      const sx = base.vx + cr.left + CRT.cx * cr.s;
      const sy = base.vy + cr.top + CRT.cy * cr.s;
      const zoom = Math.max(base.W / (CRT.w * cr.s), base.H / (CRT.h * cr.s)) * 1.12;
      const scale = 1 + (zoom - 1) * z;
      const tx = sx + (base.W / 2 - sx) * z - scale * sx;
      const ty = sy + (base.H / 2 - sy) * z - scale * sy;
      if (r.stage.current) {
        r.stage.current.style.transform =
          z > 0 ? `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})` : 'none';
      }

      const glow = range(p, 0.25, 0.45) * (1 - range(p, 0.6, 0.8));
      draw(d, glow, cr.s * scale);

      const uiFade = reversing ? 0 : range(p, 0.03, 0.2);
      setOpacity(r.ui.current, 1 - uiFade);
      if (r.ui.current) r.ui.current.style.pointerEvents = uiFade > 0.5 ? 'none' : '';
      setOpacity(r.shades.current, reversing ? 1 : 1 - range(p, 0.25, 0.5));

      // 5) CRT terminal reveal + typing
      const c = range(p, 0.72, 0.82);
      setOpacity(r.crt.current, c);
      if (r.crt.current) r.crt.current.style.pointerEvents = c > 0.9 ? 'auto' : 'none';
      const k = range(p, 0.8, 0.93);
      if (r.typed.current) {
        const cmd = optsRef.current.getCommand();
        r.typed.current.textContent = cmd.slice(0, Math.round(k * cmd.length));
      }
      setOpacity(r.menu.current, range(p, 0.94, 0.97));
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    // the animator already runs inside rAF, so render synchronously
    renderRef.current = update;
    const onResize = () => {
      measure();
      schedule();
    };

    measure();
    update();
    window.addEventListener('resize', onResize);
    const video = r.video.current;
    video?.addEventListener('loadedmetadata', onResize);
    const ro = new ResizeObserver(onResize);
    if (r.sticky.current) ro.observe(r.sticky.current);

    return () => {
      cancelAnimationFrame(raf);
        window.removeEventListener('resize', onResize);
      video?.removeEventListener('loadedmetadata', onResize);
      ro.disconnect();
      if (video) video.style.objectPosition = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.reduceMotion]);

  return renderRef;
}
