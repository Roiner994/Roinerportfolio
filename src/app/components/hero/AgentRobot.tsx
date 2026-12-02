import type { CSSProperties } from 'react';
import { AGENT_SPRITES, flameParts, type AgentId } from './agentSprites';

/**
 * One agent robot sprite with the hero's life: a short glance (small tilt)
 * now and then, an eyelid blink, and the happy "^ ^" face that a parent
 * shows on hover (theme.css, .hero-robot-glance / -lid / -happy). The float
 * stays with the caller (its own class on `className`).
 */
export function AgentRobot({
  id,
  alt,
  className = '',
  style,
  index = 0,
  glance = 'r',
}: {
  id: AgentId;
  alt: string;
  /** Size + float classes for the sprite box. */
  className?: string;
  style?: CSSProperties;
  /** Staggers the glance and blink between siblings. */
  index?: number;
  glance?: 'l' | 'r';
}) {
  const a = AGENT_SPRITES[id];
  const fp = flameParts(a);
  const vars = {
    '--hr-glance': `${7.3 + index * 0.6}s`,
    '--hr-blink': `${4.4 + index * 0.9}s`,
    '--hr-phase': `-${(index * 1.7).toFixed(1)}s`,
    aspectRatio: `${a.w} / ${a.h}`,
    ...style,
  } as CSSProperties;
  return (
    <div className={`relative ${className}`} style={vars}>
      <div className={`hero-robot-glance hero-robot-glance--${glance}`}>
        <img src={a.src} alt={alt} decoding="async" draggable={false} style={fp.clip} />
        <img
          src={a.src.replace('.png', '-happy.png')}
          alt=""
          aria-hidden="true"
          decoding="async"
          draggable={false}
          className="hero-robot-happy"
          style={fp.clip}
        />
        <span className="hero-robot-flame" aria-hidden="true" style={fp.flame} />
        {a.eyes.map(([x0, y0, x1, y1], k) => (
          <span
            key={k}
            aria-hidden="true"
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
  );
}
