import type { ChangedFile } from '../hosts/types';

const PICTURE = /\.(png|jpe?g|gif|webp|avif|bmp|ico)$/i;
const DRAWING = /\.svg$/i;
const MARKDOWN = /\.(md|markdown|mkd|mdown)$/i;

export interface PreviewKind {
  shows: 'picture' | 'markdown';
  /** The code is worth reading too. */
  hasCode: boolean;
}

export function findPreviewKind({ path }: ChangedFile): PreviewKind | null {
  if (PICTURE.test(path)) {
    return { shows: 'picture', hasCode: false };
  }
  if (DRAWING.test(path)) {
    return { shows: 'picture', hasCode: true };
  }
  return MARKDOWN.test(path) ? { shows: 'markdown', hasCode: true } : null;
}
