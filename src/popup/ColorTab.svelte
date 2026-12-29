<script lang="ts">
  import ColorEditor from './ColorEditor.svelte';
  import { isUsed, PALETTES, toPalette } from './palettes';
  import PaletteTile from './PaletteTile.svelte';
  import type { PopupState } from './popup-state.svelte';

  let { popup }: { popup: PopupState } = $props();

  const isKept = $derived(
    [...PALETTES, ...popup.palettes].some((palette) => isUsed(palette, popup.settings)),
  );
</script>

{#if popup.isEditing}
  <ColorEditor {popup} />
{:else}
  <div class="palettes" role="group" aria-label="Gallery">
    {#each PALETTES as palette (palette.name)}
      <PaletteTile
        {palette}
        isSelected={isUsed(palette, popup.settings)}
        onclick={() => popup.changeSettings(palette.settings)}
      />
    {/each}
  </div>

  <h2>Your combinations</h2>
  <div class="palettes" role="group" aria-label="Your combinations">
    {#each popup.palettes as palette (palette.name)}
      <div class="own">
        <PaletteTile
          {palette}
          isSelected={isUsed(palette, popup.settings)}
          onclick={() => popup.changeSettings(palette.settings)}
        />
        <button
          type="button"
          class="quiet"
          aria-label="Remove {palette.name}"
          onclick={() => popup.removePalette(palette.name)}
        >
          ✕
        </button>
      </div>
    {/each}
    {#if !isKept}
      <PaletteTile
        palette={toPalette('In use, not saved', popup.settings)}
        isSelected
        onclick={() => popup.openEditor()}
      />
    {/if}
    <button type="button" class="palette new" onclick={() => popup.openEditor()}>
      <span class="samples" aria-hidden="true">+</span>
      New combination
    </button>
  </div>
{/if}
