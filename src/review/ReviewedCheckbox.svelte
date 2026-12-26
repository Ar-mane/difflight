<script lang="ts">
  import type { ReviewFile } from './review-tree';
  import type { Review } from './review.svelte';

  let { review, files, label }: { review: Review; files: ReviewFile[]; label: string } = $props();

  function readState(): 'true' | 'false' | 'mixed' {
    if (files.every((file) => file.isReviewed)) {
      return 'true';
    }
    return files.some((file) => file.isReviewed) ? 'mixed' : 'false';
  }
</script>

<button
  class="check"
  role="checkbox"
  aria-checked={readState()}
  aria-label="{label} reviewed"
  onclick={() => review.toggleReviewed(files)}
></button>
