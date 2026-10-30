/**
 * Per-request unique ID generator.
 * Uses crypto.randomUUID when available (Node 19+), falls back to a timestamp+random combo.
 */

/** Generates a short request ID for logging and X-Request-Id headers. */
export function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}
