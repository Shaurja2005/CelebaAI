/**
 * Structured JSON logger for server-side request logging.
 * Logs one JSON line per event. Never logs request bodies, free text, or headers.
 */
import { getEnv } from './env';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  ts: string;
  level: LogLevel;
  requestId?: string;
  route?: string;
  status?: number;
  latencyMs?: number;
  aiOutcome?: 'success' | 'fallback' | 'error' | 'cached';
  message?: string;
}

const LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/**
 * Logs a structured JSON line to stdout.
 * Filters by configured LOG_LEVEL.
 */
export function log(level: LogLevel, entry: Omit<LogEntry, 'ts' | 'level'>): void {
  let minLevel: LogLevel;
  try {
    minLevel = getEnv().LOG_LEVEL;
  } catch {
    minLevel = 'info';
  }
  if ((LEVELS[level] ?? 0) < (LEVELS[minLevel] ?? 1)) return;

  const line: LogEntry = {
    ts: new Date().toISOString(),
    level,
    ...entry,
  };
  process.stdout.write(JSON.stringify(line) + '\n');
}
