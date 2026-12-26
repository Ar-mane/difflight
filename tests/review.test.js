import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createFakeChrome, settle } from './helpers/fake-chrome.js';
import { reviewPage } from './helpers/gitlab-pages.js';
import { loadScripts } from './helpers/load-scripts.js';

const SCRIPTS = [
  'shared/create-element.js',
  'shared/gitlab-selectors.js',
  'shared/settings.js',
  'review/quick-look.js',
  'review/review-files.js',
  'review/review-tree.js',
  'review/review-page-css.js',
  'review/review-comment-css.js',
  'review/comment-emojis.js',
  'review/review-panel-css.js',
  'review/tree-icon.js',
  'review/review-resizer.js',
  'review/review-decision.js',
  'review/decision-buttons.js',
  'review/diff-zoom.js',
  'review/review-panel.js',
  'review/review-mode.js',
];
const FILES = [{ path: 'src/cart.js', added: 5 }, { path: 'src/taxes.js' }, { path: 'README.md' }];
const CHECKBOX = '<input type="checkbox" data-viewed-checkbox>';

function openPage(files = FILES, { hash = '' } = {}) {
  const { chrome, stored } = createFakeChrome();
  const read = loadScripts(SCRIPTS, {
    globals: { chrome },
    html: reviewPage(files),
    url: `https://gitlab.test/merge_requests/12/diffs${hash}`,
  });
  const window = read('window');
  const { document } = window;
  window.Element.prototype.checkVisibility = () => true;
  window.Element.prototype.scrollIntoView = () => {};

  const update = (settings = { reviewButton: true, enabled: true, zoom: 100 }) =>
    read('updateReview')(settings);
  const panel = () => document.querySelector('difflight-review')?.shadowRoot;
  const readAll = (selector) =>
    [...panel().querySelectorAll(selector)].map((element) => element.textContent);
  const press = (key, target = document.body, options = {}) =>
    target.dispatchEvent(
      new window.KeyboardEvent('keydown', { key, bubbles: true, composed: true, ...options }),
    );
  read('startReview')();
  update();
  const askFromPopup = () => {
    let answer;
    chrome.runtime.onMessage.emit('enter-review', {}, (value) => (answer = value));
    return answer;
  };
  return { document, window, stored, update, panel, readAll, press, askFromPopup };
}

function startReview(...options) {
  const page = openPage(...options);
  page.document.querySelector('#difflight-review-button').click();
  const readCurrent = () => page.readAll('.current .open strong')[0];
  const readShown = () =>
    [...page.document.querySelectorAll('[data-difflight-current]')].map(({ id }) => id[0]);
  return { ...page, readCurrent, readShown };
}

test('waits for the user before it changes the page', () => {
  const { document, panel } = openPage();
  assert.equal(panel(), undefined);
  assert.equal(document.documentElement.hasAttribute('data-difflight-review'), false);
});

test('shows one file, the title and what is left to review', () => {
  const { readAll, readCurrent, readShown } = startReview();
  assert.deepEqual(readAll('h1'), ['Add taxes (!12)']);
  assert.deepEqual(readAll('.progress strong'), ['0 of 3 reviewed']);
  assert.deepEqual(readAll('.progress span'), ['3 to read · 7 lines']);
  assert.equal(readCurrent(), 'cart.js');
  assert.deepEqual(readShown(), ['0']);
});

test('widens the list by dragging its edge, and remembers the width', () => {
  const { document, window, panel } = startReview();
  const readWidth = () =>
    document.documentElement.style.getPropertyValue('--difflight-files-width');
  const resizer = panel().querySelector('.resizer');
  let isHeld = false;
  resizer.setPointerCapture = () => (isHeld = true);
  resizer.hasPointerCapture = () => isHeld;
  const point = (type, clientX) =>
    resizer.dispatchEvent(new window.MouseEvent(type, { clientX, bubbles: true }));

  point('pointermove', 500);
  assert.equal(readWidth(), '320px');
  point('pointerdown', 320);
  point('pointermove', 500);
  assert.equal(readWidth(), '500px');
  assert.equal(window.localStorage.getItem('difflight-files-width'), '500');
  point('pointermove', 5);
  assert.equal(readWidth(), '240px');
  point('dblclick', 5);
  assert.equal(readWidth(), '320px');
});

