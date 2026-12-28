<script lang="ts">
  import type { Thread } from '../hosts/types';
  import CommentView from './CommentView.svelte';
  import Composer from './Composer.svelte';
  import { describePlace } from './describe-thread';
  import { replyPlaceOf, resolvePlaceOf, type Review } from './review.svelte';

  interface Props {
    review: Review;
    thread: Thread;
    isOnItsLine?: boolean;
    suggestedLines?: string[];
  }
  let { review, thread, isOnItsLine = true, suggestedLines }: Props = $props();

  const { conversation } = $derived(review);
  const resolvePlace = $derived(resolvePlaceOf(thread));
  const error = $derived(conversation.errorAt(resolvePlace));
  const isSending = $derived(conversation.isBusy(resolvePlace));
  const place = $derived(replyPlaceOf(thread));
  const isReplying = $derived(review.drafts.has(place));
  const where = $derived(describePlace(thread, isOnItsLine));
  const canComment = $derived(review.change?.canComment ?? false);
</script>

<div class={['thread', { resolved: thread.isResolved }]}>
  {#if where}
    <p class="range">{where}</p>
  {/if}
  {#each thread.comments as comment (comment.id)}
    <CommentView {review} {thread} {comment} />
  {/each}
  {#if isReplying}
    <Composer
      {review}
      {place}
      {suggestedLines}
      label="Reply"
      onSend={(text) => review.reply(thread, text)}
    />
  {:else if canComment || thread.canResolve}
    <div class="actions">
      {#if canComment}
        <button class="reply" onclick={() => review.write(place)}>Reply…</button>
      {/if}
      <span class="error" role="alert">{error}</span>
      {#if thread.canResolve}
        <button
          class={{ good: !thread.isResolved }}
          disabled={isSending}
          onclick={() => review.setResolved(thread, !thread.isResolved)}
        >
          {thread.isResolved ? 'Reopen' : 'Resolve'}
        </button>
      {/if}
    </div>
  {/if}
</div>
