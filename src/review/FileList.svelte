<script lang="ts">
  import CodeMatches from './CodeMatches.svelte';
  import FileTree from './FileTree.svelte';
  import Icon from './Icon.svelte';
  import { plural } from './plural';
  import type { FileView, ReviewFile } from './review-tree';
  import type { Review } from './review.svelte';
  import { SECTION_FILE } from './sections';

  let { review }: { review: Review } = $props();

  const SHORTCUTS = [
    ['N', 'next'],
    ['B', 'previous'],
    ['X', 'reviewed'],
  ];

  const FILE_VIEWS: { view: FileView; label: string }[] = [
    { view: 'tree', label: 'Folders' },
    { view: 'list', label: 'Files only' },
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
  <div class="find">
    <div class="search-field">
      <Icon name="search" />
      <input
        type="text"
        placeholder="Find a file or code"
        aria-label="Find a file or changed code"
        bind:value={review.filter}
      />
    </div>
    {#if review.hasOwnSections}
      <div class="group">
        <button
          title="Sections of the project"
          aria-label="Sections of the project"
          aria-pressed={review.isSplit}
          onclick={() => review.toggleSections()}
        >
          <Icon name="sections" />
        </button>
      </div>
    {/if}
    <div class="group" role="group" aria-label="Show the files as">
      {#each FILE_VIEWS as { view, label } (view)}
        <button
          title={label}
          aria-label={label}
          aria-pressed={review.fileView === view}
          onclick={() => review.setFileView(view)}
        >
          <Icon name={view} />
        </button>
      {/each}
    </div>
  </div>
  {#if review.projectRules.mistakes.length > 0}
    <div class="mistakes" role="status">
      <strong>{SECTION_FILE} has a mistake</strong>
      {#each review.projectRules.mistakes as mistake (mistake)}
        <p>{mistake}</p>
      {/each}
    </div>
  {/if}
  <div class="list">
    {#if tree.files.length > 0}
      <FileTree {review} nodes={tree.children} />
    {:else if review.files.length > 0}
      <p class="empty">No matching file.</p>
    {/if}
    <CodeMatches {review} />
  </div>
  <p class="shortcuts">
    {#each SHORTCUTS as [key, label] (key)}
      <span><kbd>{key}</kbd>{label}</span>
    {/each}
  </p>
</nav>
