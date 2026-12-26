/* global createElement, createDecisionButtons, createZoomButtons */
/* exported createTitleBar */

const LAYOUTS = [
  { layout: 'unified', label: 'Unified' },
  { layout: 'split', label: 'Split' },
];

function createLayoutSwitch(actions) {
  const buttons = LAYOUTS.map(({ layout, label }) =>
    createElement(
      'button',
      { value: layout, title: 'Change layout (S)', onclick: () => actions.setLayout(layout) },
      label,
    ),
  );
  const element = createElement(
    'div',
    { className: 'group', role: 'group', ariaLabel: 'Layout of the diff' },
    ...buttons,
  );
  const show = (layout) =>
    buttons.forEach((button) => (button.ariaPressed = String(button.value === layout)));
  return { element, show };
}

function createTitleBar(actions) {
  const reference = createElement('span', { className: 'reference' });
  const title = createElement('strong');
  const branches = createElement('span', { className: 'branches' });
  const layoutSwitch = createLayoutSwitch(actions);
  const zoom = createZoomButtons();
  const decision = createDecisionButtons();
  const readOnly = createElement('span', { className: 'read-only', hidden: true }, 'Read only');
  const finishButton = createElement('button', { className: 'finish', onclick: actions.finish });

  const element = createElement(
    'header',
    { className: 'bar' },
    createElement('button', { onclick: actions.leave }, 'Leave review'),
    createElement('h1', {}, reference, title, branches),
    layoutSwitch.element,
    zoom.element,
    createElement('button', { onclick: actions.toggleFullScreen }, 'Full screen'),
    readOnly,
    decision.element,
    finishButton,
  );

  const showChange = (change, changeDecision) => {
    reference.textContent = change.reference;
    title.textContent = change.title;
    title.title = change.title;
    branches.textContent = change.branches;
    readOnly.hidden = change.canComment;
    if (changeDecision) {
      decision.show(changeDecision, change);
    }
  };
  const showFinish = (isReviewed) => {
    const label = isReviewed ? 'Mark as not reviewed' : 'Reviewed, next';
    finishButton.classList.toggle('done', isReviewed);
    finishButton.replaceChildren(label, createElement('kbd', {}, 'V'));
  };
  return { element, showChange, showFinish, showLayout: layoutSwitch.show, showZoom: zoom.show };
}
