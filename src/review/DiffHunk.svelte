<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Hunk, Line, Thread } from '../hosts/types';
  import { findHunkChanges } from './changed-words';
  import {
    colourHunk,
    createRows,
    describeHunk,
    findDiscussions,
    type Discussion,
  } from './diff-rows';
  import HiddenLines from './HiddenLines.svelte';
  import { findFirstLine, findRange, linePlaceOf, readNewTexts } from './line-range';
  import { LineSelection } from './line-selection.svelte';
  import LineComposer from './LineComposer.svelte';
  import type { OpenFile, Review } from './review.svelte';
  import { findLanguage, markSegments } from './syntax';
  import ThreadView from './ThreadView.svelte';

  interface Props {
    review: Review;
    file: OpenFile;
    hunk: Hunk;
    index: number;
  }
  let { review, file, hunk, index: hunkIndex }: Props = $props();

  const COLUMNS = {
    unified: ['number', 'number', 'code'],
    split: ['number', 'code', 'number', 'code'],
  };

  const { settings, layout } = $derived(review);
  const canComment = $derived(review.change?.canComment ?? false);
  const title = $derived(describeHunk(hunk));
  const rows = $derived(
    createRows(hunk.lines, layout).map((row) => ({
      row,
      discussions: findDiscussions(row, file.threads),
    })),
  );

  const language = $derived(settings.plainText ? null : findLanguage(file.name));
  const coloured = $derived(colourHunk(hunk.lines, language));

  const isMarked = $derived(
    settings.markWholeFiles || (file.status !== 'added' && file.status !== 'deleted'),
  );
  const { markAdded, markRemoved } = $derived(settings);
  const changes = $derived(
    isMarked ? findHunkChanges(hunk.lines, { added: markAdded, removed: markRemoved }) : new Map(),
  );

  const isWriting = (line?: Line) =>
    line !== undefined && review.drafts.has(linePlaceOf(file, line));
  function findDraftRange(line: Line) {
    const from = review.drafts.get(linePlaceOf(file, line))?.from;
    const first = hunk.lines.find((other) => linePlaceOf(file, other) === from);
    return findRange(hunk.lines, line, first);
  }
  const findThreadRange = (thread: Thread, line: Line) =>
    findRange(hunk.lines, line, findFirstLine(hunk.lines, thread));

  const selection = new LineSelection(
    () => hunk.lines,
    (range) => {
      const [first, last] = [range[0], range.at(-1)];
      if (first && last) {
        const from = first === last ? undefined : linePlaceOf(file, first);
        review.write(linePlaceOf(file, last), { from });
      }
    },
  );
  onDestroy(selection.stop);

  const chosenLines = $derived(
    new Set([...selection.range, ...hunk.lines.filter(isWriting).flatMap(findDraftRange)]),
  );

  const isFound = (row: (Line | undefined)[]) => row.some((line) => line === review.foundLine);
  const hasContent = ({ threads, line }: Discussion) => threads.length > 0 || isWriting(line);
</script>

{#snippet numberCell(
  line: Line,
  number: number | null,
  { hasButton = true, side = 0 as 0 | 1 } = {},
)}
  <td class={['number', line.kind, { chosen: chosenLines.has(line) }]}>
    {number}{#if canComment && hasButton && number !== null}<button
        class="add"
        title="Comment on line {number}, or drag to choose several"
        aria-label="Comment on line {number}"
        onpointerdown={({ button }) => button === 0 && selection.start(line, side)}
        onclick={({ detail: clickCount }) =>
          // A click of the mouse is the end of a drag. This one comes from the keyboard
          clickCount === 0 && review.write(linePlaceOf(file, line))}
      >
        +
      </button>{/if}
  </td>
{/snippet}

<!-- Without its <br>, a blank line is left out of a copy -->
{#snippet codeCell(line: Line)}
  <td class="code {line.kind}">
    {#if !line.text}<br
      />{/if}{#each markSegments(coloured.get(line) ?? [], changes.get(line)) as segment, index (index)}{#if segment.isChanged}<mark
          class={segment.className}
        >
          {segment.text}
        </mark>{:else}<span class={segment.className}>{segment.text}</span>{/if}{/each}
  </td>
{/snippet}

{#snippet splitCells(line: Line | undefined, side: 0 | 1)}
  {#if line}
    {@render numberCell(line, side === 0 ? line.oldLine : line.newLine, { side })}
    {@render codeCell(line)}
  {:else}
    <td class="number empty"></td>
    <td class="code empty"></td>
  {/if}
{/snippet}

{#snippet discussionCell({ threads, line }: Discussion, colspan: number)}
  <td {colspan}>
    {#each threads as thread (thread.id)}<ThreadView
        {review}
        {thread}
        suggestedLines={line && readNewTexts(findThreadRange(thread, line))}
      />{/each}{#if line && isWriting(line)}<LineComposer
        {review}
        {file}
        {line}
        range={findDraftRange(line)}
      />{/if}
  </td>
{/snippet}

<section class="hunk">
  <header class="hunk-bar">
    <HiddenLines {review} {file} index={hunkIndex} />
    {#if title}
      <h3>{title}</h3>
    {/if}
  </header>
  <table class={[layout, { dragging: selection.isDragging }]}>
    <colgroup>
      {#each COLUMNS[layout] as column, index (index)}
        <col class={column} />
      {/each}
    </colgroup>
    <tbody>
      {#each rows as { row, discussions }, index (index)}
        <tr
          class={{ found: isFound(row) }}
          onpointerenter={(event) => selection.extendTo(row, event)}
          {@attach isFound(row) && review.scrollToFound}
        >
          {#if row.length === 1}
            <!-- One button per line is enough -->
            {@render numberCell(row[0], row[0].oldLine, { hasButton: row[0].newLine === null })}
            {@render numberCell(row[0], row[0].newLine)}
            {@render codeCell(row[0])}
          {:else}
            {@render splitCells(row[0], 0)}
            {@render splitCells(row[1], 1)}
          {/if}
        </tr>
        {#if discussions.some(hasContent)}
          <tr class="discussions">
            {#each discussions as discussion, sideIndex (sideIndex)}
              {@render discussionCell(discussion, COLUMNS[layout].length / discussions.length)}
            {/each}
          </tr>
        {/if}
      {/each}
    </tbody>
  </table>
</section>
