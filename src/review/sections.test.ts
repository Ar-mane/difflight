import { expect, test } from 'vitest';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_URL,
  gitlabThread,
} from '../test/hosts';
import { openReview } from '../test/review-page';
import { readPathRules } from './path-rules';
import { findSection, readSections } from './sections';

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

const readNames = (text: string, path: string) => findSection(readSections(text), path)?.name;

test('gives each file to the last section that wants it', () => {
  const file = '*.md\n[Domain] focus\nsrc/domain/**\n!*.sql\n[Tests]\n*.test.ts\n[ab].js';
  expect(readNames(file, 'src/domain/price.ts')).toBe('Domain');
  expect(readNames(file, 'src/domain/price.test.ts')).toBe('Tests');
  expect(readNames(file, 'src/domain/price.sql')).toBe(undefined);
  expect(readNames(file, 'a.js')).toBe('Tests');
  expect(readNames(file, 'README.md')).toBe(undefined);
});

test('reads the options of a section, and only those it knows', () => {
  const [domain, back] = readSections(
    '[ My domain ]  color=purple icon=target focus\r\n[Back] icon=constructor color=#f00 folded',
  );
  expect(domain).toMatchObject({
    name: 'My domain',
    icon: 'target',
    color: 'purple',
    isFocused: true,
    isFolded: false,
  });
  expect(back).toMatchObject({ icon: 'folder', color: null, isFocused: false, isFolded: true });
});

const SECTIONS = `[New] icon=target color=purple focus
new.js
[Locks] folded
pnpm-lock.yaml
`;

const openGitlab = (options: object = {}) =>
  openReview(
    GITLAB_URL,
    createGitlabAnswers({ 'files/.difflight/raw': { body: SECTIONS }, ...options }),
  );

test('splits the files as the target branch of GitLab says, and starts with the first ones', async () => {
  const review = await openGitlab();
  expect(review.readTexts('.folder strong')).toEqual([
    'New',
    'src',
    'Everything else',
    'src',
    'Locks',
  ]);
  expect(review.readTexts('.open strong')).toEqual(['new.js', 'cart.js']);
  expect(review.readText('.file-header h2')).toBe('src/new.js');
  expect(review.has('.section.is-purple.is-focused')).toBe(true);
  expect(review.readText('.progress')).toMatch(/2 to read/);
  expect(review.findSent('GET', '.difflight/raw?ref=main')).toHaveLength(1);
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
  expect(review.readTexts('.open span')).toContain('Locks');
});

test('shows the sections with folders or as plain lists, as the user likes', async () => {
  const review = await openGitlab();
  expect(review.has('.where')).toBe(false);
  await review.click('.find button', 'Files only');
  expect(review.readTexts('.folder strong')).toEqual(['New', 'Everything else', 'Locks']);
  expect(review.readTexts('.where')).toEqual(['src', 'src']);
  await review.click('.find button', 'Sections');
  expect(review.readTexts('.folder strong')).toEqual(['Quick look']);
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
    'files/.difflight/raw': { body: '[New] list\nnew.js\n[Rest]\ncart.js' },
  });
  expect(review.readTexts('.folder strong')).toEqual(['New', 'Rest', 'src', 'Quick look']);
  expect(review.readTexts('.where')).toEqual(['src']);
});

test('does not fold a file that someone commented', async () => {
  const review = await openGitlab({
    threads: [gitlabThread({})],
    'files/.difflight/raw': { body: '[Nothing] folded\n*' },
  });
  expect(review.readTexts('.folder strong')).toEqual(['Everything else', 'src', 'Nothing']);
  expect(review.readTexts('.open strong')).toEqual(['cart.js']);
});

test('shows folders, and no other choice, when the project says nothing', async () => {
  const review = await openGitlab({ 'files/.difflight/raw': { status: 404 } });
  expect(review.readTexts('.folder strong')).toEqual(['src', 'Quick look']);
  expect(review.has('.find [aria-label="Sections of the project"]')).toBe(false);
});

test('reads the target branch of GitHub too', async () => {
  const review = await openReview(
    GITHUB_URL,
    createGithubAnswers({
      'contents/.difflight?ref=main': {
        body: { content: btoa('[Huge]\nhuge.js\n'), encoding: 'base64' },
      },
    }),
  );
  expect(review.readTexts('.folder strong')).toEqual(['Huge', 'Everything else', 'src']);
});
