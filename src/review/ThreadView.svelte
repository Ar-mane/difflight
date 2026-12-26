<script lang="ts">
  import type { Thread } from '../hosts/types';
  import CommentView from './CommentView.svelte';
  import Composer from './Composer.svelte';
  import { describeThread } from './describe-thread';
  import { replyPlaceOf, type Review } from './review.svelte';

  interface Props {
    review: Review;
    thread: Thread;
    suggestedLines?: string[];
  }
  let { review, thread, suggestedLines }: Props = $props();

  let error = $state('');
  let isSending = $state(false);

  const place = $derived(replyPlaceOf(thread));
  const isReplying = $derived(review.drafts.has(place));
  const canComment = $derived(review.change?.canComment ?? false);

  async function toggleResolved() {
    isSending = true;
    error = '';
    await review
      .setResolved(thread, !thread.isResolved)
      .catch((reason) => (error = reason.message));
    isSending = false;
  }

  function scrollWhenAsked(view: Element) {
    if (review.threadToShow === thread.id) {
      view.scrollIntoView({ block: 'start' });
      review.threadToShow = '';
    }
  }
</script>

<!-- A resolved thread starts folded: its one line tells who spoke -->
<details
  class={['thread', { resolved: thread.isResolved }]}
  open={!thread.isResolved || isReplying}
  {@attach scrollWhenAsked}
>
  <summary>{describeThread(thread)}</summary>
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
      <span class="error" role="alert">{error}</span>
      {#if canComment}
        <button onclick={() => review.write(place)}>Reply</button>
      {/if}
      {#if thread.canResolve}
        <button class={{ good: !thread.isResolved }} disabled={isSending} onclick={toggleResolved}>
          {thread.isResolved ? 'Reopen' : 'Resolve'}
        </button>
      {/if}
    </div>
  {/if}
</details>
