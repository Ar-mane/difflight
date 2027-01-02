<script lang="ts">
  import { tick } from 'svelte';
  import CopyButton from './CopyButton.svelte';
  import { countLines, findUnplacedThreads, limitHunks, MAX_DRAWN_LINES } from './diff-rows';
  import DiffHunk from './DiffHunk.svelte';
  import FileComposer from './FileComposer.svelte';
  import FilePreview from './FilePreview.svelte';
  import FileTitle from './FileTitle.svelte';
  import { hasHiddenLines } from './hidden-lines';
  import HiddenLines from './HiddenLines.svelte';
  import { filePlaceOf, linePlaceOf } from './line-range';
  import Icon from './Icon.svelte';
  import LineCounts from './LineCounts.svelte';
  import LostDraft from './LostDraft.svelte';
  import { findPreviewKind } from './preview-kind';
  import type { OpenFile, Review } from './review.svelte';
  import ThreadView from './ThreadView.svelte';
  import TreeIcon from './TreeIcon.svelte';

  let { review, file }: { review: Review; file: OpenFile } = $props();

  let isWhole = $state(false);
  let isReading = $state(false);
  let error = $state('');
  let header: HTMLElement;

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
      // Its title shows both names
      renamed: '',
      modified: '',
    }[file.status],
  );

  const isWholeFile = $derived(review.wholeFiles.has(file.path));
  const canShowWholeFile = $derived(
    !isPreview &&
      !file.note &&
      file.status !== 'added' &&
      file.status !== 'deleted' &&
      (isWholeFile || hasHiddenLines(file.hunks, review.texts.get(file.path)?.length)),
  );

  // The same line stays at the same height, unless the user is at the top: they want the start
  function keepPlace() {
    const screen = header.closest('.diff');
    const findRows = () => [...(screen?.querySelectorAll('.hunk tr:has(.number)') ?? [])];
    const nameRow = (row: Element) =>
      [...row.querySelectorAll('.number')].map((cell) => parseInt(cell.textContent)).join();
    const isSeen = (row: Element) =>
      row.getBoundingClientRect().top >= header.getBoundingClientRect().bottom;
    const row = screen?.scrollTop ? findRows().find(isSeen) : undefined;
    if (!screen || !row) {
      return () => {};
    }
    const name = nameRow(row);
    const { top } = row.getBoundingClientRect();
    return () => {
      const same = findRows().find((other) => nameRow(other) === name);
      screen.scrollTop += same ? same.getBoundingClientRect().top - top : 0;
    };
  }

  async function toggleWholeFile() {
    isReading = true;
    error = '';
    try {
      const restorePlace = keepPlace();
      await review.toggleWholeFile(file);
      await tick();
      restorePlace();
    } catch (reason) {
      error = (reason as Error).message;
    }
    isReading = false;
  }

  // In two columns, the browser selects whole rows, so both sides: only the one where it starts stays
  let selectedSide = $state('');
  function chooseSide({ target }: PointerEvent) {
    const cell = (target as Element).closest<HTMLTableCellElement>('.split .code');
    selectedSide = cell ? ['before', 'after'][cell.cellIndex >> 1]! : '';
  }

  const shownPlaces = $derived(
    new Set(file.hunks.flatMap(({ lines }) => lines.map((line) => linePlaceOf(file, line)))),
  );
  const lostDrafts = $derived(
    [...review.drafts.keys()].filter(
      (place) => place.startsWith(`line:${file.path}:`) && !shownPlaces.has(place),
    ),
  );
</script>

<div class="file" data-selected-side={selectedSide} role="presentation" onpointerdown={chooseSide}>
  <header class="file-header" bind:this={header}>
    <TreeIcon kind="file" name={file.name} />
    <FileTitle {file} />
    <CopyButton text={file.path} label="Copy the path" />
    {#if fact}
      <span class={`fact is-${file.status}`}>{fact}</span>
    {/if}
    <LineCounts {file} />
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
    {#if canShowWholeFile}
      <button
        class="whole-file"
        title={isWholeFile ? 'Show only the changes' : 'Show all the content of the file'}
        disabled={isReading}
        onclick={toggleWholeFile}
      >
        <Icon name="unfold" />
        <span>{isWholeFile ? 'Only changes' : 'Whole file'}</span>
      </button>
    {/if}
    {#if review.change?.canComment}
      <button
        class="comment-file"
        title="Comment on the whole file"
        onclick={() => review.write(filePlaceOf(file))}
      >
        <Icon name="comment" />
        <span>Comment</span>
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
      <span>{review.isOpenFileReviewed ? 'Reviewed' : 'Mark as reviewed'}</span>
    </button>
  </header>
  {#if error}
    <p class="note error" role="alert">{error}</p>
  {/if}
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
