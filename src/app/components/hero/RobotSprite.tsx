import type { CSSProperties, Ref } from 'react';
import { AGENT_SPRITES, flameParts, type AgentId } from './agentSprites';

/** "/hero/agents/claude.png" -> "claude" */
export const spriteId = (src: string) =>
  src.split('/').pop()!.replace('.png', '') as AgentId;

/**
 * A still agent robot sprite (no glance or blink) with its jet flame
 * flickering, for the small robots outside the hero. `className` / `style`
 * size and animate the box; the sprite is fitted to its height.
 */
export function RobotSprite({
  id,
  alt = '',
  className = '',
  style,
  index = 0,
  imgRef,
}: {
  id: AgentId;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  /** Staggers the flicker between siblings. */
  index?: number;
  imgRef?: Ref<HTMLImageElement>;
}) {
  const a = AGENT_SPRITES[id];
  const fp = flameParts(a);
  return (
    <span
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ '--hr-phase': `-${(index * 0.13).toFixed(2)}s`, ...style } as CSSProperties}
    >
      <span className="relative isolate block h-full" style={{ aspectRatio: `${a.w} / ${a.h}` }}>
        <img
          ref={imgRef}
          src={a.src}
          alt={alt}
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full"
          style={{ imageRendering: 'pixelated', ...fp.clip }}
        />
        <span className="hero-robot-flame" aria-hidden="true" style={fp.flame} />
      </span>
    </span>
  );
}
