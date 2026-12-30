import { GoogleGenAI } from '@google/genai';

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-helium';

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && !key.startsWith('your-'));
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.startsWith('your-')) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Extracts final assistant text from a Gemini Interactions API response
 * across both SDK v1.x (`outputs`) and SDK v3+ (`output_text` / `steps`).
 */
export function extractInteractionText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const obj = interaction as Record<string, unknown>;

  if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }

  // SDK v3+ steps schema
  if (Array.isArray(obj.steps)) {
    const chunks: string[] = [];
    for (const step of obj.steps) {
      if (!step || typeof step !== 'object') continue;
      const s = step as Record<string, unknown>;
      if (s.type === 'model_output' && Array.isArray(s.content)) {
        for (const item of s.content) {
          if (item && typeof item === 'object') {
            const c = item as Record<string, unknown>;
            if (c.type === 'text' && typeof c.text === 'string') {
              chunks.push(c.text);
            }
          }
        }
      }
    }
    if (chunks.length) return chunks.join('\n').trim();
  }

  // SDK v1.x outputs schema
  if (Array.isArray(obj.outputs)) {
    const chunks: string[] = [];
    for (const item of obj.outputs) {
      if (!item || typeof item !== 'object') continue;
      const c = item as Record<string, unknown>;
      if (c.type === 'text' && typeof c.text === 'string') {
        chunks.push(c.text);
      }
    }
    if (chunks.length) return chunks.join('\n').trim();
  }

  return '';
}

// Lightweight sliding-window rate limiter per client IP (protects server API key)
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  identifier: string,
  maxRequests = 25,
  windowMs = 10 * 60 * 1000
): { allowed: boolean; retryAfterSecs?: number } {
  const now = Date.now();
  const prev = rateBuckets.get(identifier) || [];
  const fresh = prev.filter((ts) => now - ts < windowMs);

  if (fresh.length >= maxRequests) {
    const oldest = fresh[0];
    const retryAfterSecs = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(identifier, fresh);
    return { allowed: false, retryAfterSecs };
  }

  fresh.push(now);
  rateBuckets.set(identifier, fresh);
  return { allowed: true };
}

export function getClientIdentifier(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'local-client';
}
