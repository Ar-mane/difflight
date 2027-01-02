import { expect, test } from 'vitest';
import { createFile } from '../hosts/parse-patch';
import type { ChangedFile } from '../hosts/types';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_URL,
  gitlabThread,
} from '../test/hosts';
import { openReview } from '../test/review-page';
import { readPathRules } from './path-rules';
import schema from '../../difflight.schema.json';
import { CHANGE_RULES } from './quick-look';
import {
  COLORS,
  FILE_FIELDS,
  findSection,
  ICONS,
  readProjectRules,
  SECTION_FIELDS,
} from './sections';

// Each answer is the one of `git check-ignore`
test.each([
  ['*.svg', 'src/logo.svg', true],
  ['*.svg', 'src/logo.svg.ts', false],
  ['docs/', 'src/docs/a/b.md', true],
  ['docs/', 'docs', false],
  ['/docs', 'src/docs/a.md', false],
  ['src/*.js', 'src/a/b.js', false],
  ['src/**/*.js', 'src/b.js', true],
  ['src/**', 'src/a/b.js', true],
  ['**/test/*.js', 'a/b/test/c.js', true],
  ['[a-c]?.js', 'bx.js', true],
  ['[!a-c].js', 'b.js', false],
  ['# a\n\n\\#a  ', '#a', true],
  ['*.js\n!main.js', 'src/main.js', false],
  ['src/\n!src/main.js', 'src/main.js', true],
  ['a.js\r\nb.js\r\n', 'a.js', true],
  ['', 'a.js', false],
])('the rule %j for %s: %s', (text, path, isIncluded) => {
  expect(readPathRules(text)(path)).toBe(isIncluded);
});

test('stays quick with a rule made to be slow', () => {
  const start = performance.now();
  readPathRules(`${'*a'.repeat(50)}b`)('a'.repeat(1000));
  expect(performance.now() - start < 1000).toBe(true);
});

const readName = (text: string, path: string) =>
  findSection(readProjectRules(text).sections, createFile({ path, patch: '' }))?.name;

test('gives each file to the last section that wants it, and hides before all', () => {
  const file = `
hidden: |
  *.pdf
sections:
  - name: Domain
    files: |
      # As in .gitignore
      src/domain/**
      !*.sql
  - name: Tests
    files: ['*.test.ts', '[ab].js']
`;
  expect(readName(file, 'src/domain/price.ts')).toBe('Domain');
  expect(readName(file, 'src/domain/price.test.ts')).toBe('Tests');
  expect(readName(file, 'src/domain/price.sql')).toBe(undefined);
  expect(readName(file, 'src/domain/price.pdf')).toBe('Hidden');
  expect(readName(file, 'a.js')).toBe('Tests');
  expect(readProjectRules(file).mistakes).toEqual([]);
});

test('reads the options of a section', () => {
  const file = 'sections:\n  - {name: Mine, icon: target, color: purple, focus: true, files: [a]}';
  expect(readProjectRules(file).sections).toMatchObject([
    { name: 'Mine', icon: 'target', color: 'purple', isFocused: true, isList: false },
  ]);
});

const readIcon = (icon: string) => {
  const { sections, mistakes } = readProjectRules(`sections: [{name: A, icon: ${icon}, files: a}]`);
  return [sections[0]?.emoji || sections[0]?.icon, mistakes.length];
};

test.each(['🚀', '❤️', '❤', '👩‍💻', '🇫🇷', '1️⃣', '👍🏽'])('takes %s as an icon', (emoji) => {
  expect(readIcon(emoji)).toEqual([emoji, 0]);
});

test.each(['rocket', '🚀🚀', '🚀 a', '"1"', 'é', '12'])('refuses %s as an icon', (icon) => {
  expect(readIcon(icon)).toEqual(['folder', 1]);
});

test.each([
  'M4 6h16v12H4z',
  ' m4,6 l-2-3.5.5 1Z M 1 1',
  'M12 3a2 2 0 012 2',
  'M12 3a2 2 0 0 1 2 2 2 2 0 1 0-2-2',
])('draws %s', (path) => {
  const { sections, mistakes } = readProjectRules(
    `sections: [{name: A, icon: "${path}", files: a}]`,
  );
  expect(sections[0]?.drawing).toBe(path);
  expect(mistakes).toEqual([]);
});

