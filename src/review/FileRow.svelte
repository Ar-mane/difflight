<script lang="ts">
  import { FILE_STATUSES } from './file-status';
  import { plural } from './plural';
  import type { ReviewFile } from './review-tree';
  import type { Review } from './review.svelte';
  import ReviewedCheckbox from './ReviewedCheckbox.svelte';
  import TreeIcon from './TreeIcon.svelte';

  let { review, file }: { review: Review; file: ReviewFile } = $props();

  const isCurrent = $derived(file.path === review.currentPath);
  const status = $derived(FILE_STATUSES[file.status]);

  function keepInView(row: Element) {
    if (isCurrent) {
      row.scrollIntoView({ block: 'nearest' });
    }
  }
</script>

<div
  class={['row', `is-${file.status}`, { current: isCurrent, reviewed: file.isReviewed }]}
  {@attach keepInView}
>
  <button class="open" title={file.path} aria-current={isCurrent} onclick={() => review.open(file)}>
    <TreeIcon kind="file" name={file.name} />
    <strong>{file.name}</strong>
    {#if file.quickReason}
      <span>{file.quickReason}</span>
    {:else if review.fileView === 'list'}
      <span class="where">{file.folder.slice(0, -1)}</span>
    {/if}
    {#if review.hasDraft(file)}
      <span class="draft" title="A comment was not sent">✎</span>
    {/if}
    {#if file.openThreadCount > 0}
      <span class="threads" title={plural(file.openThreadCount, 'open thread')}>
        {file.openThreadCount}
      </span>
    {/if}
    <span class="added">+{file.added}</span>
    <span class="removed">−{file.removed}</span>
    {#if status.letter}
      <span class="status" role="img" aria-label={status.label} title={status.label}>
        {status.letter}
      </span>
    {/if}
  </button>
  <ReviewedCheckbox {review} files={[file]} label={file.path} />
</div>
