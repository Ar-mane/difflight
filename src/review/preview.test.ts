import { expect, test } from 'vitest';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_URL,
  gitlabFile,
} from '../test/hosts';
import { settle } from '../test/browser';
import { openReview } from '../test/review-page';

const FILES_OF_GITLAB = 'https://gitlab.test/team/shop/-';

const openGitlab = (file: object, answers: object = {}) =>
  openReview(GITLAB_URL, { ...answers, ...createGitlabAnswers({ 'GET ': { body: [file] } }) });

type Review = Awaited<ReturnType<typeof openReview>>;
const readPictures = ({ findAll }: Review) =>
  findAll<HTMLImageElement>('.version img').map(({ src }) => src);

test('shows a picture before and after the change', async () => {
  const picture = gitlabFile('img/new tea.png', { old_path: 'img/tea.png', diff: '' });
  const review = await openGitlab(picture);
  expect(readPictures(review)).toEqual([
    `${FILES_OF_GITLAB}/raw/base/img/tea.png`,
    `${FILES_OF_GITLAB}/raw/head/img/new%20tea.png`,
  ]);
});

test('shows only the side that exists', async () => {
  const added = await openGitlab(gitlabFile('tea.png', { new_file: true, diff: '' }));
  expect(added.readTexts('.version h3')).toEqual(['After']);
  const deleted = await openGitlab(gitlabFile('tea.png', { deleted_file: true, diff: '' }));
  expect(deleted.readTexts('.version h3')).toEqual(['Before']);
});

test('previews a page, on both sides when they are side by side', async () => {
  const review = await openGitlab(gitlabFile('docs/guide.md'), {
    '/-/blob/base/docs/guide.md': { body: { html: '<h1>Old</h1>' } },
    '/-/blob/head/docs/guide.md': { body: { html: '<h1>New</h1><script>bad</script>' } },
  });
  expect(review.has('td.code')).toBe(true);
  await review.click('.file-header button', 'Preview');
  expect(review.readTexts('.version .content')).toEqual(['New']);
  await review.click('.bar button', 'Split');
  expect(review.readTexts('.version .content')).toEqual(['Old', 'New']);
  await review.click('.file-header button', 'Code');
  expect(review.has('td.code')).toBe(true);
});

test('compares with the commit where both branches of GitHub parted', async () => {
  const file = { filename: 'docs/guide.md', status: 'modified', changes: 2, patch: '@@ -1 +1 @@' };
  const review = await openReview(GITHUB_URL, {
    'compare/target...abc': { body: { merge_base_commit: { sha: 'parted' } } },
    'contents/docs/guide.md?ref=parted': { body: '<img src="../tea.png">' },
    'contents/docs/guide.md?ref=abc': { body: '<a href="#title">Title</a><img src="tea.png">' },
    ...createGithubAnswers(),
    'pulls/7/files': { body: [file] },
  });
  await review.click('.bar button', 'Split');
  await review.click('.file-header button', 'Preview');
  expect(readPictures(review)).toEqual([
    'https://github.com/team/shop/raw/parted/tea.png',
    'https://github.com/team/shop/raw/abc/docs/tea.png',
  ]);
  expect(review.has('.version a')).toBe(false);
});

test('previews a page in a frame, with the styles of the project', async () => {
  const page = '<link rel="stylesheet" href="../css/shop.css"><a href="#end">End</a>';
  const review = await openGitlab(gitlabFile('docs/shop.html'), {
    'files/docs%2Fshop.html/raw?ref=head': { body: page },
    'files/css%2Fshop.css/raw?ref=head': { body: 'p { color: red }' },
  });
  await review.click('.file-header button', 'Preview');
  await settle();
  const frame = review.find<HTMLIFrameElement>('.version iframe');
  const { srcdoc } = frame;
  expect(frame.getAttribute('sandbox')).toBe('allow-same-origin');
  expect(srcdoc).toContain('p { color: red }');
  expect(srcdoc).toContain(`<base href="${FILES_OF_GITLAB}/raw/head/docs/shop.html"`);
  expect(srcdoc).toContain('href="about:srcdoc#end"');
});

test('draws a schema on both sides, and marks what changed', async () => {
  const review = await openGitlab(gitlabFile('shop.dbml'), {
    'files/shop.dbml/raw?ref=base': { body: 'Table a {\n id int [pk]\n old int\n}' },
    'files/shop.dbml/raw?ref=head': {
      body: 'Table a {\n id int [pk]\n}\nTable b {\n a_id int [ref: > a.id]\n}',
    },
  });
  await review.click('.file-header button', 'Preview');
  await settle();
  const countChanged = (side: string) => review.findAll(`.${side} .changed`).length;
  expect([countChanged('old'), countChanged('new')]).toEqual([1, 2]);
  expect(review.readTexts('.new .key, .new .type')).toEqual(['id', 'int PK', 'int']);
  expect(review.findAll('.new path').length).toBe(1);
});

test('says where the mistake of a schema is', async () => {
  const review = await openGitlab(gitlabFile('shop.dbml', { new_file: true }), {
    'files/shop.dbml/raw?ref=head': { body: 'Table a {\n id\n}' },
  });
  await review.click('.file-header button', 'Preview');
  await settle();
  expect(review.readText('.version .error')).toMatch(/^Line 2: /);
});