test.each([
  'M4',
  'M4 6h',
  'M4 6x3',
  'M4 6h16"/><script>',
  'M4 6 url(#a)',
  `M1 1${'h1'.repeat(1000)}`,
])('shows a folder rather than the drawing %s', (path) => {
  const file = JSON.stringify({ sections: [{ name: 'A', icon: path, files: 'a' }] });
  const { sections, mistakes } = readProjectRules(file);
  expect(sections[0]).toMatchObject({ icon: 'folder', drawing: '' });
  expect(mistakes).toEqual(['A, icon: this drawing is not the path of an SVG']);
});

test('shows the drawing of a section', async () => {
  const review = await openGitlab({
    'files/.difflight.yml/raw': {
      body: 'sections:\n  - name: New\n    icon: M4 6h16v12H4z\n    files: new.js',
    },
  });
  expect(review.find('.section .drawn path').getAttribute('d')).toBe('M4 6h16v12H4z');
});

test('tells the editors the same names as it reads', () => {
  const { rules, section } = schema.definitions;
  expect(Object.keys(schema.properties)).toEqual(FILE_FIELDS);
  expect(Object.keys(section.properties)).toEqual(SECTION_FIELDS);
  expect(section.properties.icon.anyOf[0]?.enum).toEqual(ICONS);
  expect(section.properties.color.enum).toEqual(COLORS);
  expect(rules.anyOf[1]?.items?.anyOf[0]?.enum).toEqual(Object.keys(CHANGE_RULES));
});

test('shows the emoji of a section', async () => {
  const review = await openGitlab({
    'files/.difflight.yml/raw': { body: 'sections: [{name: New, icon: 🚀, files: new.js}]' },
  });
  expect(review.readText('.section .emoji')).toBe('🚀');
});

test('knows a file by what happened to it', () => {
  const { isQuickLook } = readProjectRules('quick-look: [is:moved, is:generated, "*.lock"]');
  const isQuick = (change: Partial<ChangedFile>) =>
    isQuickLook?.(createFile({ path: 'a.js', patch: '', ...change }));
  expect(isQuick({})).toBe(false);
  expect(isQuick({ status: 'renamed' })).toBe(true);
  expect(isQuick({ isGenerated: true })).toBe(true);
  expect(isQuick({ path: 'b/a.lock' })).toBe(true);
});

test.each([
  ['', []],
  ['# Nothing yet', []],
  ['hidden:\n  - *.pdf', ['Line 2: put this rule between quotes']],
  ['hidden:\n  - !*.pdf', ['Line 2: put this rule between quotes']],
  ['hidden: a\nhidden: b', ['Line 2: duplicated mapping key']],
  ['just a text', ['It needs quick-look, hidden or sections']],
  ['hiden: a', ['The file: “hiden” is unknown. Possible: quick-look, hidden, sections']],
  ['hidden: 3', ['hidden: needs rules, one per line']],
  ['sections: a', ['sections: needs a list']],
  ['sections: [{icon: box}]', ['sections: number 1 needs a name']],
  ['sections: [{name: A}]', ['A, files: needs rules, one per line']],
  [
    'hidden: is:old',
    ['hidden: “is:old” is unknown. Possible: is:moved, is:whitespace, is:generated'],
  ],
  [
    'sections: [{name: A, color: red, colour: red, files: a}]',
    ['A: “colour” is unknown. Possible: name, icon, color, focus, list, files'],
  ],
])('says what is wrong in %j', (text, mistakes) => {
  expect(readProjectRules(text).mistakes).toEqual(mistakes);
});

test('keeps the good parts of a file with a mistake', () => {
  const { sections, mistakes } = readProjectRules('sections: [{name: A, color: grey, files: a}]');
  expect(sections).toMatchObject([{ name: 'A', color: null }]);
  expect(mistakes[0]).toMatch(/A, color: “grey” is unknown/);
});

const SECTIONS = `
hidden: pnpm-lock.yaml
sections:
  - name: New
    icon: target
    color: purple
    focus: true
    files: new.js
`;

const openGitlab = (options: object = {}) =>
  openReview(
    GITLAB_URL,
    createGitlabAnswers({ 'files/.difflight.yml/raw': { body: SECTIONS }, ...options }),
  );