test('widens the list with the arrow keys', () => {
  const { document, panel, press } = startReview();
  press('ArrowRight', panel().querySelector('.resizer'));
  assert.equal(document.documentElement.style.getPropertyValue('--difflight-files-width'), '340px');
});

test('does not count the size of an image as lines', () => {
  const { readAll } = startReview([
    { path: 'cart.js', added: '1,205' },
    { path: 'logo.png', added: '24.8 KiB' },
  ]);
  assert.deepEqual(readAll('.progress span'), ['2 to read · 1205 lines']);
});

test('starts with the file of a link to a line', () => {
  const { readCurrent } = startReview(FILES, { hash: '#line_111111111_4' });
  assert.equal(readCurrent(), 'taxes.js');
});

test('moves between files with J and K, without going past the ends', () => {
  const { press, readCurrent } = startReview();
  press('k');
  assert.equal(readCurrent(), 'cart.js');
  press('j');
  press('j');
  press('j');
  assert.equal(readCurrent(), 'README.md');
});

test('marks a file as reviewed with V and opens the next one to review', () => {
  const { press, readAll, readCurrent } = startReview();
  press('j');
  press('v');
  assert.equal(readCurrent(), 'README.md');
  press('v');
  assert.equal(readCurrent(), 'cart.js');
  assert.deepEqual(readAll('.progress strong'), ['2 of 3 reviewed']);
  press('v');
  assert.deepEqual(readAll('.progress span'), ['All reviewed.']);
});

test('sweeps the highlighter across the progress as files are reviewed', () => {
  const { panel, press } = startReview([{ path: 'a.js' }, { path: 'b.js' }]);
  const readProgress = () =>
    panel().querySelector('.progress').style.getPropertyValue('--reviewed');
  assert.equal(readProgress(), '0%');
  press('v');
  assert.equal(readProgress(), '50%');
});

test('puts a reviewed file back in the list to review', () => {
  const { press, panel, readAll, readCurrent } = startReview();
  press('v');
  panel().querySelector('.reviewed .open').click();
  press('v');
  assert.equal(readCurrent(), 'cart.js');
  assert.deepEqual(readAll('.progress strong'), ['0 of 3 reviewed']);
});

test("uses GitLab's own checkbox when the user can change it", () => {
  const { document, press, readAll, window } = startReview([
    { path: 'a.js', checkbox: CHECKBOX },
    { path: 'b.js', checkbox: CHECKBOX },
  ]);
  const [first, second] = document.querySelectorAll('[data-viewed-checkbox]');
  press('v');
  assert.equal(first.checked, true);
  assert.equal(window.localStorage.length, 0);
  second.click();
  assert.deepEqual(readAll('.progress strong'), ['2 of 2 reviewed']);
});

test('remembers reviewed files itself when GitLab does not', () => {
  const { press, window } = startReview([
    { path: 'a.js', checkbox: '<input type="checkbox" data-viewed-checkbox disabled>' },
    { path: 'b.js' },
  ]);
  press('v');
  const remembered = JSON.parse(window.localStorage.getItem('difflight-reviewed'));
  assert.deepEqual([...remembered], ['review-000000000']);
});

test('unfolds a file that GitLab folded', () => {
  const page = openPage([{ path: 'a.js', isFolded: true }]);
  let clicks = 0;
  page.document.querySelector('[data-closed]').addEventListener('click', () => clicks++);
  page.document.querySelector('#difflight-review-button').click();
  assert.equal(clicks, 1);
});

test('keeps the current file unfolded once it is reviewed, so that it can be commented', () => {
  const { document, panel, press } = startReview([{ path: 'a.js', checkbox: CHECKBOX }]);
  const article = document.querySelector('diff-file article');
  const fold = () => article.setAttribute('data-collapsed', '');
  document.querySelector('[data-viewed-checkbox]').addEventListener('change', fold);
  document
    .querySelector('[data-closed]')
    .addEventListener('click', () => article.removeAttribute('data-collapsed'));
  press('v');
  assert.equal(article.hasAttribute('data-collapsed'), false);

  panel().querySelector('.bar button').click();
  fold();
  document.querySelector('#difflight-review-button').click();
  assert.equal(article.hasAttribute('data-collapsed'), false);
});

