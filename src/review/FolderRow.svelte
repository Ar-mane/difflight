<script lang="ts">
  import FileTree from './FileTree.svelte';
  import { QUICK_LOOK_PATH, type Folder } from './review-tree';
  import type { Review } from './review.svelte';
  import ReviewedCheckbox from './ReviewedCheckbox.svelte';
  import { SAME_CHANGE_PATH } from './same-change';
  import TreeIcon from './TreeIcon.svelte';

  let { review, folder }: { review: Review; folder: Folder } = $props();

  const GROUPS: Record<string, { icon: string; hint: string }> = {
    [QUICK_LOOK_PATH]: {
      icon: '⚡',
      hint: 'Lock files, snapshots, generated or third-party code, moved files and whitespace changes',
    },
    [SAME_CHANGE_PATH]: {
      icon: '≡',
      hint: 'Exactly the same lines added and removed in several files: read one, then tick them all',
    },
  };

  const { path, name, files } = $derived(folder);
  const group = $derived(GROUPS[path]);
  // A group of files with the same change is named after its first line
  const isRealFolder = $derived(!path.startsWith('//'));
  const isOpen = $derived(!review.isFolded(folder));
  const reviewedCount = $derived(files.filter((file) => file.isReviewed).length);
</script>

<div class={['row folder', { 'quick-look': group, reviewed: reviewedCount === files.length }]}>
  <button
    class="fold"
    title={group?.hint ?? (isRealFolder ? path : name)}
    aria-expanded={isOpen}
    onclick={() => review.toggleFolder(folder)}
  >
    {#if group}
      <span class="icon">{group.icon}</span>
    {:else if isRealFolder}
      <TreeIcon kind="folder" {name} {isOpen} />
    {/if}
    <strong>{name}</strong>
    <span>{reviewedCount > 0 ? `${reviewedCount}/${files.length}` : files.length}</span>
  </button>
  <ReviewedCheckbox {review} {files} label={isRealFolder ? path : name} />
</div>
{#if isOpen}
  <FileTree {review} nodes={folder.children} />
{/if}
