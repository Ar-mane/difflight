<script lang="ts">
  import CopyButton from './CopyButton.svelte';
  import { countLines, findUnplacedThreads, limitHunks, MAX_DRAWN_LINES } from './diff-rows';
  import DiffHunk from './DiffHunk.svelte';
  import FileComposer from './FileComposer.svelte';
  import FilePreview from './FilePreview.svelte';
  import HiddenLines from './HiddenLines.svelte';
  import { filePlaceOf, linePlaceOf } from './line-range';
  import Icon from './Icon.svelte';
  import LostDraft from './LostDraft.svelte';
  import { findPreviewKind } from './preview-kind';
  import type { OpenFile, Review } from './review.svelte';
  import ThreadView from './ThreadView.svelte';
  import TreeIcon from './TreeIcon.svelte';

  let { review, file }: { review: Review; file: OpenFile } = $props();

  let isWhole = $state(false);

  const lineCount = $derived(countLines(file.hunks));
  const isCut = $derived(!isWhole && !review.foundLine && lineCount > MAX_DRAWN_LINES);
  const hunks = $derived(isCut ? limitHunks(file.hunks, MAX_DRAWN_LINES) : file.hunks);
  const preview = $derived(findPreviewKind(file));
  const isPreview = $derived(preview !== null && (!preview.hasCode || review.isPreviewing));
  const note = $derived(
    file.note || (file.hunks.length === 0 ? 'No text changed in this file.' : ''),
  );
  const fact = $derived(
    {
      added: 'New file',
      deleted: 'Deleted file',
      renamed: `Renamed from ${file.oldPath}`,
      modified: '',
    }[file.status],
  );

  const shownPlaces = $derived(
    new Set(file.hunks.flatMap(({ lines }) => lines.map((line) => linePlaceOf(file, line)))),
  );
  const lostDrafts = $derived(
    [...review.drafts.keys()].filter(
      (place) => place.startsWith(`line:${file.path}:`) && !shownPlaces.has(place),
    ),
  );
</script>

<div class="file">
  <header class="file-header">
    <TreeIcon kind="file" name={file.name} />
    <h2 title={file.path}><span>{file.folder}</span>{file.name}</h2>
    <CopyButton text={file.path} label="Copy the path" />
    {#if fact}
      <span class={`fact is-${file.status}`}>{fact}</span>
    {/if}
    <span class="added">+{file.added}</span>
    <span class="removed">−{file.removed}</span>
    {#if preview?.hasCode}
      <div class="group" role="group" aria-label="What to show">
        <button aria-pressed={!isPreview} onclick={() => (review.isPreviewing = false)}>
          Code
        </button>
        <button aria-pressed={isPreview} onclick={() => (review.isPreviewing = true)}>
          Preview
        </button>
      </div>
    {/if}
    {#if review.change?.canComment}
      <button
        class="comment-file"
        title="Comment on the whole file"
        onclick={() => review.write(filePlaceOf(file))}
      >
        <Icon name="comment" />
        Comment
      </button>
    {/if}
    <button
      class={['finish', { done: review.isOpenFileReviewed }]}
      title={review.isOpenFileReviewed
        ? 'Mark this file as not reviewed. Shortcut: X'
        : 'Mark this file as reviewed and open the next one. Shortcut: X'}
      onclick={() => review.finishFile()}
    >
      <Icon name="check" />
      {review.isOpenFileReviewed ? 'Reviewed' : 'Mark as reviewed'}
    </button>
  </header>
  {#if note && !isPreview}
    <p class="note">{note}</p>
  {/if}
  {#each findUnplacedThreads(hunks, file.threads) as thread (thread.id)}
    <ThreadView {review} {thread} isOnItsLine={false} />
  {/each}
  {#if review.drafts.has(filePlaceOf(file))}
    <FileComposer {review} {file} />
  {/if}
  {#each lostDrafts as place (place)}
    <LostDraft {review} {place} />
  {/each}
  {#if preview && isPreview}
    <FilePreview {review} {file} shows={preview.shows} />
  {:else}
    {#each hunks as hunk, index (hunk)}
      <DiffHunk {review} {file} {hunk} {index} />
    {/each}
  {/if}
  {#if isPreview}
    <!-- Nothing is hidden -->
  {:else if isCut}
    <button class="show-all" onclick={() => (isWhole = true)}>Show all {lineCount} lines</button>
  {:else}
    <div class="hunk-bar"><HiddenLines {review} {file} index={hunks.length} /></div>
  {/if}
</div>
