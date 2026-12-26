<script lang="ts">
  import type { Settings } from '../lib/settings';
  import DiffView from './DiffView.svelte';
  import FileList from './FileList.svelte';
  import Resizer from './Resizer.svelte';
  import type { Review } from './review.svelte';
  import TitleBar from './TitleBar.svelte';

  let { review, onLeave }: { review: Review; onLeave: () => void } = $props();

  let filesWidth = $state(0);

  const fade = (colour: string, opacity: number) =>
    `color-mix(in srgb, ${colour} ${opacity}%, transparent)`;

  const readColours = (settings: Settings) => ({
    '--added-word': settings.addedBg,
    '--added-word-text': settings.addedFg,
    '--removed-word': settings.removedBg,
    '--removed-word-text': settings.removedFg,
    '--added-line': fade(settings.addedLine, settings.addedLineOpacity),
    '--removed-line': fade(settings.removedLine, settings.removedLineOpacity),
    '--word-weight': settings.bold ? '600' : 'inherit',
    '--word-line': settings.underline ? 'underline' : 'none',
    '--zoom': settings.zoom / 100,
  });

  const style = $derived(
    Object.entries({ ...readColours(review.settings), '--files-width': `${filesWidth}px` })
      .map(([name, value]) => `${name}: ${value}`)
      .join('; '),
  );
</script>

<div class="screen" {style}>
  <TitleBar {review} {onLeave} />
  <FileList {review} />
  <!-- A new element for each file starts at the top -->
  {#key review.currentPath}
    <main class="diff" tabindex="-1">
      {#if review.error}
        <p class="message error">{review.error}</p>
      {:else if !review.change}
        <p class="message">Loading the changes…</p>
      {:else if review.openFile}
        <DiffView {review} file={review.openFile} />
      {:else}
        <p class="message">Nothing changed here.</p>
      {/if}
    </main>
  {/key}
  <Resizer bind:width={filesWidth} />
</div>
