/**
 * Server-only environment configuration.
 * Validated at startup with zod — fails fast on misconfiguration.
 * GEMINI_API_KEY is never returned to clients or logged.
 */
import { z } from 'zod';

const EnvSchema = z.object({
    GEMINI_API_KEY: z.string().optional(),
    GEMINI_MODEL: z.string().default('gemini-2.0-flash'),
    AI_ENABLED: z
      .string()
      .default('true')
      .transform((v) => v.toLowerCase() !== 'false'),
    RATE_LIMIT_PER_MIN: z
      .string()
      .default('20')
      .transform((v) => parseInt(v, 10))
      .pipe(z.number().int().positive()),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  });

export type Env = z.infer<typeof EnvSchema>;

let _env: Env | null = null;

/**
 * Returns parsed and validated server environment variables.
 * Throws on first call if required variables are missing or invalid.
 * Cached after first call.
 */
export function getEnv(): Env {
  if (_env) return _env;
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(
      `Invalid server environment: ${result.error.issues.map((i) => i.message).join('; ')}`,
    );
  }
  _env = result.data;
  return _env;
}

/** Returns true if AI is configured and enabled. */
export function isAiConfigured(): boolean {
  const env = getEnv();
  return env.AI_ENABLED && !!env.GEMINI_API_KEY;
}

/** Resets the cached env (for testing only). */
export function _resetEnvCache(): void {
  _env = null;
}
