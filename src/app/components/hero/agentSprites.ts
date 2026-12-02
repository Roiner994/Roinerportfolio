/**
 * The four agent robot sprites (public/hero/agents/<id>.png), shared by the
 * hero scene and the AI section: size, eye boxes (x0, y0, x1, y1 in sprite
 * px, where the blink lids go) and the visor colour the lids are painted in.
 */
export type AgentId = 'claude' | 'chatgpt' | 'gemini' | 'cursor';
export type Eye = readonly [number, number, number, number];
export type AgentSprite = {
  src: string;
  w: number;
  h: number;
  eyes: readonly [Eye, Eye];
  visor: string;
  /** Sprite row where the jet flame starts (it flickers below this row). */
  flameTop: number;
};

export const AGENT_SPRITES: Record<AgentId, AgentSprite> = {
  gemini: {
    src: '/hero/agents/gemini.png', w: 199, h: 296,
    eyes: [[71, 60, 89, 85], [113, 60, 131, 85]], visor: '#172731', flameTop: 210,
  },
  claude: {
    src: '/hero/agents/claude.png', w: 201, h: 296,
    eyes: [[78, 58, 96, 84], [118, 58, 135, 84]], visor: '#062819', flameTop: 212,
  },
  chatgpt: {
    src: '/hero/agents/chatgpt.png', w: 191, h: 296,
    eyes: [[78, 58, 96, 84], [119, 58, 136, 84]], visor: '#01301f', flameTop: 212,
  },
  cursor: {
    src: '/hero/agents/cursor.png', w: 193, h: 296,
    eyes: [[64, 58, 82, 86], [106, 58, 125, 86]], visor: '#01251a', flameTop: 211,
  },
};

/**
 * Hides the sprite's still flame (clip on the base images) and draws it again
 * as a flickering jet, so the robots look like they are flying.
 */
export function flameParts(a: AgentSprite) {
  const below = a.h - a.flameTop;
  return {
    clip: { clipPath: `inset(0 0 ${((below / a.h) * 100).toFixed(2)}% 0)` },
    flame: {
      top: `${((a.flameTop / a.h) * 100).toFixed(2)}%`,
      backgroundImage: `url(${a.src})`,
      backgroundSize: `100% ${((a.h / below) * 100).toFixed(2)}%`,
    },
  };
}
