import { askBackground } from '../lib/messages';

export async function loadDrawSchema() {
  if (!globalThis.difflightDrawSchema) {
    await askBackground({ type: 'load-schema' });
  }
  if (!globalThis.difflightDrawSchema) {
    throw new Error('The diagram cannot be drawn. Reload the page.');
  }
  return globalThis.difflightDrawSchema;
}
