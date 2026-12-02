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
};

export const AGENT_SPRITES: Record<AgentId, AgentSprite> = {
  gemini: {
    src: '/hero/agents/gemini.png', w: 199, h: 296,
    eyes: [[71, 60, 89, 85], [113, 60, 131, 85]], visor: '#172731',
  },
  claude: {
    src: '/hero/agents/claude.png', w: 201, h: 296,
    eyes: [[78, 58, 96, 84], [118, 58, 135, 84]], visor: '#062819',
  },
  chatgpt: {
    src: '/hero/agents/chatgpt.png', w: 191, h: 296,
    eyes: [[78, 58, 96, 84], [119, 58, 136, 84]], visor: '#01301f',
  },
  cursor: {
    src: '/hero/agents/cursor.png', w: 193, h: 296,
    eyes: [[64, 58, 82, 86], [106, 58, 125, 86]], visor: '#01251a',
  },
};