test('goes from thread to thread across files with N, and unfolds them', () => {
  const { document, press, readAll, readCurrent } = startReview([
    { path: 'a.js' },
    { path: 'b.js', threads: 2 },
    { path: 'c.js', threads: 1 },
  ]);
  const unfolded = [];
  document.querySelectorAll('[data-gutter-toggle] button').forEach((button, index) => {
    button.addEventListener('click', () => unfolded.push(index));
  });
  assert.deepEqual(readAll('.threads'), ['2', '1']);
  press('n');
  assert.equal(readCurrent(), 'b.js');
  press('n');
  press('n');
  assert.equal(readCurrent(), 'c.js');
  press('n');
  assert.equal(readCurrent(), 'b.js');
  assert.deepEqual(unfolded, [0, 1, 2, 0]);
});

test('does not count the box of a new comment as a thread', () => {
  const { document, panel, update } = startReview([{ path: 'a.js' }]);
  document
    .querySelector('diff-file table')
    .insertAdjacentHTML('beforeend', '<tr data-discussion-row><td><form></form></td></tr>');
  update();
  assert.equal(panel().querySelector('.threads'), null);
});

test('leaves the keys alone while the user writes a comment', () => {
  const { document, press, readCurrent } = startReview();
  const comment = document.createElement('textarea');
  document.body.append(comment);
  press('j', comment);
  press('j', document.body, { ctrlKey: true });
  assert.equal(readCurrent(), 'cart.js');
});

test('finds a file by its path', () => {
  const { panel, readAll, window } = startReview();
  const filter = panel().querySelector('input');
  const type = (text) => {
    filter.value = text;
    filter.dispatchEvent(new window.Event('input'));
  };
  type('TAX');
  assert.deepEqual(readAll('.open strong'), ['taxes.js']);
  type('nothing');
  assert.deepEqual(readAll('.empty'), ['No matching file.']);
});

test('keeps the current file when GitLab draws the files again', () => {
  const { document, press, readShown, update } = startReview();
  press('j');
  const old = document.querySelector('[data-difflight-current]');
  const redrawn = old.cloneNode(true);
  redrawn.removeAttribute('data-difflight-current');
  old.replaceWith(redrawn);
  update();
  assert.deepEqual(readShown(), ['1']);
});

test('does not draw the list again when nothing changed, to keep clicks', () => {
  const { panel, update } = startReview();
  const item = panel().querySelector('li');
  update();
  assert.equal(panel().querySelector('li'), item);
});

test('stays in review after a reload, until the user leaves', () => {
  const { document, panel, update, window } = startReview();
  assert.equal(window.sessionStorage.getItem('difflight-review'), 'on');
  panel().querySelector('.bar button').click();
  update();
  assert.equal(panel(), undefined);
  assert.equal(document.documentElement.hasAttribute('data-difflight-review'), false);
});

test('starts from the pop-up, even without the button in the page', () => {
  const { askFromPopup, document, panel, update } = openPage();
  update({ reviewButton: false });
  assert.equal(document.querySelector('#difflight-review-button'), null);
  assert.equal(askFromPopup(), true);
  assert.ok(panel());
});

test('tells the pop-up when the page has no diff', () => {
  const { askFromPopup, document, window } = openPage();
  document.querySelector('.rd-app').remove();
  assert.equal(askFromPopup(), false);
  assert.equal(window.sessionStorage.length, 0);
});

test('keeps its button in view while the user scrolls', () => {
  const { document } = openPage();
  const button = document.querySelector('#difflight-review-button');
  assert.equal(button.parentElement, document.body);
  assert.equal(button.style.position, 'fixed');
});

const NESTED_FILES = [
  { path: 'docs/source/a.md' },
  { path: 'src/cart/b.js' },
  { path: 'src/cart/c.js' },
  { path: 'src/d.js' },
];

test('shows a tree, with folders that only hold a folder on one line', () => {
  const { readAll } = startReview(NESTED_FILES);
  assert.deepEqual(readAll('.fold strong'), ['docs/source', 'src', 'cart']);
  assert.deepEqual(readAll('.fold span'), ['0/1', '0/3', '0/2']);
});

