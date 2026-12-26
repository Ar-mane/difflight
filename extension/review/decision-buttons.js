/* global createElement, findMergeRequest, readDecision, approve, revokeApproval, requestChanges */
/* exported createDecisionButtons */

const CONFIRM_DELAY_MS = 4000;
const OWN_MERGE_REQUEST = 'You cannot request changes on your own merge request';

// The other people of the merge request are told at once, so one click is not enough
function createConfirmedButton({ label, confirmLabel, ...properties }, action) {
  let timer = null;
  const reset = () => {
    clearTimeout(timer);
    timer = null;
    button.textContent = label;
    button.classList.remove('confirm');
  };
  const button = createElement(
    'button',
    {
      ...properties,
      onclick: () => {
        if (timer !== null) {
          reset();
          action();
          return;
        }
        button.textContent = confirmLabel;
        button.classList.add('confirm');
        timer = setTimeout(reset, CONFIRM_DELAY_MS);
      },
    },
    label,
  );
  return button;
}

function explainRefusal({ state, canApprove, isApproved }) {
  if (state !== 'opened') {
    return `This merge request is ${state}`;
  }
  return canApprove || isApproved ? '' : 'GitLab does not let you approve this merge request';
}

function describeChanges(decision) {
  const { canRequestChanges, hasRequestedChanges } = decision;
  const refusal = explainRefusal(decision) || (canRequestChanges ? '' : OWN_MERGE_REQUEST);
  return {
    className: hasRequestedChanges ? 'stop done' : 'stop',
    label: hasRequestedChanges ? '✓ Changes requested' : 'Request changes',
    confirmLabel: 'Confirm request?',
    disabled: refusal !== '' || hasRequestedChanges,
    title: refusal,
  };
}

function describeApproval(decision) {
  const { isApproved } = decision;
  const refusal = explainRefusal(decision);
  return {
    className: isApproved ? 'good done' : 'good',
    label: isApproved ? '✓ Approved' : 'Approve',
    confirmLabel: isApproved ? 'Remove approval?' : 'Confirm approval?',
    disabled: refusal !== '',
    title: refusal,
  };
}

function createDecisionButtons() {
  const element = createElement('div', { className: 'decision', role: 'status' });

  // Without an answer from GitLab, the review works as before, without these buttons
  const show = (mergeRequest) =>
    readDecision(mergeRequest).then(
      (decision) => showButtons(mergeRequest, decision),
      () => element.replaceChildren(),
    );

  const showButtons = (mergeRequest, decision) => {
    const send = async (action) => {
      element.querySelectorAll('button').forEach((button) => (button.disabled = true));
      const error = await action(mergeRequest).then(
        () => null,
        (reason) => reason,
      );
      await show(mergeRequest);
      if (error) {
        element.prepend(createElement('span', { title: error.message }, error.message));
      }
    };
    element.replaceChildren(
      createConfirmedButton(describeChanges(decision), () => send(requestChanges)),
      createConfirmedButton(describeApproval(decision), () =>
        send(decision.isApproved ? revokeApproval : approve),
      ),
    );
  };

  const load = async (app) => {
    element.replaceChildren();
    const mergeRequest = findMergeRequest(app);
    if (mergeRequest) {
      await show(mergeRequest);
    }
  };
  return { element, load };
}
