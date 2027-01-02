<script lang="ts">
  import FileTree from './FileTree.svelte';
  import Icon from './Icon.svelte';
  import { OTHER_FILES_PATH, QUICK_LOOK_PATH, type Folder } from './review-tree';
  import type { Review } from './review.svelte';
  import ReviewedCheckbox from './ReviewedCheckbox.svelte';
  import TreeIcon from './TreeIcon.svelte';

  let { review, folder, depth }: { review: Review; folder: Folder; depth: number } = $props();

  const HINTS: Record<string, string> = $derived({
    [QUICK_LOOK_PATH]: review.projectRules.isQuickLook
      ? 'What the project finds quick to read'
      : 'Lock files, snapshots, generated or third-party code, moved files and whitespace changes',
    [OTHER_FILES_PATH]: 'The files that are in no section of the project',
  });

  const { path, name, title, files, section } = $derived(folder);
  const isQuickLook = $derived(path === QUICK_LOOK_PATH);
  const isSection = $derived(
    section !== undefined ||
      path === OTHER_FILES_PATH ||
      (isQuickLook && review.hasOwnSections && review.isSplit),
  );
  const isOpen = $derived(!review.isFolded(folder));
  const reviewedCount = $derived(files.filter((file) => file.isReviewed).length);
</script>

<div
  class={[
    'row folder',
    section?.color && `is-${section.color}`,
    {
      'quick-look': isQuickLook,
      section: isSection,
      'is-focused': section?.isFocused,
      reviewed: reviewedCount === files.length,
    },
  ]}
>
  <button
    class="fold"
    title={HINTS[path] ?? title}
    aria-expanded={isOpen}
    onclick={() => review.toggleFolder(folder)}
  >
    {#if isQuickLook}
      <span class="icon">⚡</span>
    {:else if isSection}
      <span class={['icon', { emoji: section?.emoji }]}>
        {#if section?.emoji}
          {section.emoji}
        {:else}
          <Icon name={section?.icon ?? 'folder'} drawing={section?.drawing} />
        {/if}
      </span>
    {:else}
      <TreeIcon kind="folder" {name} {isOpen} />
    {/if}
    <strong>{name}</strong>
    <span class="file-count">
      ({reviewedCount > 0 ? `${reviewedCount}/${files.length}` : files.length})
    </span>
  </button>
  <ReviewedCheckbox {review} {files} label={title} />
</div>
{#if isOpen}
  <FileTree {review} nodes={folder.children} depth={depth + 1} />
{/if}
