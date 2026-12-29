<script lang="ts">
  import type { ReviewFile } from './review-tree';
  import type { Review } from './review.svelte';

  let { review, files, label }: { review: Review; files: ReviewFile[]; label: string } = $props();

  const isReviewed = $derived(files.every((file) => file.isReviewed));
  const isStarted = $derived(files.some((file) => file.isReviewed));
</script>

<button
  class="check"
  role="checkbox"
  aria-checked={isStarted && !isReviewed ? 'mixed' : isReviewed}
  aria-label="{label} reviewed"
  title={isReviewed ? 'Mark as not reviewed' : 'Mark as reviewed'}
  onclick={() => review.toggleReviewed(files)}
></button>
