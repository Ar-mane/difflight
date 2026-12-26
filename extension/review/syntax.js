/* global hljs */
/* exported findLanguage, colourLines, markSegments */

const MAX_COLOURED_LENGTH = 200_000;
const LANGUAGES_BY_NAME = { makefile: 'makefile', gemfile: 'ruby', rakefile: 'ruby' };
const LANGUAGES_BY_EXTENSION = { vue: 'xml', svelte: 'xml', mts: 'ts', cts: 'ts', jsonc: 'json' };

function findLanguage(fileName) {
  const name = fileName.toLowerCase();
  const extension = name.slice(name.lastIndexOf('.') + 1);
  const language = LANGUAGES_BY_NAME[name] ?? LANGUAGES_BY_EXTENSION[extension] ?? extension;
  return hljs.getLanguage(language) ? language : null;
}

function readTextNodes(html) {
  // Without this tag, the parser would drop the spaces of the first line
  const { body } = new DOMParser().parseFromString(`<body>${html}`, 'text/html');
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const { data, parentElement } = walker.currentNode;
    nodes.push({ text: data, className: parentElement === body ? '' : parentElement.className });
  }
  return nodes;
}

// The lines are coloured together, because a comment or a text can span several of them
function colourLines(texts, language) {
  const code = texts.join('\n');
  if (!language || code.length > MAX_COLOURED_LENGTH) {
    return texts.map((text) => [{ text, className: '' }]);
  }
  const lines = [[]];
  for (const { text, className } of readTextNodes(hljs.highlight(code, { language }).value)) {
    text.split('\n').forEach((part, index) => {
      if (index > 0) {
        lines.push([]);
      }
      if (part) {
        lines.at(-1).push({ text: part, className });
      }
    });
  }
  return lines;
}

const cutText = (text, { start, end }) => [
  { text: text.slice(0, Math.max(start, 0)), isChanged: false },
  { text: text.slice(Math.max(start, 0), Math.max(end, 0)), isChanged: true },
  { text: text.slice(Math.max(end, 0)), isChanged: false },
];

function markRange(segments, { start, end }) {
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
const markSegments = (segments, ranges = []) => ranges.reduce(markRange, segments);
