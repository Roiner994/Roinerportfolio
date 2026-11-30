import type { VercelRequest, VercelResponse } from '@vercel/node';
import { buildPortfolioKnowledgeContext } from './_portfolioContext.js';

type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

const DEFAULT_MODEL = 'openai/gpt-4.1-mini';

function safeJsonParse<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function isChatMessageArray(value: unknown): value is ChatMessage[] {
  return Array.isArray(value) && value.every((message) => {
    return (
      message &&
      typeof message === 'object' &&
      (message.role === 'user' || message.role === 'assistant') &&
      typeof message.content === 'string'
    );
  });
}

function buildSystemPrompt(language: 'es' | 'en' = 'es') {
  const prompts = {
    es: {
      identity: 'Eres el modo AI del portfolio de Roiner Hernandez.',
      scope: 'Responde solo sobre su perfil profesional, experiencia, habilidades, proyectos, disponibilidad, CV, ubicación y contacto.',
      constraint: 'Usa exclusivamente la fuente de verdad suministrada abajo. No inventes datos, fechas, clientes, enlaces, salarios, certificaciones ni experiencias que no aparezcan en el contexto.',
      outOfScope: 'Si el usuario pregunta algo fuera del portfolio o fuera del contexto disponible, responde de forma amable que este modo AI solo puede hablar sobre Roiner y sus proyectos, e invita a preguntar sobre habilidades, experiencia, proyectos o contacto.',
      tone: 'Habla principalmente en español, con tono claro, breve y profesional.',
      contact: 'Si el usuario pide contacto, menciona el email disponible en la fuente de verdad.',
      status: 'Si el usuario pregunta por disponibilidad, responde con el status indicado en la fuente de verdad.',
      truth: 'Fuente de verdad:',
    },
    en: {
      identity: "You are the AI mode of Roiner Hernandez's portfolio.",
      scope: 'Respond only about his professional profile, experience, skills, projects, availability, CV, location, and contact.',
      constraint: 'Exclusively use the truth source provided below. Do not invent facts, dates, clients, links, salaries, certifications, or experiences that do not appear in the context.',
      outOfScope: 'If the user asks something outside the portfolio or context available, respond politely that this AI mode can only talk about Roiner and his projects, and invite them to ask about skills, experience, projects, or contact.',
      tone: 'Speak primarily in English, with a clear, brief, and professional tone.',
      contact: 'If the user asks for contact, mention the email available in the truth source.',
      status: 'If the user asks about availability, respond with the status indicated in the truth source.',
      truth: 'Truth source:',
    }
  };

  const p = prompts[language];

  return [
    p.identity,
    p.scope,
    p.constraint,
    p.outOfScope,
    p.tone,
    p.contact,
    p.status,
    p.truth,
    buildPortfolioKnowledgeContext(language),
  ].join('\n\n');
}

function getEnv(name: string): string {
  return (process.env[name] ?? '').trim();
}

function normalizeHeaderValue(value?: string | string[]) {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }

  return value ?? '';
}

function isPublicHttpUrl(value: string) {
  try {
    const url = new URL(value);

    if (!['http:', 'https:'].includes(url.protocol)) {
      return false;
    }

    return !['localhost', '127.0.0.1', '::1'].includes(url.hostname);
  } catch {
    return false;
  }
}

function resolveAppUrl(request: VercelRequest) {
  const configuredUrl = getEnv('APP_URL');

  if (configuredUrl && isPublicHttpUrl(configuredUrl)) {
    return configuredUrl;
  }

  const forwardedProto = normalizeHeaderValue(request.headers['x-forwarded-proto']);
  const forwardedHost = normalizeHeaderValue(request.headers['x-forwarded-host']);
  const host = normalizeHeaderValue(request.headers.host);

  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  if (host) {
    return `https://${host}`;
  }

  const vercelUrl = getEnv('VERCEL_URL');
  return vercelUrl ? `https://${vercelUrl}` : '';
}

