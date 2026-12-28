<script lang="ts">
  import { countLines, findUnplacedThreads, limitHunks, MAX_DRAWN_LINES } from './diff-rows';
  import DiffHunk from './DiffHunk.svelte';
  import HiddenLines from './HiddenLines.svelte';
  import { linePlaceOf } from './line-range';
  import LostDraft from './LostDraft.svelte';
  import type { OpenFile, Review } from './review.svelte';
  import ThreadView from './ThreadView.svelte';

  let { review, file }: { review: Review; file: OpenFile } = $props();

  let isWhole = $state(false);

  const lineCount = $derived(countLines(file.hunks));
  const isCut = $derived(!isWhole && lineCount > MAX_DRAWN_LINES);
  const hunks = $derived(isCut ? limitHunks(file.hunks, MAX_DRAWN_LINES) : file.hunks);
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
    <h2>{file.path}</h2>
    <span>{fact}</span>
    <span class="added">+{file.added}</span>
    <span class="removed">−{file.removed}</span>
  </header>
  {#if note}
    <p class="note">{note}</p>
  {/if}
  {#each findUnplacedThreads(file.hunks, file.threads) as thread (thread.id)}
    <ThreadView {review} {thread} isOnItsLine={false} />
  {/each}
  {#each lostDrafts as place (place)}
    <LostDraft {review} {place} />
  {/each}
  {#each hunks as hunk, index (hunk)}
    <DiffHunk {review} {file} {hunk} {index} />
  {/each}
  {#if isCut}
    <button class="show-all" onclick={() => (isWhole = true)}>Show all {lineCount} lines</button>
  {:else}
    <div class="hunk-bar"><HiddenLines {review} {file} index={hunks.length} /></div>
  {/if}
</div>
