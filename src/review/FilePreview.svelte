<script lang="ts">
  import type { FileVersion } from '../hosts/types';
  import type { Drawing } from './draw-schema';
  import PictureView from './PictureView.svelte';
  import type { PreviewKind } from './preview-kind';
  import type { OpenFile, Review } from './review.svelte';
  import { createSafeContent } from './safe-html';
  import SchemaView from './SchemaView.svelte';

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
    const isLong = shows === 'markdown' || shows === 'page';
    const isAlone = isLong && review.layout === 'unified';
    return file.status === 'added' || isAlone ? [after] : [before, after];
  });

  const drawings = $derived(
    shows === 'schema' ? versions.map((version) => review.drawSchema(version)) : [],
  );
  async function drawBoth(index: number): Promise<[Drawing | undefined, Drawing | undefined]> {
    const other = drawings[1 - index]?.catch(() => undefined);
    return [await drawings[index], await other];
  }
</script>

{#snippet loading()}
  <p class="note">Loading the preview…</p>
{/snippet}

{#snippet failure(reason: Error)}
  <p class="note error">{reason.message}</p>
{/snippet}

<div class={['file-preview', review.layout]}>
  {#each versions as version, index (version.side)}
    <section class={['version', shows, version.side]}>
      <h3>{version.side === 'old' ? 'Before' : 'After'}</h3>
      {#if shows === 'picture'}
        {#await review.findAddress(version) then address}
          <PictureView {address} name={version.path} />
        {:catch reason}
          {@render failure(reason)}
        {/await}
      {:else if shows === 'schema'}
        {#await drawBoth(index)}
          {@render loading()}
        {:then [drawing, other]}
          {#if drawing}
            <SchemaView {drawing} {other} />
          {/if}
        {:catch reason}
          {@render failure(reason)}
        {/await}
      {:else if shows === 'page'}
        {#await review.readPage(version)}
          {@render loading()}
        {:then page}
          <!-- No script, no form and no window. The same origin only lets it load private pictures -->
          <iframe title={version.path} sandbox="allow-same-origin" srcdoc={page}></iframe>
        {:catch reason}
          {@render failure(reason)}
        {/await}
      {:else}
        {#await review.renderFile(version)}
          {@render loading()}
        {:then { html, address }}
          <div
            class="content"
            {@attach (element) => element.replaceChildren(createSafeContent(html, address))}
          ></div>
        {:catch reason}
          {@render failure(reason)}
        {/await}
      {/if}
    </section>
  {/each}
</div>