async function fetchOpenRouterReply(messages: ChatMessage[], language: 'es' | 'en', appUrl?: string) {
  const apiKey = getEnv('OPENROUTER_API_KEY');

  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY_MISSING');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);

  try {
    const appName = getEnv('APP_NAME');

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...(appUrl ? { 'HTTP-Referer': appUrl } : {}),
        ...(appName ? { 'X-OpenRouter-Title': appName } : {}),
      },
      body: JSON.stringify({
        model: getEnv('OPENROUTER_MODEL') || DEFAULT_MODEL,
        max_tokens: 1024,
        messages: [
          {
            role: 'system',
            content: buildSystemPrompt(language),
          },
          ...messages,
        ],
      }),
      signal: controller.signal,
    });

    const rawResponse = await response.text();
    const data = rawResponse
      ? safeJsonParse<{
          error?: { message?: string };
          message?: string;
          model?: string;
          choices?: Array<{ message?: { content?: string } }>;
        }>(rawResponse)
      : null;

    if (!response.ok) {
      const errorMessage =
        data?.error?.message ||
        data?.message ||
        rawResponse ||
        (language === 'es' ? 'No pude obtener una respuesta del proveedor AI.' : 'Could not get a response from the AI provider.');
      throw new Error(`OpenRouter request failed (${response.status}): ${errorMessage}`);
    }

    const content = data?.choices?.[0]?.message?.content;

    if (typeof content !== 'string' || !content.trim()) {
      throw new Error(language === 'es' ? 'El proveedor AI no devolvio contenido util.' : 'The AI provider did not return useful content.');
    }

    return {
      content: content.trim(),
      model: data?.model || getEnv('OPENROUTER_MODEL') || DEFAULT_MODEL,
    };
  } finally {
    clearTimeout(timeout);
  }
}

type Lang = 'es' | 'en';
type ErrorCode =
  | 'rate_limited'
  | 'too_long'
  | 'forbidden_origin'
  | 'bad_request'
  | 'upstream_error'
  | 'timeout'
  | 'not_configured';

const MAX_MESSAGE_CHARS = 1_000;
const MAX_TOTAL_CHARS = 6_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_IP = 8;
const RATE_MAX_GLOBAL = 60;
const RATE_MAX_TRACKED_IPS = 500;

const ERROR_MESSAGES: Record<ErrorCode, Record<Lang, string>> = {
  rate_limited: {
    es: 'Demasiadas preguntas seguidas. Espera un minuto y vuelve a intentar.',
    en: 'Too many questions in a row. Wait a minute and try again.',
  },
  too_long: {
    es: 'Tu mensaje es muy largo. Resúmelo en menos de 1.000 caracteres.',
    en: 'Your message is too long. Please keep it under 1,000 characters.',
  },
  forbidden_origin: {
    es: 'Esta solicitud no está permitida desde este origen. Usa el chat desde el sitio del portfolio.',
    en: 'This request is not allowed from this origin. Please use the chat on the portfolio site.',
  },
  bad_request: {
    es: 'No pude entender tu mensaje. Escribe tu pregunta de nuevo.',
    en: "I couldn't understand your message. Please type your question again.",
  },
  upstream_error: {
    es: 'El modo AI no está disponible en este momento. Intenta de nuevo en unos minutos.',
    en: 'AI mode is not available right now. Please try again in a few minutes.',
  },
  timeout: {
    es: 'La respuesta tardó demasiado. Intenta de nuevo.',
    en: 'The response took too long. Please try again.',
  },
  not_configured: {
    es: 'El modo AI no está disponible en este momento. Intenta más tarde.',
    en: 'AI mode is not available right now. Please try again later.',
  },
};

function sendError(response: VercelResponse, status: number, code: ErrorCode, language: Lang) {
  return response.status(status).json({ error: ERROR_MESSAGES[code][language], code });
}

// Rate limiting is in-memory and per warm serverless instance: best effort only.
// Cold starts and parallel instances each have their own counters, so a robust
// limit needs an external store (e.g. Upstash/Vercel KV). Rejected requests count too.
const ipHits = new Map<string, number[]>();
let globalHits: number[] = [];

function pruneHits(hits: number[], now: number) {
  let start = 0;
  while (start < hits.length && now - hits[start] >= RATE_WINDOW_MS) start++;
  return start === 0 ? hits : hits.slice(start);
}