test('splits the files as the target branch of GitLab says, and starts with the first ones', async () => {
  const review = await openGitlab();
  expect(review.readTexts('.folder strong')).toEqual([
    'New',
    'src',
    'Everything else',
    'src',
    'Hidden',
  ]);
  expect(review.readTexts('.open strong')).toEqual(['new.js', 'cart.js']);
  expect(review.readText('.file-header h2')).toBe('src/new.js');
  expect(review.has('.section.is-purple.is-focused')).toBe(true);
  expect(review.readText('.progress')).toMatch(/2 to read/);
  expect(review.findSent('GET', '.difflight.yml/raw?ref=main')).toHaveLength(1);
});

test('folds a section once it is reviewed, and goes to the next one', async () => {
  const review = await openGitlab();
  await review.press('x');
  expect(review.readText('.file-header h2')).toBe('src/cart.js');
  expect(review.readTexts('.open strong')).toEqual(['cart.js']);
  await review.press('b');
  expect(review.readTexts('.open strong')).toEqual(['new.js', 'cart.js']);
});

test('shows the folders alone without the sections, and the folded files wait at the end', async () => {
  const review = await openGitlab();
  await review.click('.find button', 'Sections');
  expect(review.readTexts('.folder strong')).toEqual(['src', 'Quick look']);
  await review.click('.fold', 'Quick look');
  expect(review.readTexts('.open span')).toContain('Hidden');
});

test('shows the sections with folders or as plain lists, as the user likes', async () => {
  const review = await openGitlab();
  expect(review.has('.where')).toBe(false);
  await review.click('.find button', 'Files only');
  expect(review.readTexts('.folder strong')).toEqual(['New', 'Everything else', 'Hidden']);
  expect(review.readTexts('.where')).toEqual(['src', 'src']);
  await review.click('.find button', 'Sections');
  expect(review.readTexts('.folder strong')).toEqual(['Quick look']);
});

test('lets the project write its own quick looks, in place of those of Difflight', async () => {
  const review = await openGitlab({
    'files/.difflight.yml/raw': { body: 'quick-look: new.js' },
  });
  expect(review.readTexts('.folder strong')).toEqual(['src', 'Quick look']);
  expect(review.readTexts('.open strong')).toContain('pnpm-lock.yaml');
  expect(review.readText('.progress')).toMatch(/2 to read/);
});

test('folds a folder in one section and not in the others', async () => {
  const review = await openGitlab();
  await review.click('.fold', 'src');
  expect(review.readTexts('.open strong')).toEqual(['cart.js']);
  await review.press('n');
  await review.press('b');
  expect(review.readTexts('.open strong')).toEqual(['new.js', 'cart.js']);
});

test('lets the project show a section without its folders', async () => {
  const review = await openGitlab({
    'files/.difflight.yml/raw': {
      body: 'sections: [{name: New, list: true, files: new.js}, {name: Rest, files: cart.js}]',
    },
  });
  expect(review.readTexts('.folder strong')).toEqual(['New', 'Rest', 'src', 'Quick look']);
  expect(review.readTexts('.where')).toEqual(['src']);
});

test('does not fold a file that someone commented', async () => {
  const review = await openGitlab({
    threads: [gitlabThread({})],
    'files/.difflight.yml/raw': { body: 'hidden: "*"' },
  });
  expect(review.readTexts('.folder strong')).toEqual(['src', 'Hidden']);
  expect(review.readTexts('.open strong')).toEqual(['cart.js']);
});

test('shows folders, and no other choice, when the project says nothing', async () => {
  const review = await openGitlab({ 'files/.difflight.yml/raw': { status: 404 } });
  expect(review.readTexts('.folder strong')).toEqual(['src', 'Quick look']);
  expect(review.has('.find [aria-label="Sections of the project"]')).toBe(false);
});

test('reads the target branch of GitHub too', async () => {
  const review = await openReview(
    GITHUB_URL,
    createGithubAnswers({
      'contents/.difflight.yml?ref=main': {
        body: { content: btoa('sections: [{name: Huge, files: huge.js}]'), encoding: 'base64' },
      },
    }),
  );
  expect(review.readTexts('.folder strong')).toEqual(['Huge', 'Everything else', 'src']);
});

test('takes a quick look out of its section, and says what is wrong in the file', async () => {
  const review = await openGitlab({
    'files/.difflight.yml/raw': {
      body: 'quick-look: cart.js\nsections: [{name: Code, color: grey, files: "*.js"}]',
    },
  });
  expect(review.readTexts('.folder strong')).toEqual([
    'Code',
    'src',
    'Everything else',
    'Quick look',
  ]);
  expect(review.readTexts('.mistakes p')).toEqual([expect.stringMatching(/Code, color: “grey”/)]);
});
