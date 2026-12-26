import { expect, test } from 'vitest';
import { createGitlabAnswers, GITLAB_URL, gitlabThread } from '../test/hosts';
import { openReview } from '../test/review-page';

async function openComposer(button: string, threads: object[] = []) {
  const review = await openReview(GITLAB_URL, createGitlabAnswers({ threads }));
  await review.click(button);
  const field = review.find<HTMLTextAreaElement>('textarea');
  const readSelected = () => field.value.slice(field.selectionStart, field.selectionEnd);
  return { review, field, readSelected };
}

test.each([
  ['Bold', 'Why **this**?', 'this'],
  ['Italic', 'Why _this_?', 'this'],
  ['Code', 'Why `this`?', 'this'],
  ['Link', 'Why [this](url)?', 'url'],
])('%s changes only the selected text', async (name, expected, selected) => {
  const { review, field, readSelected } = await openComposer('.number.added .add');
  await review.type('Why this?');
  field.setSelectionRange(4, 8);
  await review.click(`[aria-label=${name}]`);
  expect(field.value).toBe(expected);
  expect(readSelected()).toBe(selected);
});

test('suggests a change from the commented line, after what was typed', async () => {
  const { review, field, readSelected } = await openComposer('.number.added .add');
  await review.type('Shorter:');
  field.setSelectionRange(0, 8);
  await review.click('.tools button', 'Suggest change');
  expect(readSelected()).toBe('return Request(items, tax);');
  await review.click('.tools button', '👍');
  await review.click('.composer .primary');
  expect(review.findSent('POST', '/discussions')[0]?.body.body).toBe(
    'Shorter:\n```suggestion:-0+0\n👍\n```\n',
  );
});

test('suggests nothing on a removed line, but does in a reply', async () => {
  const removed = await openComposer('.number.removed .add');
  expect(removed.review.readTexts('.tools button')).not.toContain('Suggest change');
  const reply = await openComposer('.thread .actions button', [gitlabThread({})]);
  expect(reply.review.readTexts('.tools button')).toContain('Suggest change');
});