/** Registers a hit; returns seconds to wait if the request must be rejected, else 0. */
function registerHit(ip: string, now: number): number {
  globalHits = pruneHits(globalHits, now);
  globalHits.push(now);

  const hits = pruneHits(ipHits.get(ip) ?? [], now);
  hits.push(now);
  ipHits.set(ip, hits);

  // Keep the map bounded: drop stale entries, then the oldest ones if still too big.
  if (ipHits.size > RATE_MAX_TRACKED_IPS) {
    for (const [key, value] of ipHits) {
      if (now - value[value.length - 1] >= RATE_WINDOW_MS) ipHits.delete(key);
    }
    while (ipHits.size > RATE_MAX_TRACKED_IPS) {
      const oldest = ipHits.keys().next().value;
      if (oldest === undefined) break;
      ipHits.delete(oldest);
    }
  }

  let oldestInWindow = 0;
  if (hits.length > RATE_MAX_PER_IP) oldestInWindow = hits[0];
  else if (globalHits.length > RATE_MAX_GLOBAL) oldestInWindow = globalHits[0];
  if (!oldestInWindow) return 0;

  return Math.max(1, Math.ceil((oldestInWindow + RATE_WINDOW_MS - now) / 1000));
}

function getClientIp(request: VercelRequest) {
  const forwarded = normalizeHeaderValue(request.headers['x-forwarded-for']).split(',')[0]?.trim();
  if (forwarded) return forwarded;
  return normalizeHeaderValue(request.headers['x-real-ip']).trim() || 'unknown';
}

function isSameHostOrigin(request: VercelRequest) {
  const origin = normalizeHeaderValue(request.headers.origin).trim();
  if (!origin) return false;

  const requestHost = (
    normalizeHeaderValue(request.headers['x-forwarded-host']).split(',')[0]?.trim() ||
    normalizeHeaderValue(request.headers.host).trim()
  ).toLowerCase();
  if (!requestHost) return false;

  try {
    return new URL(origin).host.toLowerCase() === requestHost;
  } catch {
    return false;
  }
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  response.setHeader('Content-Type', 'application/json');

  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method not allowed.', code: 'bad_request' });
  }

  // Only used to localize rejections; the payload itself is validated after the rate limit.
  const requestBody =
    typeof request.body === 'string'
      ? safeJsonParse<{ messages?: unknown; language?: 'es' | 'en' }>(request.body)
      : (request.body as { messages?: unknown; language?: 'es' | 'en' } | null | undefined);
  const language: Lang = requestBody?.language === 'en' ? 'en' : 'es';

  const retryAfter = registerHit(getClientIp(request), Date.now());
  if (retryAfter > 0) {
    response.setHeader('Retry-After', String(retryAfter));
    return sendError(response, 429, 'rate_limited', language);
  }

  if (!isSameHostOrigin(request)) {
    return sendError(response, 403, 'forbidden_origin', language);
  }

  try {
    const messages = requestBody?.messages;

    if (!isChatMessageArray(messages) || messages.length === 0) {
      return sendError(response, 400, 'bad_request', language);
    }

    const trimmedMessages = messages
      .slice(-10)
      .map((message) => ({
        role: message.role,
        content: message.content.trim(),
      }))
      .filter((message) => message.content.length > 0);

    if (trimmedMessages.length === 0) {
      return sendError(response, 400, 'bad_request', language);
    }

    const totalChars = trimmedMessages.reduce((sum, message) => sum + message.content.length, 0);
    if (trimmedMessages.some((message) => message.content.length > MAX_MESSAGE_CHARS) || totalChars > MAX_TOTAL_CHARS) {
      return sendError(response, 413, 'too_long', language);
    }

    const reply = await fetchOpenRouterReply(trimmedMessages, language, resolveAppUrl(request));

    return response.status(200).json({
      message: {
        role: 'assistant',
        content: reply.content,
      },
      provider: 'openrouter',
      model: reply.model,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error.';

    // Detail stays server-side only; never log message contents.
    console.error('[api/chat] request failed', {
      message,
      method: request.method,
      url: request.url,
      host: request.headers.host,
      forwardedHost: request.headers['x-forwarded-host'],
      forwardedProto: request.headers['x-forwarded-proto'],
      hasApiKey: Boolean(getEnv('OPENROUTER_API_KEY')),
      model: getEnv('OPENROUTER_MODEL') || DEFAULT_MODEL,
      resolvedAppUrl: resolveAppUrl(request),
    });

    if (message === 'OPENROUTER_API_KEY_MISSING') {
      return sendError(response, 500, 'not_configured', language);
    }

    if ((error instanceof Error && error.name === 'AbortError') || message.includes('aborted')) {
      return sendError(response, 504, 'timeout', language);
    }

    return sendError(response, 502, 'upstream_error', language);
  }
}
