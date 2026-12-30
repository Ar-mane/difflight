import type { ChangedFile } from '../hosts/types';

export interface PreviewKind {
  shows: 'picture' | 'markdown' | 'page' | 'schema';
  /** The code is worth reading too. */
  hasCode: boolean;
}

const PREVIEWS: (PreviewKind & { pattern: RegExp })[] = [
  { pattern: /\.(png|jpe?g|gif|webp|avif|bmp|ico)$/i, shows: 'picture', hasCode: false },
  { pattern: /\.svg$/i, shows: 'picture', hasCode: true },
  { pattern: /\.(md|markdown|mkd|mdown)$/i, shows: 'markdown', hasCode: true },
  { pattern: /\.html?$/i, shows: 'page', hasCode: true },
  { pattern: /\.dbml$/i, shows: 'schema', hasCode: true },
];

export const findPreviewKind = ({ path }: ChangedFile): PreviewKind | null =>
  PREVIEWS.find(({ pattern }) => pattern.test(path)) ?? null;