test('puts the reviewed files at the top of their folder, and J and K follow', () => {
  const { press, readAll, readCurrent } = startReview(NESTED_FILES);
  press('j');
  press('j');
  press('v');
  assert.deepEqual(readAll('.open strong'), ['a.md', 'c.js', 'b.js', 'd.js']);
  assert.equal(readCurrent(), 'd.js');
  press('k');
  assert.equal(readCurrent(), 'b.js');
});

test('checks a whole folder, then unchecks it', () => {
  const { panel, press, readAll } = startReview(NESTED_FILES);
  const findFolder = (name) =>
    [...panel().querySelectorAll('.folder')].find((row) => row.textContent.startsWith(name));
  const readCheck = (name) => findFolder(name).querySelector('.check').ariaChecked;
  press('j');
  press('v');
  assert.equal(readCheck('src'), 'mixed');
  findFolder('src').querySelector('.check').click();
  assert.equal(readCheck('src'), 'true');
  assert.deepEqual(readAll('.progress strong'), ['3 of 4 reviewed']);
  findFolder('src').querySelector('.check').click();
  assert.equal(readCheck('src'), 'false');
});

test('folds a folder, and unfolds it for a search or to open its file', () => {
  const { panel, press, readAll, readCurrent, window } = startReview(NESTED_FILES);
  const foldSource = () => panel().querySelectorAll('.fold')[1].click();
  foldSource();
  assert.deepEqual(readAll('.open strong'), ['a.md']);
  const filter = panel().querySelector('input');
  filter.value = 'cart';
  filter.dispatchEvent(new window.Event('input'));
  assert.deepEqual(readAll('.open strong'), ['b.js', 'c.js']);
  filter.value = '';
  filter.dispatchEvent(new window.Event('input'));
  press('j');
  assert.equal(readCurrent(), 'b.js');
});

const WHITESPACE_NOTICE = 'File changed. Contains only whitespace changes.';
const QUICK_FILES = [
  { path: 'pnpm-lock.yaml', added: 900 },
  { path: 'src/a.js' },
  { path: 'src/new/b.js', oldPath: 'src/b.js', added: 0, notice: 'File moved.' },
  { path: 'src/c.js', notice: WHITESPACE_NOTICE },
  { path: 'src/d.js' },
];

test('keeps the files that need no careful read in a folded group at the end', () => {
  const { panel, readAll, readCurrent } = startReview(QUICK_FILES);
  assert.equal(readCurrent(), 'a.js');
  assert.deepEqual(readAll('.progress span'), ['2 to read · 2 lines']);
  assert.deepEqual(readAll('.fold strong'), ['src', 'Quick look']);
  assert.deepEqual(readAll('.open strong'), ['a.js', 'd.js']);
  panel().querySelector('.quick-look .fold').click();
  assert.deepEqual(readAll('.open strong'), ['a.js', 'd.js', 'pnpm-lock.yaml', 'b.js', 'c.js']);
  assert.deepEqual(readAll('.open strong + span:not([class])'), [
    'lock file',
    'moved',
    'whitespace',
  ]);
});

test('ticks the whole quick look group at once', () => {
  const { panel, readAll } = startReview(QUICK_FILES);
  panel().querySelector('.quick-look .check').click();
  assert.deepEqual(readAll('.progress strong'), ['3 of 5 reviewed']);
  assert.deepEqual(readAll('.progress span'), ['2 to read · 2 lines']);
});

test('opens the quick files last with V', () => {
  const { press, readAll, readCurrent } = startReview(QUICK_FILES);
  press('v');
  assert.equal(readCurrent(), 'd.js');
  press('v');
  assert.equal(readCurrent(), 'pnpm-lock.yaml');
  assert.deepEqual(readAll('.progress span'), ['Only quick looks left.']);
});

test('keeps a careful read for files with a comment, or where indentation matters', () => {
  const { readAll } = startReview([
    { path: 'yarn.lock', threads: 1 },
    { path: 'main.py', notice: WHITESPACE_NOTICE },
    { path: 'moved.js', oldPath: 'old.js', added: 3 },
    { path: 'src/lock.js' },
  ]);
  assert.deepEqual(readAll('.fold strong'), ['src']);
});

