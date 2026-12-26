import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reviewPage } from './helpers/gitlab-pages.js';
import { loadScripts } from './helpers/load-scripts.js';

const SCRIPTS = [
  'shared/create-element.js',
  'shared/gitlab-selectors.js',
  'review/review-decision.js',
  'review/decision-buttons.js',
];
const MERGE_REQUEST = {
  iid: 12,
  project_path: 'shop/cart',
  mr_path: '/git/shop/cart/-/merge_requests/12',
};
const OPEN = {
  state: 'opened',
  canApprove: true,
  approvedBy: [],
  reviewers: [],
  author: 'someone',
};
const wait = () => new Promise((resolve) => setTimeout(resolve, 5));

const answerWith = (body, status = 200) => ({
  ok: status < 400,
  status,
  json: async () => body,
});

const describe = ({ state, canApprove, approvedBy, reviewers, author }) => ({
  data: {
    currentUser: { username: 'me' },
    project: {
      mergeRequest: {
        state,
        author: { username: author },
        userPermissions: { canApprove },
        approvedBy: { nodes: approvedBy.map((username) => ({ username })) },
        reviewers: {
          nodes: reviewers.map((reviewState) => ({
            username: 'me',
            mergeRequestInteraction: { reviewState },
          })),
        },
      },
    },
  },
});

async function openButtons({ decision = {}, answer = answerWith({}), appData } = {}) {
  const sent = [];
  const fetch = async (url, { body }) => {
    const content = JSON.parse(body);
    if (content.query?.startsWith('query')) {
      return answerWith(describe({ ...OPEN, ...decision }));
    }
    sent.push({ url, content });
    return answer;
  };
  const read = loadScripts(SCRIPTS, {
    globals: { fetch },
    html: reviewPage([{ path: 'a.js', sha: 'abc123' }], appData ?? MERGE_REQUEST),
    url: 'https://gitlab.test/',
  });
  const { element, load } = read('createDecisionButtons')();
  await load(read('document').querySelector('.rd-app'));

  const buttons = () => [...element.querySelectorAll('button')];
  const click = async (label) => {
    buttons()
      .find((button) => button.textContent === label)
      .click();
    await wait();
  };
  const labels = () => buttons().map((button) => button.textContent);
  return { element, buttons, labels, click, sent };
}

test('approves the version that was reviewed, after a second click', async () => {
  const { click, labels, sent } = await openButtons();
  assert.deepEqual(labels(), ['Request changes', 'Approve']);
  await click('Approve');
  assert.deepEqual(sent, []);
  await click('Confirm approval?');
  assert.deepEqual(sent, [
    {
      url: '/git/api/v4/projects/shop%2Fcart/merge_requests/12/approve',
      content: { sha: 'abc123' },
    },
  ]);
});

test('requests changes after a second click', async () => {
  const answer = answerWith({ data: { mergeRequestRequestChanges: { errors: [] } } });
  const { click, sent, element } = await openButtons({ answer });
  await click('Request changes');
  assert.deepEqual(sent, []);
  await click('Confirm request?');
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, '/git/api/graphql');
  assert.match(sent[0].content.query, /mergeRequestRequestChanges/);
  assert.deepEqual(sent[0].content.variables, { project: 'shop/cart', iid: '12' });
  assert.equal(element.querySelector('span'), null);
});

test('shows an approval, and can remove it', async () => {
  const decision = { approvedBy: ['me'], canApprove: false };
  const { click, labels, sent } = await openButtons({ decision });
  assert.deepEqual(labels(), ['Request changes', '✓ Approved']);
  await click('✓ Approved');
  await click('Remove approval?');
  assert.match(sent[0].url, /\/unapprove$/);
});

test('does not mistake the approval of someone else for the user', async () => {
  const { labels } = await openButtons({ decision: { approvedBy: ['someone'] } });
  assert.deepEqual(labels(), ['Request changes', 'Approve']);
});

test('shows that changes are already requested, and still lets the user approve', async () => {
  const { buttons, labels } = await openButtons({ decision: { reviewers: ['REQUESTED_CHANGES'] } });
  assert.deepEqual(labels(), ['✓ Changes requested', 'Approve']);
  assert.deepEqual(
    buttons().map((button) => button.disabled),
    [true, false],
  );
});

test('says why the buttons are off', async () => {
  const reasons = [
    [{ state: 'merged' }, 'This merge request is merged'],
    [{ canApprove: false }, 'GitLab does not let you approve this merge request'],
  ];
  for (const [decision, reason] of reasons) {
    const { buttons } = await openButtons({ decision });
    for (const button of buttons()) {
      assert.equal(button.disabled, true);
      assert.equal(button.title, reason);
    }
  }
});

test('shows why GitLab refused', async () => {
  const cases = [
    ['Approve', 'Confirm approval?', answerWith({ message: '401 Unauthorized' }, 401)],
    ['Approve', 'Confirm approval?', answerWith({ message: 'SHA does not match' }, 409)],
    ['Request changes', 'Confirm request?', answerWith({ errors: [{ message: 'Not allowed' }] })],
  ];
  const shown = [];
  for (const [label, confirmLabel, answer] of cases) {
    const { click, element, labels } = await openButtons({ answer });
    await click(label);
    await click(confirmLabel);
    shown.push(element.querySelector('span').textContent);
    assert.deepEqual(labels(), ['Request changes', 'Approve']);
  }
  assert.deepEqual(shown, [
    '401 Unauthorized',
    'New commits arrived: reload the page',
    'Not allowed',
  ]);
});

test('has no buttons on a commit', async () => {
  const { labels } = await openButtons({ appData: { project_path: 'shop/cart' } });
  assert.deepEqual(labels(), []);
});

test('lets an author request changes only as a reviewer', async () => {
  const author = 'me';
  const own = await openButtons({ decision: { author } });
  assert.equal(own.buttons()[0].disabled, true);
  assert.equal(own.buttons()[0].title, 'You cannot request changes on your own merge request');
  assert.equal(own.buttons()[1].disabled, false);
  const reviewing = await openButtons({ decision: { author, reviewers: ['UNREVIEWED'] } });
  assert.equal(reviewing.buttons()[0].disabled, false);
});
