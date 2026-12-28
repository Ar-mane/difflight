<script lang="ts">
  import type { Review } from './review.svelte';

  let { review }: { review: Review } = $props();

  const message = $derived.by(() => {
    if (review.error) {
      return review.error;
    }
    if (review.hasNewCommits) {
      return 'There are new commits.';
    }
    return review.conversation.isLate ? 'Sent, but the site does not show it yet.' : '';
  });
</script>

{#if message}
  <div class="notice" role="status">
    <span>{message}</span>
    <button disabled={review.isLoading} onclick={review.load}>
      {review.isLoading ? 'Loading…' : 'Refresh'}
    </button>
  </div>
{/if}
