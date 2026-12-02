import { useEffect, useRef, type Ref } from 'react';
import { ROBOT_SPRITES, boxStyle, type RobotSprite } from './HeroCrtTransition';

/**
 * The four agent robots floating over the hero scene. Each one plays a
 * 4-frame pixel-art idle loop (public/hero/agents/<id>-hero-strip.png: arm
 * gesture, held object flickering, a head tilt with a happy "^ ^" blink,
 * flame changes) on top of its own float and character tic:
 *   Claude  - the thinker: now and then tilts its head, as if pondering.
 *   ChatGPT - the eager one: little double hops.
 *   Gemini  - the sparkly one: a quick twirl.
 *   Cursor  - the busy one: short bursts of jitter, as if typing.
 * Hovering a robot makes it hop with a happy face; the agent dispatched for a
 * section does the same. All motion is CSS (theme.css, .hero-robot*);
 * reduced motion shows the first frame, still.
 */

export type RobotId = RobotSprite['id'];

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
      {ROBOT_SPRITES.map((r, i) => (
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
            className={`hero-robot-act hero-robot-act--${r.id}`}
          >
            <div
              className="hero-robot-frames"
              style={{
                backgroundImage: `url(${r.strip})`,
                animationDuration: `${3.9 + i * 0.45}s`,
                animationDelay: `-${(i * 1.3).toFixed(1)}s`,
              }}
            />
          </div>
        </div>
      ))}
    </>
  );
}
