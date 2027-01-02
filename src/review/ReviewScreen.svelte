<script lang="ts">
  import type { OpenRequest } from '../hosts/types';
  import type { Settings } from '../lib/settings';
  import CommentRail from './CommentRail.svelte';
  import DiffView from './DiffView.svelte';
  import FileList from './FileList.svelte';
  import LoadingCode from './LoadingCode.svelte';
  import Notice from './Notice.svelte';
  import RequestPanel from './RequestPanel.svelte';
  import Resizer from './Resizer.svelte';
  import type { Review } from './review.svelte';
  import TitleBar from './TitleBar.svelte';

  interface Props {
    review: Review;
    onLeave: () => void;
    onChoose: (request: OpenRequest) => void;
  }
  let { review, onLeave, onChoose }: Props = $props();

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
    '--resolved': settings.resolved,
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
  {#if review.picker.isOpen}
    <RequestPanel picker={review.picker} current={review.change?.reference} {onChoose} />
  {/if}
  <!-- A new element for each file starts at the top -->
  {#key review.currentPath}
    <main class="diff" tabindex="-1">
      {#if !review.change}
        {#if review.error}
          <div class="message" role="alert">
            <p class="error">{review.error}</p>
            <button class="show-all" onclick={review.load}>Try again</button>
          </div>
        {:else if review.isLoading}
          <LoadingCode />
        {:else}
          <div class="message">
            <p>Nothing is chosen yet.</p>
            {#if !review.picker.isOpen}
              <button class="show-all" onclick={review.picker.open}>Choose what to review</button>
            {/if}
          </div>
        {/if}
      {:else if review.openFile}
        <DiffView {review} file={review.openFile} />
      {:else}
        <p class="message">Nothing changed here.</p>
      {/if}
    </main>
  {/key}
  <CommentRail {review} />
  {#if review.change}
    <Notice {review} />
  {/if}
  <Resizer bind:width={filesWidth} />
</div>
