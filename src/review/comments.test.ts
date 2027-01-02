import { tick } from 'svelte';
import { expect, test } from 'vitest';
import { settle } from '../test/browser';
import {
  createGithubAnswers,
  createGitlabAnswers,
  GITHUB_URL,
  GITLAB_API,
  GITLAB_URL,
  gitlabFile,
  gitlabThread,
  inMergeRequest,
} from '../test/hosts';
import { clickReviewButton, openReview } from '../test/review-page';

type Options = Parameters<typeof createGitlabAnswers>[0];
const openGitlab = (options?: Options) => openReview(GITLAB_URL, createGitlabAnswers(options));
type Review = Awaited<ReturnType<typeof openGitlab>>;

const readTyped = ({ find }: Review) => find<HTMLTextAreaElement>('textarea').value;

const press = (button: Element) =>
  button.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));

async function drag({ find }: Review, from: string, to: string) {
  press(find(from));
  find(to).closest('tr')?.dispatchEvent(new Event('pointerenter'));
  window.dispatchEvent(new Event('pointerup'));
  await settle();
}

async function clickTwice({ click }: Review, selector: string, labels: [string, string]) {
  await click(selector, labels[0]);
  await click(selector, labels[1]);
}

test('keeps an unsent comment after the review is closed, until it is sent', async () => {
  const review = await openGitlab();
  await review.click('.number.added .add');
  await review.type('Long comment');
  const reopen = async () => {
    await review.click('.leave');
    await clickReviewButton();
  };
  await reopen();
  expect(readTyped(review)).toBe('Long comment');
  expect(review.has('.current .draft')).toBe(true);
  await review.click('.composer .primary');
  await reopen();
  expect(review.has('textarea, .draft')).toBe(false);
});

test('gives back an unsent comment whose line is gone', async () => {
  let diff = '@@ -1 +1 @@\n-one\n+two\n';
  const review = await openGitlab({
    'diffs?per_page=100&page=1': () => ({ body: [gitlabFile('cart.js', { diff })] }),
  });
  await review.click('.number.added .add');
  await review.type('Long comment');
  await review.click('.leave');
  diff = '@@ -8 +8 @@\n-one\n+two\n';
  await clickReviewButton();
  expect(review.readText('.written')).toBe('Long comment');
  await review.click('.thread button', 'Discard');
  expect(review.has('.written, .draft')).toBe(false);
});

test('comments on one line with one press, even released next to the button', async () => {
  const review = await openGitlab();
  press(review.find('.number.added .add'));
  window.dispatchEvent(new Event('blur'));
  window.dispatchEvent(new Event('pointerup'));
  await settle();
  expect(review.has('.composer')).toBe(true);
  expect(review.has('.range')).toBe(false);
});

test('forgets a drag when the user presses Escape', async () => {
  const review = await openGitlab();
  press(review.find('.number.added .add'));
  const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true });
  review.find('.number.added .add').dispatchEvent(escape);
  window.dispatchEvent(new Event('pointerup'));
  await settle();
  expect(review.has('.composer, .chosen')).toBe(false);
});

test('leaves no trail of empty boxes, but keeps what is written', async () => {
  const review = await openGitlab();
  await review.click('.number.added .add');
  await review.click('.number.same .add');
  expect(review.findAll('.composer')).toHaveLength(1);
  await review.type('Written');
  await review.click('.number.added .add');
  expect(review.findAll('.composer')).toHaveLength(2);
});

test('asks before it throws away what is written', async () => {
  const review = await openGitlab();
  await review.click('.number.added .add');
  await review.type('Long comment');
  await review.click('.composer button', 'Cancel');
  expect(readTyped(review)).toBe('Long comment');
  await review.click('.composer button', 'Discard it?');
  expect(review.has('.composer')).toBe(false);
});

