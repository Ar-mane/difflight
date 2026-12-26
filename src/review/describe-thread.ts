import type { Thread } from '../hosts/types';

const DATE_FORMAT = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });
const AGE_FORMAT = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });
const AGE_UNITS = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
] as const;

export const describeDate = (date: string) => DATE_FORMAT.format(new Date(date));

export function describeAge(date: string): string {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000;
  const [unit, size] = AGE_UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? [];
  return unit && size ? AGE_FORMAT.format(Math.round(seconds / size), unit) : 'now';
}

export function describeThread({
  isResolved,
  isOutdated,
  line,
  firstLine,
  comments,
}: Thread): string {
  const names = [...new Set(comments.map(({ author }) => author.name))].join(', ');
  const lines = firstLine ? `lines ${firstLine} to ${line}` : `line ${line}`;
  const place = isOutdated ? 'on an older version' : lines;
  const state = isResolved ? '✓ Resolved' : 'Open';
  return `${state} · ${names}${line ? ` · ${place}` : ''}`;
}
