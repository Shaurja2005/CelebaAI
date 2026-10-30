/** Application-wide constants. All UI copy should use these. */

/** The application name used in titles, labels and meta. */
export const APP_NAME = 'Jashn' as const;

/** The localStorage key for the single active plan. */
export const PLAN_STORAGE_KEY = 'jashn.plan.v1' as const;

/** Current schema version for the Plan object. */
export const PLAN_SCHEMA_VERSION = 1 as const;

/** Maximum size (bytes) accepted when loading a plan from localStorage or file import. */
export const PLAN_MAX_BYTES = 1_000_000 as const;

/** LLM timeout in milliseconds. */
export const AI_TIMEOUT_MS = 15_000 as const;

/** Maximum number of conversation history turns sent to the assistant. */
export const ASSISTANT_MAX_HISTORY = 10 as const;

/** Maximum length of a single history turn (chars). */
export const ASSISTANT_TURN_MAX_CHARS = 1_000 as const;

/** LRU cache: maximum entries cached. */
export const AI_CACHE_MAX_SIZE = 100 as const;

/** LRU cache: TTL in milliseconds (10 minutes). */
export const AI_CACHE_TTL_MS = 600_000;

/** Rate limit: default max requests per minute per client key on AI routes. */
export const RATE_LIMIT_DEFAULT_PER_MIN = 20 as const;

/** Rate limit: maximum distinct client keys tracked in memory. */
export const RATE_LIMIT_MAX_KEYS = 10_000 as const;

/** Canary token embedded in system prompts. If present in output → discard. */
export const PROMPT_CANARY = 'JASHN-CANARY-7f3a' as const;

/** Maximum body size for /api/ideas (bytes). */
export const IDEAS_BODY_MAX_BYTES = 8_192 as const;

/** Maximum body size for /api/assist (bytes). */
export const ASSIST_BODY_MAX_BYTES = 16_384 as const;

/** Token cap for ideas generation. */
export const IDEAS_MAX_OUTPUT_TOKENS = 2_000 as const;

/** Token cap for assistant replies. */
export const ASSIST_MAX_OUTPUT_TOKENS = 700 as const;

/** Temperature for ideas (creative). */
export const IDEAS_TEMPERATURE = 0.9 as const;

/** Temperature for assistant (factual). */
export const ASSIST_TEMPERATURE = 0.5 as const;

/** Minimum contingency percentage of total budget (integer). */
export const CONTINGENCY_MIN_PERCENT = 5 as const;