test('comments on the lines between the two ends of a drag, whichever comes first', async () => {
  const review = await openGitlab();
  await drag(review, 'tr:last-child .add', '.number.added');
  expect(review.readText('.range')).toBe('Lines +2 to 3');
  await review.click('.tools button', 'Suggest change');
  await review.click('.composer .primary');
  const [sent] = review.findSent('POST', '/discussions');
  expect(sent?.body.body).toContain('```suggestion:-1+0\nreturn Request(items, tax);\n// end\n```');
  expect(sent?.body.position).toMatchObject({
    old_line: 3,
    new_line: 3,
    line_range: {
      start: { type: 'new', new_line: 2 },
      end: { type: 'new', old_line: 3, new_line: 3 },
    },
  });
});

test('comments on a whole file, and shows it above the code', async () => {
  const review = await openGitlab({ threads: [gitlabThread({ line: null })] });
  expect(review.readText('.file > .thread .range')).toBe('On the whole file');
  await review.click('.comment-file');
  await review.type('Split this file');
  expect(review.has('.current .draft')).toBe(true);
  await review.click('.thread.new .primary');
  const [sent] = review.findSent('POST', '/discussions');
  expect(sent?.body).toEqual({
    body: 'Split this file',
    position: {
      position_type: 'file',
      base_sha: 'base',
      start_sha: 'start',
      head_sha: 'head',
      old_path: 'src/cart.js',
      new_path: 'src/cart.js',
    },
  });
});

test('comments, replies and resolves on GitHub with a token', async () => {
  const review = await openReview(
    GITHUB_URL,
    createGithubAnswers({ 'POST repos': { body: { id: 1 } } }),
    { hasToken: true },
  );
  await drag(review, 'tr:last-child .add', '.number.removed');
  await review.click('.tools button', 'Suggest change');
  await review.click('.composer .primary');
  await review.click('.comment-file');
  await review.type('Split this file');
  await review.click('.thread.new .primary');
  const place = { commit_id: 'abc', path: 'src/cart.js' };
  expect(review.findSent('POST', 'pulls/7/comments').map(({ body }) => body)).toEqual([
    {
      ...place,
      body: '```suggestion\nreturn Request(items, tax);\n// end\n```\n',
      side: 'RIGHT',
      line: 3,
      start_side: 'LEFT',
      start_line: 2,
    },
    { ...place, body: 'Split this file', subject_type: 'file' },
  ]);

  await review.click('.resolved .reply');
  await review.type('Thanks');
  await review.click('.resolved .primary');
  expect(review.findSent('POST', 'comments/1/replies')[0]?.body).toEqual({ body: 'Thanks' });

  await review.click('.resolved button', 'Reopen');
  await review.click('.resolved .reactions button');
  const sent = review.findSent('POST', 'graphql').map(({ body }) => body);
  expect(sent).toContainEqual({ query: 'reopen', variables: { id: 'THREAD' } });
  expect(sent).toContainEqual({
    query: 'takeBack',
    variables: { id: 'COMMENT', content: 'ROCKET' },
  });
});

test('says which permission GitHub wants to resolve a thread', async () => {
  const refusal = { errors: [{ message: 'Resource not accessible by personal access token' }] };
  const answers = createGithubAnswers({ 'graphql reopen': { body: refusal } });
  const review = await openReview(GITHUB_URL, answers, { hasToken: true });
  await review.click('.resolved button', 'Reopen');
  expect(review.readTexts('.resolved [role=alert]').join('')).toMatch(
    /set “Contents” to “Read and write”/,
  );
});

test('edits a comment on GitHub', async () => {
  const review = await openReview(GITHUB_URL, createGithubAnswers(), { hasToken: true });
  await review.click('.edit');
  expect(readTyped(review)).toBe('Why?');
  await review.type('Why not?');
  await review.click('.composer .primary');
  expect(review.findSent('PATCH', 'pulls/comments/1')[0]?.body).toEqual({ body: 'Why not?' });
});

