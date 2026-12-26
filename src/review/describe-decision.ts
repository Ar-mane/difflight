import type { DecisionState } from '../hosts/types';

const OWN_MERGE_REQUEST = 'You cannot request changes on your own merge request';

function explainRefusal({ state, canApprove, isApproved }: DecisionState): string {
  if (state !== 'opened') {
    return `This merge request is ${state}`;
  }
  return canApprove || isApproved ? '' : 'GitLab does not let you approve this merge request';
}

export function describeRequest(decision: DecisionState) {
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

export function describeApproval(decision: DecisionState) {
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
