/**
 * NOAA alert messages to short headlines. ALERT and SUMMARY messages report what happened
 * (observed); WATCH and WARNING messages are official forecasts.
 */
import type { FactKind } from '../contracts/provenance.js';

export interface AlertHeadline {
  readonly code: string;
  readonly title: string;
  readonly kind: FactKind;
  readonly issued: string;
}

const HEADLINE = /^(CONTINUED ALERT|ALERT|WARNING|WATCH|SUMMARY|EXTENDED WARNING|CANCEL \w+):\s*(.+)$/mu;
const CODE = /Space Weather Message Code:\s*(\w+)/u;

/** The headline line of one message, or null when it has none. O(n) in the message length. */
export function headlineOf(message: string, issued: string): AlertHeadline | null {
  const line = HEADLINE.exec(message.replace(/\r/gu, ''));
  if (line?.[1] === undefined || line[2] === undefined) return null;
  const type = line[1];
  const title = line[2].trim();
  const forecast = type.includes('WARNING') || type.includes('WATCH');
  return {
    code: CODE.exec(message)?.[1] ?? 'SWPC',
    title: `${type}: ${title}`,
    kind: forecast ? 'official-forecast' : 'observed',
    issued,
  };
}

/** The newest headlines, one per message code (repeats of a continuing alert collapse). */
export function latestHeadlines(rows: readonly { message: string; issue_datetime: string }[], max: number): AlertHeadline[] {
  const seen = new Set<string>();
  const out: AlertHeadline[] = [];
  const newest = [...rows].sort((a, b) => b.issue_datetime.localeCompare(a.issue_datetime));
  for (const row of newest) {
    const headline = headlineOf(row.message, row.issue_datetime);
    if (headline === null || seen.has(headline.code)) continue;
    seen.add(headline.code);
    out.push(headline);
    if (out.length >= max) break;
  }
  return out;
}
