<script lang="ts">
  import type { Change, Decision, DecisionState } from '../hosts/types';
  import Composer from './Composer.svelte';
  import ConfirmedButton from './ConfirmedButton.svelte';
  import { REFRESH_DELAYS_MS, wait } from './conversation.svelte';
  import { describeApproval, describeRequest } from './describe-decision';
  import { REQUEST_PLACE, type Review } from './review.svelte';

  interface Props {
    review: Review;
    decision: Decision;
    change: Change;
    /** Every file is reviewed: the answer is the next step. */
    isReady: boolean;
  }
  let { review, decision, change, isReady }: Props = $props();

  let answer = $state.raw<DecisionState | null>(null);
  let error = $state('');
  let isSending = $state(false);

  const request = $derived(answer && describeRequest(answer));
  const approval = $derived(answer && describeApproval(answer));

  // Without an answer, the review works as before, without these buttons
  async function refresh(isUpToDate: (state: DecisionState) => boolean = () => true) {
    for (const delay of REFRESH_DELAYS_MS) {
      await wait(delay);
      answer = await decision.read(change).catch(() => null);
      if (!answer || isUpToDate(answer)) {
        return;
      }
    }
  }

  async function toggleApproval() {
    const isApproved = !answer?.isApproved;
    isSending = true;
    error = '';
    await (isApproved ? decision.approve(change) : decision.revokeApproval()).catch(
      (reason) => (error = reason.message),
    );
    await refresh((state) => error !== '' || state.isApproved === isApproved);
    isSending = false;
  }

  async function requestChanges(text: string) {
    isSending = true;
    const isSent = await review.requestChanges(text);
    await refresh((state) => !isSent || state.hasRequestedChanges);
    isSending = false;
  }

  refresh();
</script>

<div class={['decision', { 'is-ready': isReady }]} role="status">
  {#if request && approval}
    {#if error}
      <span title={error}>{error}</span>
    {/if}
    <button
      class={request.className}
      title={request.title}
      disabled={isSending || request.isDisabled}
      onclick={() => review.write(REQUEST_PLACE)}
    >
      {request.label}
    </button>
    <ConfirmedButton
      className={approval.className}
      label={approval.label}
      confirmLabel={approval.confirmLabel}
      title={approval.title}
      disabled={isSending || approval.isDisabled}
      onConfirm={toggleApproval}
    />
  {/if}
</div>
{#if review.drafts.has(REQUEST_PLACE)}
  <div class="thread new request-changes" role="dialog" aria-label="Request changes">
    <p class="range">What has to change?</p>
    <Composer {review} place={REQUEST_PLACE} label="Request changes" onSend={requestChanges} />
  </div>
{/if}
