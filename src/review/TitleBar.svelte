<script lang="ts">
  import { NUMBER_LIMITS } from '../lib/settings';
  import DecisionButtons from './DecisionButtons.svelte';
  import Icon from './Icon.svelte';
  import type { Layout, Review } from './review.svelte';
  import { changeZoom, resetZoom } from './zoom';

  let { review, onLeave }: { review: Review; onLeave: () => void } = $props();

  const LAYOUTS: { layout: Layout; label: string }[] = [
    { layout: 'unified', label: 'Unified' },
    { layout: 'split', label: 'Split' },
  ];

  const change = $derived(review.change);
  const zoom = $derived(review.settings.zoom);

  function toggleFullScreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  }
</script>

<header class="bar">
  <button onclick={onLeave}>Leave review</button>
  <h1>
    <span class="reference">{change?.reference}</span>
    <strong title={change?.title}>{change?.title}</strong>
    <span class="branches">{change?.branches}</span>
  </h1>
  <div class="group" role="group" aria-label="Layout of the diff">
    {#each LAYOUTS as { layout, label } (layout)}
      <button aria-pressed={review.layout === layout} onclick={() => review.setLayout(layout)}>
        {label}
      </button>
    {/each}
  </div>
  <div class="zoom" role="group" aria-label="Code size">
    <button
      title="Smaller code"
      aria-label="Smaller code"
      disabled={zoom <= NUMBER_LIMITS.zoom.min}
      onclick={() => changeZoom(-1)}
    >
      −
    </button>
    <button class="size" title="Back to the normal size" onclick={resetZoom}>{zoom}%</button>
    <button
      title="Larger code"
      aria-label="Larger code"
      disabled={zoom >= NUMBER_LIMITS.zoom.max}
      onclick={() => changeZoom(1)}
    >
      +
    </button>
  </div>
  <button onclick={toggleFullScreen}>Full screen</button>
  {#if change && !change.canComment}
    <span class="read-only">Read only</span>
  {/if}
  {#if change && review.source.decision}
    <DecisionButtons {change} decision={review.source.decision} />
  {/if}
  {#if review.openFile}
    <button
      class={['finish', { done: review.isOpenFileReviewed }]}
      title={review.isOpenFileReviewed
        ? 'Mark this file as not reviewed. Shortcut: X'
        : 'Mark this file as reviewed and open the next one. Shortcut: X'}
      onclick={() => review.finishFile()}
    >
      {#if !review.isOpenFileReviewed}
        <Icon name="check" />
      {/if}
      {review.isOpenFileReviewed ? 'Undo' : 'Reviewed'}
      <kbd>X</kbd>
    </button>
  {/if}
</header>
