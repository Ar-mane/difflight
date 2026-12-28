<script lang="ts">
  import type { Review } from './review.svelte';

  let { review, place }: { review: Review; place: string } = $props();
</script>

<div class="thread new">
  <div class="comment">
    <strong class="content">Not sent: its line changed, or is hidden</strong>
    <p class="content written">{review.drafts.get(place)?.text}</p>
  </div>
  <div class="actions">
    <button onclick={() => review.dropDraft(place)}>Discard</button>
  </div>
</div>