test('deletes a comment on GitHub', async () => {
  const review = await openReview(GITHUB_URL, createGithubAnswers(), { hasToken: true });
  await clickTwice(review, '.own .delete', ['Delete', 'Delete it?']);
  expect(review.findSent('DELETE', 'pulls/comments/1')).toHaveLength(1);
});

test('tells which lines a thread is about', async () => {
  const readRange = async (start: object) => {
    const notes = [{ id: '1a1', position: { line_range: { start } } }];
    const review = await openGitlab({ threads: [gitlabThread({})], notes });
    return review.readTexts('.thread .range').join();
  };
  expect(await readRange({ type: 'new', new_line: 1 })).toBe('Lines 1 to 2');
  expect(await readRange({ type: 'old', old_line: 2 })).toBe('Lines −2 to +2');
  expect(await readRange({ type: 'new', new_line: 2 })).toBe('');
});

const SUGGESTION = { id: 5, from_content: 'old\n', to_content: 'new\n', applied: false };
const SUGGESTION_HTML = 'Shorter<pre class="code language-suggestion"><code>new</code></pre>';

test('shows what a suggestion replaces, and commits it after a second click', async () => {
  let applied = false;
  const review = await openGitlab({
    threads: [gitlabThread({ html: SUGGESTION_HTML })],
    [`GET ${GITLAB_API}/notes`]: () => ({
      body: [{ id: '1a1', suggestions: [{ ...SUGGESTION, appliable: !applied, applied }] }],
    }),
  });
  expect(review.readText('.comment .content')).toBe('Shorter');
  expect(review.readTexts('.suggestion span')).toEqual(['old', 'new']);
  await review.click('.proposal button', 'Apply');
  expect(review.findSent('PUT', '/apply')).toEqual([]);
  applied = true;
  await review.click('.proposal button', 'Commit it?');
  expect(review.findSent('PUT', '/suggestions/5/apply').length).toBe(1);
  expect(review.readText('.applied')).toBe('✓ Applied.');
  expect(review.readText('.notice')).toMatch(/There are new commits/);
});

test('edits and deletes only the comments of the user', async () => {
  const other = await openGitlab({ threads: [gitlabThread({})] });
  expect(other.has('.edit, .delete')).toBe(false);

  let html = 'Why?';
  const review = await openGitlab({
    'discussions(first': () =>
      inMergeRequest(
        {
          diffRefs: { headSha: 'head' },
          discussions: {
            pageInfo: { hasNextPage: false },
            nodes: [gitlabThread({ author: 'me', html })],
          },
        },
        { currentUser: { username: 'me' } },
      ),
  });
  await review.click('.own button', 'Edit');
  expect(readTyped(review)).toBe('Why?');
  html = 'Why not?';
  await review.type(html);
  await review.click('.composer .primary', 'Save');
  expect(review.findSent('PUT', '/discussions/a1/notes/1a1')[0]?.body).toEqual({ body: html });
  await clickTwice(review, '.own button', ['Delete', 'Delete it?']);
  expect(review.findSent('DELETE', '/discussions/a1/notes/1a1').length).toBe(1);
  // GitLab still sends it for a moment
  expect(review.has('.thread')).toBe(false);
});

const FAR_PATCH = '@@ -4,2 +4,2 @@\n-old\n+new\n é5\n';
const WHOLE_FILE = 'é1\né2\né3\nnew\né5\n';

test('shows the hidden lines of a file of GitLab', async () => {
  const review = await openGitlab({
    'diffs?per_page=100&page=1': { body: [gitlabFile('src/a b.js', { diff: FAR_PATCH })] },
    'files/src%2Fa%20b.js/raw?ref=head': { body: WHOLE_FILE },
  });
  await review.click('.hidden-lines button', 'Show 3 hidden lines');
  expect(review.readTexts('td.code')).toEqual(['é1', 'é2', 'é3', 'old', 'new', 'é5']);
  expect(review.has('.hidden-lines')).toBe(false);
});

