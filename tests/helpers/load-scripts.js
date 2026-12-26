import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const EXTENSION = new URL('../../extension/', import.meta.url);

export const readExtensionFile = (file) => readFileSync(new URL(file, EXTENSION), 'utf8');

/**
 * Runs extension files in a page, in one shared scope as Chrome does.
 * @param {string[]} files
 * @param {{ html?: string, url?: string, globals?: object }} [page]
 * @returns {(expression: string) => any} Reads something from that page, such as a function.
 */
export function loadScripts(files, { html = '', url, globals = {} } = {}) {
  const page = new JSDOM(html, { url, runScripts: 'outside-only' });
  const context = page.getInternalVMContext();
  const run = (file) => vm.runInContext(readExtensionFile(file), context, { filename: file });

  Object.assign(page.window, { importScripts: (...names) => names.forEach(run) }, globals);
  files.forEach(run);
  return (expression) => vm.runInContext(expression, context);
}
