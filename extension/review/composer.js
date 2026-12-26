/* global createElement */
/* exported createComposer */

function createTextField({ place, drafts }, onInput) {
  const field = createElement('textarea', {
    value: drafts.get(place),
    placeholder: 'Write a comment, Markdown works',
    ariaLabel: 'Comment',
    rows: 3,
    oninput: () => {
      drafts.set(place, field.value);
      onInput();
    },
  });
  field.dataset.place = place;
  return field;
}

/** Drafts are kept by place, so that a comment being written survives a change of file. */
function createComposer({ place, label, drafts, onSend, onClose }) {
  const error = createElement('span', { className: 'error', role: 'alert' });
  const isEmpty = () => field.value.trim() === '';
  const setSending = (isSending) => {
    field.disabled = isSending;
    sendButton.disabled = isSending || isEmpty();
  };
  const field = createTextField({ place, drafts }, () => setSending(false));
  const close = () => {
    drafts.delete(place);
    onClose();
  };
  const send = async () => {
    setSending(true);
    try {
      await onSend(field.value);
      close();
    } catch (reason) {
      error.textContent = `Not sent: ${reason.message}`;
      setSending(false);
    }
  };
  const sendButton = createElement(
    'button',
    { className: 'primary', title: 'Ctrl + Enter', disabled: isEmpty(), onclick: send },
    label,
  );
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      sendButton.click();
    } else if (event.key === 'Escape' && isEmpty()) {
      close();
    }
  });
  const cancelButton = createElement('button', { onclick: close }, 'Cancel');
  const buttons = createElement('div', { className: 'actions' }, error, cancelButton, sendButton);
  return createElement('div', { className: 'composer' }, field, buttons);
}
