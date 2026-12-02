import { useEffect, useRef, type Ref } from 'react';
import { FACE_BOX, ROBOT_SPRITES, boxStyle, type RobotSprite } from './HeroCrtTransition';

/**
 * The four agent robots floating over the hero scene, each with its own
 * character:
 *   Claude  - the thinker: now and then tilts its head, as if pondering.
 *   ChatGPT - the eager one: little double hops.
 *   Gemini  - the sparkly one: a quick twirl, sparkles twinkling around it.
 *   Cursor  - the busy one: short bursts of jitter, as if typing.
 * Shared life: jetpack flames flicker, eyes blink (happy "^ ^"), eyes follow
 * the mouse, look at Roiner when idle, glance at each other, look at the
 * terminal while you type, a robot hops when hovered and the agent dispatched
 * for a section cheers.
 *
 * Eyes are pre-drawn frames (public/hero/agents/<id>-look-{l,r,d}.png) shown
 * by data-eyes on the robot; all motion is CSS transform / opacity
 * (theme.css, .hero-robot*). Reduced motion keeps only the eye frames.
 */

export type Gaze = 'c' | 'l' | 'r' | 'd';
export type RobotId = RobotSprite['id'];

const FACE_CX = FACE_BOX.x + FACE_BOX.w / 2;
/** Where each robot looks when nothing else is going on: at Roiner. */
const IDLE_GAZE: Record<RobotId, Gaze> = Object.fromEntries(
  ROBOT_SPRITES.map((r) => {
    const dx = FACE_CX - (r.x + r.w / 2);
    return [r.id, Math.abs(dx) < 60 ? 'd' : dx > 0 ? 'r' : 'l'];
  }),
) as Record<RobotId, Gaze>;
const GAZES: Gaze[] = ['c', 'l', 'r', 'd'];
/** Stacked layouts (phones, portrait tablets): the terminal sits below. */
const STACKED_QUERY =
  '(max-width: 767.98px), (max-width: 1023.98px) and (orientation: portrait)';

