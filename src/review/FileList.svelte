<script lang="ts">
  import FileTree from './FileTree.svelte';
  import { plural } from './plural';
  import type { ReviewFile } from './review-tree';
  import type { Review } from './review.svelte';

  let { review }: { review: Review } = $props();

  const SHORTCUTS = [
    ['J', 'next'],
    ['K', 'back'],
    ['V', 'done'],
    ['N', 'thread'],
  ];

  const tree = $derived(review.findTree());
  const reviewedCount = $derived(review.files.filter((file) => file.isReviewed).length);

  function describeRemaining(files: ReviewFile[]) {
    const filesToReview = files.filter((file) => !file.isReviewed);
    if (filesToReview.length === 0) {
      return 'All reviewed.';
    }
    const filesToRead = filesToReview.filter((file) => !file.quickReason);
    if (filesToRead.length === 0) {
      return 'Only quick looks left.';
    }
    const lineCount = filesToRead.reduce((sum, file) => sum + file.added + file.removed, 0);
    return `${filesToRead.length} to read · ${plural(lineCount, 'line')}`;
  }
</script>

<nav class="files" aria-label="Files to review">
  {#if review.files.length > 0}
    <p class="progress" style:--reviewed="{(100 * reviewedCount) / review.files.length}%">
      <strong>{reviewedCount} of {review.files.length} reviewed</strong>
      <span>{describeRemaining(review.files)}</span>
    </p>
  {:else}
    <p class="progress"></p>
  {/if}
  <input
    type="text"
    placeholder="Find a file"
    aria-label="Find a file"
    bind:value={review.filter}
  />
  <div class="list">
    {#if tree.files.length > 0}
      <FileTree {review} nodes={tree.children} />
    {:else if review.files.length > 0}
      <p class="empty">No matching file.</p>
    {/if}
  </div>
  <p class="shortcuts">
    {#each SHORTCUTS as [key, label] (key)}
      <span><kbd>{key}</kbd>{label}</span>
    {/each}
  </p>
</nav>
