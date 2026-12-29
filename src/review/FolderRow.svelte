<script lang="ts">
  import FileTree from './FileTree.svelte';
  import { QUICK_LOOK_PATH, type Folder } from './review-tree';
  import type { Review } from './review.svelte';
  import ReviewedCheckbox from './ReviewedCheckbox.svelte';
  import TreeIcon from './TreeIcon.svelte';

  let { review, folder }: { review: Review; folder: Folder } = $props();

  const QUICK_LOOK_HINT =
    'Lock files, snapshots, generated or third-party code, moved files and whitespace changes';

  const { path, name, files } = $derived(folder);
  const isQuickLook = $derived(path === QUICK_LOOK_PATH);
  const isOpen = $derived(!review.isFolded(folder));
  const reviewedCount = $derived(files.filter((file) => file.isReviewed).length);
</script>

<div
  class={['row folder', { 'quick-look': isQuickLook, reviewed: reviewedCount === files.length }]}
>
  <button
    class="fold"
    title={isQuickLook ? QUICK_LOOK_HINT : path}
    aria-expanded={isOpen}
    onclick={() => review.toggleFolder(folder)}
  >
    {#if isQuickLook}
      <span class="icon">⚡</span>
    {:else}
      <TreeIcon kind="folder" {name} {isOpen} />
    {/if}
    <strong>{name}</strong>
    <span>{reviewedCount > 0 ? `${reviewedCount}/${files.length}` : files.length}</span>
  </button>
  <ReviewedCheckbox {review} {files} label={isQuickLook ? name : path} />
</div>
{#if isOpen}
  <FileTree {review} nodes={folder.children} />
{/if}