export function HeroRobots({
  cursorRef,
  paused,
  typed,
  cheer,
}: {
  /** The Cursor robot's box (the CRT transition freezes and dissolves it). */
  cursorRef: Ref<HTMLDivElement>;
  /** A section is open: the robots are off screen, stop the eye logic. */
  paused: boolean;
  /** Text in the hero terminal input (changes on every keystroke). */
  typed: string;
  /** Robot that was just dispatched (n changes on every dispatch). */
  cheer: { id: RobotId; n: number } | null;
}) {
  const actRefs = useRef<Partial<Record<RobotId, HTMLDivElement | null>>>({});
  const typingUntil = useRef(0);

  // ---- eyes: follow the mouse, look at Roiner, glance around ------------
  useEffect(() => {
    if (paused) return;
    const fine = window.matchMedia('(pointer: fine)').matches;
    let pointer: { x: number; y: number; t: number } | null = null;
    let raf = 0;
    const glance: Partial<Record<RobotId, { g: Gaze; until: number }>> = {};

    const set = (id: RobotId, g: Gaze) => {
      const el = actRefs.current[id];
      if (el && el.dataset.eyes !== g) el.dataset.eyes = g;
    };
    const update = () => {
      raf = 0;
      const now = performance.now();
      const typing = now < typingUntil.current;
      const stacked = window.matchMedia(STACKED_QUERY).matches;
      for (const r of ROBOT_SPRITES) {
        const el = actRefs.current[r.id];
        if (!el) continue;
        if (typing) {
          set(r.id, stacked ? 'd' : 'l');
          continue;
        }
        if (pointer && now - pointer.t < 3000) {
          const b = el.getBoundingClientRect();
          const dx = pointer.x - (b.left + b.width / 2);
          const dy = pointer.y - (b.top + b.height * 0.25);
          if (Math.hypot(dx, dy) < b.width * 0.45) set(r.id, 'c');
          else if (Math.abs(dx) > Math.abs(dy) * 0.6) set(r.id, dx < 0 ? 'l' : 'r');
          else set(r.id, dy > 0 ? 'd' : 'c');
          continue;
        }
        const gl = glance[r.id];
        set(r.id, gl && now < gl.until ? gl.g : IDLE_GAZE[r.id]);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer = { x: e.clientX, y: e.clientY, t: performance.now() };
      schedule();
    };
    // idle life: every so often one robot glances somewhere else for a moment
    const tick = window.setInterval(() => {
      const now = performance.now();
      if (Math.random() < 0.45) {
        const r = ROBOT_SPRITES[Math.floor(Math.random() * ROBOT_SPRITES.length)];
        const g = GAZES[Math.floor(Math.random() * GAZES.length)];
        glance[r.id] = { g, until: now + 900 + Math.random() * 900 };
      }
      schedule();
    }, 1400);
    if (fine) window.addEventListener('pointermove', onMove, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(tick);
      window.removeEventListener('pointermove', onMove);
    };
  }, [paused]);

  // ---- look at the terminal while typing ---------------------------------
  useEffect(() => {
    if (!typed) return;
    typingUntil.current = performance.now() + 1500;
    const stacked = window.matchMedia(STACKED_QUERY).matches;
    for (const r of ROBOT_SPRITES) {
      const el = actRefs.current[r.id];
      if (el) el.dataset.eyes = stacked ? 'd' : 'l';
    }
  }, [typed]);

  // ---- the dispatched agent cheers ---------------------------------------
  useEffect(() => {
    if (!cheer) return;
    const el = actRefs.current[cheer.id];
    if (!el) return;
    el.classList.remove('is-cheer');
    void el.offsetWidth; // restart the animation
    el.classList.add('is-cheer');
    const t = window.setTimeout(() => el.classList.remove('is-cheer'), 900);
    return () => window.clearTimeout(t);
  }, [cheer]);

  return (
    <>
      {ROBOT_SPRITES.map((r, i) => {
        const frame = (suffix: string) => r.src.replace('.png', `${suffix}.png`);
        return (
          <div
            key={r.id}
            ref={r.id === 'cursor' ? cursorRef : undefined}
            data-hero-robot={r.id}
            className="hero-robot absolute"
            style={{
              ...boxStyle(r),
              animationDuration: `${r.bob}s`,
              animationDelay: `-${r.phase}s`,
            }}
          >
            <div
              ref={(el) => {
                actRefs.current[r.id] = el;
              }}
              data-eyes={IDLE_GAZE[r.id]}
              className={`hero-robot-act hero-robot-act--${r.id}`}
            >
              <div className="hero-robot-body">
                <img src={r.src} alt="" draggable={false} />
                {(['l', 'r', 'd'] as const).map((g) => (
                  <img
                    key={g}
                    src={frame(`-look-${g}`)}
                    alt=""
                    draggable={false}
                    className="hero-robot-look"
                    data-look={g}
                  />
                ))}
                {/* Happy-eyes blink frame, flashed on briefly by CSS */}
                <img
                  src={frame('-blink')}
                  alt=""
                  draggable={false}
                  className="hero-robot-blink"
                  style={{
                    animationDuration: `${4.8 + i * 0.7}s`,
                    animationDelay: `-${(i * 1.9).toFixed(1)}s`,
                  }}
                />
              </div>
              <img
                src={r.src}
                alt=""
                draggable={false}
                className="hero-robot-flame"
                style={{ animationDuration: `${0.3 + i * 0.05}s` }}
              />
              {r.id === 'gemini' &&
                [
                  { left: '2%', top: '20%', d: 0 },
                  { left: '88%', top: '6%', d: 0.7 },
                  { left: '94%', top: '48%', d: 1.3 },
                ].map((s, k) => (
                  <span
                    key={k}
                    className="hero-spark"
                    style={{ left: s.left, top: s.top, animationDelay: `${s.d}s` }}
                  />
                ))}
            </div>
          </div>
        );
      })}
    </>
  );
}
