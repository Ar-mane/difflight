import type { DecisionState } from '../hosts/types';

export const describeRequest = ({ hasRequestedChanges, requestRefusal }: DecisionState) => ({
  className: hasRequestedChanges ? 'stop done' : 'stop',
  label: hasRequestedChanges ? '✓ Changes requested' : 'Request changes',
  isDisabled: requestRefusal !== '' || hasRequestedChanges,
  title: requestRefusal,
});

export const describeApproval = ({ isApproved, approvalRefusal }: DecisionState) => ({
  className: isApproved ? 'good done' : 'good',
  label: isApproved ? '✓ Approved' : 'Approve',
  confirmLabel: isApproved ? 'Remove approval?' : 'Confirm approval?',
  isDisabled: approvalRefusal !== '',
  title: approvalRefusal,
});
