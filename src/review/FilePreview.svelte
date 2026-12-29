<script lang="ts">
  import type { FileVersion } from '../hosts/types';
  import PictureView from './PictureView.svelte';
  import type { PreviewKind } from './preview-kind';
  import type { OpenFile, Review } from './review.svelte';
  import { createSafeContent } from './safe-html';

  interface Props {
    review: Review;
    file: OpenFile;
    shows: PreviewKind['shows'];
  }
  let { review, file, shows }: Props = $props();

  const before = $derived<FileVersion>({ path: file.oldPath, side: 'old' });
  const after = $derived<FileVersion>({ path: file.path, side: 'new' });
  const versions = $derived.by(() => {
    if (file.status === 'deleted') {
      return [before];
    }
    // One under the other, two long texts are too far apart to compare
    const isAlone = shows === 'markdown' && review.layout === 'unified';
    return file.status === 'added' || isAlone ? [after] : [before, after];
  });
</script>

<div class={['file-preview', review.layout]}>
  {#each versions as version (version.side)}
    <section class={['version', shows]}>
      <h3>{version.side === 'old' ? 'Before' : 'After'}</h3>
      {#if shows === 'picture'}
        {#await review.findAddress(version) then address}
          <PictureView {address} name={version.path} />
        {:catch reason}
          <p class="note error">{reason.message}</p>
        {/await}
      {:else}
        {#await review.renderFile(version)}
          <p class="note">Loading the preview…</p>
        {:then { html, address }}
          <div
            class="content"
            {@attach (element) => element.replaceChildren(createSafeContent(html, address))}
          ></div>
        {:catch reason}
          <p class="note error">{reason.message}</p>
        {/await}
      {/if}
    </section>
  {/each}
</div>
