// Shows every colour of src/design.css, in light and in dark: pnpm colors
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const PAGE = '.output/colors.html';
const design = readFileSync('src/design.css', 'utf8').replaceAll('\r\n', '\n');
const review = readFileSync('src/review/review.css', 'utf8');

const GROUP = /^ {2}\/\* (.+) \*\/$/;
const COLOR = /^ {2}--difflight-color-([a-z-]+): (.+); \/\* (.+) \*\/$/;

function readGroups() {
  const groups = [];
  for (const line of design.split('\n')) {
    const [, title] = line.match(GROUP) ?? [];
    const [, name, value, use] = line.match(COLOR) ?? [];
    if (title) {
      groups.push({ title, colors: [] });
    }
    if (name) {
      groups.at(-1).colors.push({ name, value, use });
    }
  }
  return groups.filter(({ colors }) => colors.length > 0);
}

const pickValue = (value, scheme) => {
  const [, light, dark] = value.match(/^light-dark\((.+), (.+)\)$/) ?? [null, value, value];
  return scheme === 'light' ? light : dark;
};

const drawColor =
  (scheme) =>
  ({ name, value, use }) => `<li class="color">
  <i style="background: var(--difflight-color-${name})"></i>
  <b>${name}</b><code>${pickValue(value, scheme)}</code><span>${use}</span>
</li>`;

const drawFile = ({ status, letter, name, added, removed, state = '' }) => `
<div class="row is-${status} ${state}"><button class="open">
  <strong>${name}</strong>
  <span class="added">+${added}</span><span class="removed">−${removed}</span>
  <span class="status">${letter}</span>
</button></div>`;

const FILES = [
  { status: 'modified', letter: 'M', name: 'cart.tsx', added: 8, removed: 5, state: 'current' },
  { status: 'added', letter: 'A', name: 'draft.dbml', added: 5, removed: 0 },
  { status: 'deleted', letter: 'D', name: 'coffee.png', added: 0, removed: 12 },
  { status: 'renamed', letter: 'R', name: 'price.ts', added: 2, removed: 2 },
  { status: 'modified', letter: 'M', name: 'Dockerfile', added: 4, removed: 2, state: 'reviewed' },
];

const SAMPLE = `
<div class="list" style="--added-digits: 2; --removed-digits: 2">${FILES.map(drawFile).join('')}</div>
<div class="actions">
  <button>Comment</button><button class="primary">Mark as reviewed</button>
  <button class="good">Approve</button>
</div>
<div class="thread"><div class="comment">
  <span class="avatar">A</span><strong>An open thread</strong><time>3 days ago</time>
  <div class="content">With a <a href="#">link</a> and <code>some code</code>.</div>
</div></div>
<pre class="old-code"><span><i class="hljs-comment">// The words of the code</i></span><span><i class="hljs-keyword">const</i> <i class="hljs-title">total</i> = <i class="hljs-number">42</i> + <i class="hljs-string">'€'</i>;</span></pre>`;

const drawScheme = (scheme) => `<difflight-colors><template shadowrootmode="open">
<style>${design}${review}
:host { position: static; color-scheme: ${scheme}; background: var(--difflight-color-background); }
main { padding: 24px; color: var(--difflight-color-text); font: 13px/1.5 var(--difflight-font); }
h1 { font-size: 20px; font-weight: 600; }
h2 { margin: 24px 0 8px; font-weight: 600; }
.color { display: grid; grid-template-columns: 40px 160px 190px 1fr; gap: 12px; align-items: center; height: 32px; }
.color i { height: 24px; border-radius: 5px; box-shadow: 0 0 0 1px var(--difflight-color-border); }
.color b { font-weight: 400; }
.color :is(code, span) { color: var(--difflight-color-text-muted); font-size: 12px; }
.list { flex: none; padding: 8px; background: var(--difflight-color-background-side); }
.old-code i { font-style: normal; }
</style>
<main style="--resolved: green">
  <h1>${scheme === 'light' ? 'Light' : 'Dark'}</h1>
  <h2>Together</h2>${SAMPLE}
  ${readGroups()
    .map(({ title, colors }) => {
      return `<h2>${title}</h2><ul>${colors.map(drawColor(scheme)).join('')}</ul>`;
    })
    .join('')}
</main></template></difflight-colors>`;

mkdirSync('.output', { recursive: true });
writeFileSync(
  PAGE,
  `<!doctype html><html lang="en"><meta charset="utf-8"><title>The colours of Difflight</title>
<style>body { display: grid; grid-template-columns: 1fr 1fr; margin: 0; }</style>
${drawScheme('light')}${drawScheme('dark')}</html>`,
);
console.log(`Open ${PAGE}`);