test('keeps a whitespace file in its group once GitLab shows its changes', () => {
  const { document, panel, readAll, update } = startReview(QUICK_FILES);
  document.querySelectorAll('.rd-no-preview-body')[1].remove();
  update();
  panel().querySelector('.quick-look .fold').click();
  assert.ok(readAll('.open strong').indexOf('c.js') > 1);
  assert.deepEqual(readAll('.quick-look .fold span:last-child'), ['0/3']);
});

test('knows the usual lock files, snapshots, generated and third-party code', () => {
  const reasons = {
    'lock file': ['go.sum', 'api/Cargo.lock', 'package-lock.json', '.terraform.lock.hcl'],
    snapshot: ['a/__snapshots__/b.js.snap', 'e2e/cart.spec.js-snapshots/a.png'],
    generated: ['app.min.js', 'api.pb.go', 'user_pb2.py', 'schema.generated.ts', 'x.g.dart'],
    'third-party': ['vendor/github.com/a/b.go'],
  };
  for (const [reason, paths] of Object.entries(reasons)) {
    for (const path of paths) {
      const { panel, readAll } = startReview([{ path: 'a.js' }, { path }]);
      panel().querySelector('.quick-look .fold').click();
      assert.deepEqual(readAll('.open strong + span:not([class])'), [reason], path);
    }
  }
});

function openCommentBox() {
  const page = startReview([{ path: 'a.js' }]);
  page.document
    .querySelector('diff-file table')
    .insertAdjacentHTML(
      'beforeend',
      '<tr data-discussion-row><td><div data-note-form><textarea></textarea></div></td></tr>',
    );
  page.update();
  const textarea = page.document.querySelector('textarea');
  const pick = (emoji) =>
    [...page.document.querySelectorAll('.difflight-emojis button')]
      .find((button) => button.textContent === emoji)
      .click();
  return { ...page, textarea, pick };
}

test('adds an emoji where the user is writing, and tells GitLab about the text', () => {
  const { document, pick, textarea } = openCommentBox();
  const heard = [];
  document.addEventListener('input', () => heard.push(textarea.value));
  textarea.value = 'Nice idea';
  textarea.setSelectionRange(4, 4);
  pick('🎉');
  pick('🚀');
  assert.equal(textarea.value, 'Nice🎉🚀 idea');
  assert.deepEqual(heard, ['Nice🎉 idea', 'Nice🎉🚀 idea']);
});

test('adds the emojis once to each comment box', () => {
  const { document, update } = openCommentBox();
  update();
  assert.equal(document.querySelectorAll('.difflight-emojis').length, 1);
});

test('leaves no emojis in an open comment box after the review', () => {
  const { document, panel } = openCommentBox();
  [...panel().querySelectorAll('button')]
    .find((button) => button.textContent === 'Leave review')
    .click();
  assert.equal(document.querySelector('.difflight-emojis'), null);
  assert.ok(document.querySelector('[data-note-form] textarea'));
});

test('changes the size of the code in the profile, with buttons or keys', async () => {
  const { panel, press, stored } = startReview();
  const [smaller, size, larger] = panel().querySelectorAll('.zoom button');
  const readZoom = async () => {
    await settle();
    return stored['profile:Default'].zoom;
  };
  larger.click();
  larger.click();
  assert.equal(await readZoom(), 120);
  smaller.click();
  assert.equal(await readZoom(), 110);
  press('+');
  assert.equal(await readZoom(), 120);
  size.click();
  assert.equal(await readZoom(), 100);
  '-----'.split('').forEach((key) => press(key));
  assert.equal(await readZoom(), 80);
});

test('shows the size of the code, and its limits', () => {
  const { panel, readAll, update } = startReview();
  const settings = { reviewButton: true, enabled: true, zoom: 100 };
  const readDisabled = () =>
    [...panel().querySelectorAll('.zoom button')].map((button) => button.disabled);
  assert.deepEqual(readAll('.zoom .size'), ['100%']);
  update({ ...settings, zoom: 160 });
  assert.deepEqual(readAll('.zoom .size'), ['160%']);
  assert.deepEqual(readDisabled(), [false, false, true]);
  update({ ...settings, enabled: false });
  assert.equal(panel().querySelector('.zoom').hidden, true);
});
