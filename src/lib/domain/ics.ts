/**
 * ICS (iCalendar) export builder.
 *
 * Generates RFC 5545-compliant iCalendar content from a plan's milestones.
 * Pure function: no I/O. File download is handled by the component.
 *
 * Key requirements:
 * - CRLF line endings throughout
 * - Lines folded at 75 octets
 * - Completed milestones omitted
 * - UIDs stable per milestone id
 */
import type { Plan } from './types';
import { APP_NAME } from '../constants';

const CRLF = '\r\n';
const MAX_LINE_OCTETS = 75;

/**
 * Escapes special characters in iCalendar text values.
 * Per RFC 5545: backslash, semicolon, comma, and newlines must be escaped.
 */
function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Folds a single iCalendar line at 75 octets using CRLF + space continuation.
 * Handles multi-byte (UTF-8) characters correctly — counts bytes, not chars.
 */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(line);
  if (bytes.length <= MAX_LINE_OCTETS) return line;

  const result: string[] = [];
  let offset = 0;

  while (offset < bytes.length) {
    // First chunk: 75 bytes, continuation chunks: 74 bytes (1 byte for the space)
    const chunkSize = offset === 0 ? MAX_LINE_OCTETS : MAX_LINE_OCTETS - 1;
    let end = offset + chunkSize;

    // Don't split a multi-byte sequence
    while (end < bytes.length && (bytes[end] ?? 0) >= 0x80 && (bytes[end] ?? 0) <= 0xbf) {
      end--;
    }

    // Decode this chunk back to a string
    const chunk = new TextDecoder().decode(bytes.slice(offset, end));
    result.push(chunk);
    offset = end;
  }

  return result.join(CRLF + ' ');
}

/**
 * Formats a UTC timestamp as iCalendar DTSTAMP: YYYYMMDDTHHmmssZ
 */
function formatDtstamp(now: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return (
    `${now.getUTCFullYear()}` +
    `${pad(now.getUTCMonth() + 1)}` +
    `${pad(now.getUTCDate())}` +
    `T${pad(now.getUTCHours())}` +
    `${pad(now.getUTCMinutes())}` +
    `${pad(now.getUTCSeconds())}Z`
  );
}

/**
 * Formats a date-only string as iCalendar DATE value: YYYYMMDD
 */
function formatDate(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

/**
 * Builds a complete RFC 5545 iCalendar string from the plan's milestones.
 * Completed milestones are omitted.
 *
 * @param plan - The plan to export
 * @param now - Current timestamp (injected for testability)
 * @returns RFC 5545 iCalendar string with CRLF line endings
 */
export function buildIcs(plan: Plan, now: Date): string {
  const dtstamp = formatDtstamp(now);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Jashn//${APP_NAME} Event Planner//EN`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const activeMilestones = plan.timeline.filter((m) => !m.done);

  for (const milestone of activeMilestones) {
    const summary = escapeIcsText(milestone.title);
    const uid = `${milestone.id}@jashn.app`;

    lines.push('BEGIN:VEVENT');
    lines.push(foldLine(`UID:${uid}`));
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART;VALUE=DATE:${formatDate(milestone.dueDate)}`);
    lines.push(foldLine(`SUMMARY:${summary}`));

    if (milestone.phase) {
      lines.push(foldLine(`CATEGORIES:${escapeIcsText(milestone.phase.toUpperCase())}`));
    }

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  lines.push(''); // trailing CRLF

  return lines.map(foldLine).join(CRLF);
}
