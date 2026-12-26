import hljs from 'highlight.js/lib/common';
import type { Range } from './changed-words';

export interface Segment {
  text: string;
  className: string;
  isChanged?: boolean;
}

const MAX_COLOURED_LENGTH = 200_000;
const LANGUAGES_BY_NAME: Record<string, string> = {
  makefile: 'makefile',
  gemfile: 'ruby',
  rakefile: 'ruby',
};
const LANGUAGES_BY_EXTENSION: Record<string, string> = {
  vue: 'xml',
  svelte: 'xml',
  mts: 'ts',
  cts: 'ts',
  jsonc: 'json',
};

export function findLanguage(fileName: string): string | null {
  const name = fileName.toLowerCase();
  const extension = name.slice(name.lastIndexOf('.') + 1);
  const language = LANGUAGES_BY_NAME[name] ?? LANGUAGES_BY_EXTENSION[extension] ?? extension;
  return hljs.getLanguage(language) ? language : null;
}

function readTextNodes(html: string): Segment[] {
  // Without this tag, the parser would drop the spaces of the first line
  const { body } = new DOMParser().parseFromString(`<body>${html}`, 'text/html');
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const segments: Segment[] = [];
  while (walker.nextNode()) {
    const { textContent, parentElement } = walker.currentNode;
    const className = parentElement === body ? '' : (parentElement?.className ?? '');
    segments.push({ text: textContent ?? '', className });
  }
  return segments;
}

// The lines are coloured together, because a comment or a text can span several of them
export function colourLines(texts: string[], language: string | null): Segment[][] {
  const code = texts.join('\n');
  if (!language || code.length > MAX_COLOURED_LENGTH) {
    return texts.map((text) => [{ text, className: '' }]);
  }
  const lines: Segment[][] = [[]];
  for (const { text, className } of readTextNodes(hljs.highlight(code, { language }).value)) {
    text.split('\n').forEach((part, index) => {
      if (index > 0) {
        lines.push([]);
      }
      if (part) {
        lines.at(-1)?.push({ text: part, className });
      }
    });
  }
  return lines;
}

const cutText = (text: string, { start, end }: Range) => [
  { text: text.slice(0, Math.max(start, 0)), isChanged: false },
  { text: text.slice(Math.max(start, 0), Math.max(end, 0)), isChanged: true },
  { text: text.slice(Math.max(end, 0)), isChanged: false },
];

function markRange(segments: Segment[], { start, end }: Range): Segment[] {
  let position = 0;
  return segments.flatMap((segment) => {
    const range = { start: start - position, end: end - position };
    position += segment.text.length;
    return segment.isChanged
      ? [segment]
      : cutText(segment.text, range)
          .filter(({ text }) => text)
          .map((part) => ({ ...segment, ...part }));
  });
}

/** Cuts the segments of a line where its changed parts start and end. */
export const markSegments = (segments: Segment[], ranges: Range[] = []) =>
  ranges.reduce(markRange, segments);
