<script lang="ts">
  import { DEFAULT_SETTINGS } from '../lib/settings';
  import PercentSlider from './PercentSlider.svelte';
  import type { PopupState } from './popup-state.svelte';
  import Switch from './Switch.svelte';

  let { popup }: { popup: PopupState } = $props();
</script>

{#snippet option(name: Parameters<typeof Switch>[1]['name'], label: string, detail = '')}
  <label class="option">
    <span>
      {label}{#if detail}<small>{detail}</small>{/if}
    </span>
    <Switch {popup} {name} />
  </label>
{/snippet}

<h2>What Difflight marks</h2>
{@render option('markAdded', 'Added text', 'New lines and sentences')}
{@render option('markRemoved', 'Removed text', 'The same, for removed text')}
{@render option('markWholeFiles', 'Whole files', 'Entirely new or deleted')}
<h2>Review</h2>
{@render option('reviewButton', '“Review with Difflight” button', 'On merge requests and commits')}
<h2>Appearance</h2>
{@render option('bold', 'Changed words in bold')}
{@render option('underline', 'Underlined changes')}
{@render option('plainText', 'Code in a single colour')}
<PercentSlider {popup} name="zoom" label="Code size" step={5} />
<button type="button" onclick={() => popup.changeSettings(DEFAULT_SETTINGS)}>
  Reset this profile
</button>
