import { useEffect, useRef, type CSSProperties, type Ref } from 'react';
import { AGENT_SPRITES, flameParts, type AgentId } from './agentSprites';
import { FACE_BOX, ROBOT_SPRITES, boxStyle } from './HeroCrtTransition';

/**
 * The four agent robots floating over the hero scene, animated like the crew
 * in the AI section: a smooth float, now and then a short glance toward
 * Roiner (a small tilt) and an eyelid blink. Hovering a robot makes it hop
 * with a happy "^ ^" face; the agent dispatched for a section does the same. Only transform is animated
 * (theme.css, .hero-robot*); reduced motion keeps them still.
 */

export type RobotId = AgentId;

const FACE_CX = FACE_BOX.x + FACE_BOX.w / 2;

export function HeroRobots({
  cursorRef,
  cheer,
}: {
  /** The Cursor robot's box (the CRT transition freezes and dissolves it). */
  cursorRef: Ref<HTMLDivElement>;
  /** Robot that was just dispatched (n changes on every dispatch). */
  cheer: { id: RobotId; n: number } | null;
}) {
  const actRefs = useRef<Partial<Record<RobotId, HTMLDivElement | null>>>({});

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
        const a = AGENT_SPRITES[r.id];
        const fp = flameParts(a);
        // glance toward Roiner: robots left of his face tilt right, the rest left
        const toward = r.x + r.w / 2 < FACE_CX - 30 ? 'r' : 'l';
        const vars = {
          '--hr-glance': `${7.3 + i * 0.6}s`,
          '--hr-blink': `${4.4 + i * 0.9}s`,
          '--hr-phase': `-${(i * 1.7).toFixed(1)}s`,
        } as CSSProperties;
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
              className="hero-robot-act"
              style={vars}
            >
              <div className={`hero-robot-glance hero-robot-glance--${toward}`}>
                <img src={a.src} alt="" draggable={false} style={fp.clip} />
                {/* Happy "^ ^" face, shown on hover and when dispatched */}
                <img
                  src={a.src.replace('.png', '-happy.png')}
                  alt=""
                  draggable={false}
                  className="hero-robot-happy"
                  style={fp.clip}
                />
                <span className="hero-robot-flame" aria-hidden="true" style={fp.flame} />
                {a.eyes.map(([x0, y0, x1, y1], k) => (
                  <span
                    key={k}
                    className="hero-robot-lid"
                    style={{
                      left: `${(x0 / a.w) * 100}%`,
                      top: `${(y0 / a.h) * 100}%`,
                      width: `${((x1 - x0) / a.w) * 100}%`,
                      height: `${((y1 - y0) / a.h) * 100}%`,
                      background: a.visor,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
