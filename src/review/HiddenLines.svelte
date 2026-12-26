<script lang="ts">
  import { findGap, REVEALED_LINES, type Direction } from './hidden-lines';
  import type { OpenFile, Review } from './review.svelte';

  interface Props {
    review: Review;
    file: OpenFile;
    /** The hunk that follows. After the last one, how many there are. */
    index: number;
  }
  let { review, file, index }: Props = $props();

  let error = $state('');

  const isWholeAlready = $derived(file.status === 'added' || file.status === 'deleted');
  const size = $derived(
    isWholeAlready ? 0 : findGap(file.hunks, index, review.texts.get(file.path)?.length).size,
  );

  async function reveal(direction: Direction) {
    error = '';
    await review
      .revealLines(file, { index, direction })
      .catch((reason) => (error = reason.message));
  }
</script>

{#if size > 0}
  <span class="hidden-lines">
    {#if size <= REVEALED_LINES}
      <button onclick={() => reveal('down')}>
        ↕ Show {size === 1 ? 'the hidden line' : `${size} hidden lines`}
      </button>
    {:else}
      {#if index > 0}
        <button onclick={() => reveal('down')}>↓ {REVEALED_LINES} more lines</button>
      {/if}
      {#if index < file.hunks.length}
        <button onclick={() => reveal('up')}>↑ {REVEALED_LINES} more lines</button>
      {/if}
    {/if}
    <span class="error" role="alert">{error}</span>
  </span>
{/if}
