/* global createElement, createSafeContent, createComposer */
/* exported createThreadView, replyPlaceOf */

const DATE_FORMAT = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });
const AGE_FORMAT = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'short' });
const AGE_UNITS = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
];

const replyPlaceOf = ({ id }) => `reply:${id}`;

function describeAge(date) {
  const seconds = (new Date(date) - Date.now()) / 1000;
  const [unit, size] = AGE_UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? [];
  return unit ? AGE_FORMAT.format(Math.round(seconds / size), unit) : 'now';
}

function createComment({ author, html, date }) {
  const picture = author.picture
    ? createElement('img', { className: 'avatar', src: author.picture, alt: '' })
    : createElement('span', { className: 'avatar' }, author.name[0]);
  return createElement(
    'article',
    { className: 'comment' },
    picture,
    createElement('strong', {}, author.name),
    createElement(
      'time',
      { dateTime: date, title: DATE_FORMAT.format(new Date(date)) },
      describeAge(date),
    ),
    createSafeContent(html),
  );
}

function createThreadActions(thread, { drafts, canComment, actions }) {
  const place = replyPlaceOf(thread);
  if (drafts.has(place)) {
    return createComposer({
      place,
      label: 'Reply',
      drafts,
      onSend: (text) => actions.reply(thread, text),
      onClose: actions.showDiff,
    });
  }
  const error = createElement('span', { className: 'error', role: 'alert' });
  const resolveButton = createElement(
    'button',
    {
      className: thread.isResolved ? '' : 'good',
      hidden: !thread.canResolve,
      onclick: async () => {
        resolveButton.disabled = true;
        await actions.setResolved(thread, !thread.isResolved).catch((reason) => {
          error.textContent = reason.message;
          resolveButton.disabled = false;
        });
      },
    },
    thread.isResolved ? 'Reopen' : 'Resolve',
  );
  const replyButton = createElement(
    'button',
    { hidden: !canComment, onclick: () => actions.openComposer(place) },
    'Reply',
  );
  return createElement('div', { className: 'actions' }, error, replyButton, resolveButton);
}

function describeThread({ isResolved, isOutdated, line, comments }) {
  const names = [...new Set(comments.map(({ author }) => author.name))].join(', ');
  const place = isOutdated ? 'on an older version' : `line ${line}`;
  const state = isResolved ? '✓ Resolved' : 'Open';
  return `${state} · ${names}${line ? ` · ${place}` : ''}`;
}

// A resolved thread starts folded: its one line tells who spoke
function createThreadView(thread, options) {
  const className = thread.isResolved ? 'thread resolved' : 'thread';
  const view = createElement(
    'details',
    { className, open: !thread.isResolved || options.drafts.has(replyPlaceOf(thread)) },
    createElement('summary', {}, describeThread(thread)),
    ...thread.comments.map(createComment),
    createThreadActions(thread, options),
  );
  view.dataset.thread = thread.id;
  return view;
}
