/* global GITLAB, createElement */
/* exported addCommentEmojis, removeCommentEmojis */

const COMMENT_EMOJIS = [
  { emoji: '👍', meaning: 'Agreed' },
  { emoji: '🎉', meaning: 'Well done' },
  { emoji: '❤️', meaning: 'Love it' },
  { emoji: '🚀', meaning: 'Ready to ship' },
  { emoji: '😄', meaning: 'Funny' },
  { emoji: '👀', meaning: 'Have a look' },
  { emoji: '🤔', meaning: 'Not sure' },
  { emoji: '💡', meaning: 'Idea' },
  { emoji: '⚠️', meaning: 'Careful' },
  { emoji: '🐛', meaning: 'Bug' },
];

function insertEmoji(form, emoji) {
  const textarea = form.querySelector(GITLAB.commentText);
  if (!textarea) {
    return;
  }
  textarea.setRangeText(emoji, textarea.selectionStart, textarea.selectionEnd, 'end');
  // GitLab keeps its own copy of the text, and updates it on this event
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
  textarea.focus();
}

function createEmojiRow(form) {
  const buttons = COMMENT_EMOJIS.map(({ emoji, meaning }) =>
    createElement(
      'button',
      { type: 'button', title: meaning, onclick: () => insertEmoji(form, emoji) },
      emoji,
    ),
  );
  return createElement('div', { className: 'difflight-emojis' }, ...buttons);
}

function addCommentEmojis(app) {
  for (const form of app.querySelectorAll(GITLAB.commentForm)) {
    if (!form.querySelector('.difflight-emojis')) {
      form.append(createEmojiRow(form));
    }
  }
}

function removeCommentEmojis() {
  document.querySelectorAll('.difflight-emojis').forEach((row) => row.remove());
}
