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

const SIGNS = { old: '−', new: '+' };

/** Only what the lines around the thread do not already show. */
export function describePlace({ side, line, first, isOutdated }: Thread, isOnItsLine: boolean) {
  if (!line) {
    return 'On the whole file';
  }
  if (isOutdated) {
    return 'This code has changed since. It was:';
  }
  if (!first) {
    return isOnItsLine ? '' : `Line ${line}`;
  }
  return first.side === side
    ? `Lines ${first.line} to ${line}`
    : `Lines ${SIGNS[first.side]}${first.line} to ${SIGNS[side]}${line}`;
}