test('shows the whole file, then only its changes again', async () => {
  const review = await openGitlab({
    'diffs?per_page=100&page=1': { body: [gitlabFile('src/a b.js', { diff: FAR_PATCH })] },
    'files/src%2Fa%20b.js/raw?ref=head': { body: WHOLE_FILE },
  });
  await review.click('.whole-file', 'Whole file');
  expect(review.readTexts('td.code')).toEqual(['é1', 'é2', 'é3', 'old', 'new', 'é5']);
  expect(review.has('.hidden-lines')).toBe(false);
  await review.click('.whole-file', 'Only changes');
  expect(review.readTexts('td.code')).toEqual(['old', 'new', 'é5']);
});

test('selects the code of one side only, where the selection starts', async () => {
  const review = await openGitlab();
  await review.click('[aria-label="Split"]');
  const startOn = async (selector: string) => {
    review.find(selector).dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await tick();
    return review.find('[data-selected-side]').dataset.selectedSide;
  };
  expect(await startOn('.split td:nth-child(2) span')).toBe('before');
  expect(await startOn('.split td:nth-child(4) span')).toBe('after');
  expect(await startOn('.file-header')).toBe('');
});

test('does not show the whole of a file that is not a text', async () => {
  const review = await openGitlab({
    'diffs?per_page=100&page=1': { body: [gitlabFile('a.bin', { diff: '', renamed_file: true })] },
    'files/a.bin/raw?ref=head': { body: 'a\0b' },
  });
  await review.click('.whole-file');
  expect(review.readText('.note.error')).toBe('This file is not a text.');
});

test('shows the hidden lines of a file of GitHub, and says when it cannot', async () => {
  const content = Buffer.from(WHOLE_FILE).toString('base64');
  const file = { filename: 'a.js', status: 'modified', changes: 2, patch: FAR_PATCH };
  let body = { content: '', encoding: 'none' };
  const answers = createGithubAnswers({
    'files?per_page=100&page=1': { body: [file] },
    'contents/a.js?ref=abc': () => ({ body }),
  });
  const review = await openReview(GITHUB_URL, answers);
  await review.click('.hidden-lines button');
  expect(review.readText('.hidden-lines .error')).toMatch(/too large/);
  body = { content, encoding: 'base64' };
  await review.click('.hidden-lines button');
  expect(review.readTexts('td.code')[0]).toBe('é1');
});

test('reacts to a comment, and takes the reaction back', async () => {
  let reactions = [{ name: 'tada', emoji: '🎉', user: { username: 'sam', name: 'Sam' } }];
  const review = await openGitlab({
    'discussions(first': () =>
      inMergeRequest(
        {
          diffRefs: { headSha: 'head' },
          discussions: {
            pageInfo: { hasNextPage: false },
            nodes: [gitlabThread({ reactions })],
          },
        },
        { currentUser: { username: 'me' } },
      ),
    awardEmojiToggle: ({ variables: { name } }: { variables: { name: string } }) => {
      const mine = { name, emoji: '🎉', user: { username: 'me', name: 'Me' } };
      const others = reactions.filter(({ user }) => user.username !== 'me');
      reactions = others.length < reactions.length ? others : [...reactions, mine];
      return { body: { data: { awardEmojiToggle: { errors: [] } } } };
    },
  });
  const readReaction = () => {
    const { textContent, title, ariaPressed } = review.find('.reactions button');
    return [textContent?.replace(/\s+/g, ' ').trim(), title, ariaPressed];
  };
  expect(readReaction()).toEqual(['🎉 1', 'Sam', 'false']);
  await review.click('.picker button', '🎉');
  expect(readReaction()).toEqual(['🎉 2', 'Sam, You', 'true']);
  await review.click('.reactions button', '🎉');
  expect(readReaction()).toEqual(['🎉 1', 'Sam', 'false']);
});
