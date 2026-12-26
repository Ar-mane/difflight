<script lang="ts">
  import type { Change, Decision, DecisionState } from '../hosts/types';
  import ConfirmedButton from './ConfirmedButton.svelte';
  import { describeApproval, describeRequest } from './describe-decision';

  let { decision, change }: { decision: Decision; change: Change } = $props();

  let answer = $state.raw<DecisionState | null>(null);
  let error = $state('');
  let isSending = $state(false);

  const request = $derived(answer && describeRequest(answer));
  const approval = $derived(answer && describeApproval(answer));

  // Without an answer, the review works as before, without these buttons
  async function refresh() {
    answer = await decision.read().catch(() => null);
  }

  async function send(action: (change: Change) => Promise<unknown>) {
    isSending = true;
    error = '';
    await action(change).catch((reason) => (error = reason.message));
    await refresh();
    isSending = false;
  }

  refresh();
</script>

<div class="decision" role="status">
  {#if answer && request && approval}
    {#if error}
      <span title={error}>{error}</span>
    {/if}
    <ConfirmedButton
      {...request}
      disabled={isSending || request.disabled}
      onConfirm={() => send(decision.requestChanges)}
    />
    <ConfirmedButton
      {...approval}
      disabled={isSending || approval.disabled}
      onConfirm={() => send(answer?.isApproved ? decision.revokeApproval : decision.approve)}
    />
  {/if}
</div>
