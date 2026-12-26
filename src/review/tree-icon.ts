import type { IconRequest } from '../lib/find-icon';
import { askBackground } from '../lib/messages';

const sources = new Map<string, Promise<string>>();

async function requestSource(icon: IconRequest): Promise<string> {
  // Without an answer, Difflight was updated since the page loaded: the tree works without icons
  const svg = await askBackground({ type: 'find-icon', icon }).catch(() => null);
  return svg ? `data:image/svg+xml,${encodeURIComponent(svg)}` : '';
}

/** Gives the address of an image, asked only once for each icon. */
export function findIconSource(icon: IconRequest): Promise<string> {
  const key = JSON.stringify(icon);
  const source = sources.get(key) ?? requestSource(icon);
  sources.set(key, source);
  return source;
}
