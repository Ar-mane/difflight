<script lang="ts">
  import { DEFAULT_SETTINGS, MAX_QUICK_LOOK_LENGTH } from '../lib/settings';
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

<h2>Text to bring out</h2>
<div class="rows">
  {@render option(
    'markAdded',
    'New lines and sentences',
    'Not only the words changed inside a line',
  )}
  {@render option('markRemoved', 'Deleted lines and sentences', 'The same, for removed text')}
  {@render option(
    'markWholeFiles',
    'All the text of new or deleted files',
    'Off, only their lines are coloured',
  )}
</div>
<h2>Look of the code</h2>
<div class="rows">
  {@render option('bold', 'Changed words in bold')}
  {@render option('underline', 'Changed words underlined')}
  {@render option(
    'plainText',
    'Code in one colour',
    'Without the colours of the language, only the changes stand out',
  )}
  <PercentSlider {popup} name="zoom" label="Text size" step={5} />
</div>
<h2>Review mode</h2>
<div class="rows">
  {@render option(
    'reviewButton',
    '“Review with Difflight” button on the page',
    'Off, review mode is hidden',
  )}
  <label class="option patterns">
    <span>
      Files to look at quickly
      <small>Paste names or folders: one per line, or with commas between them</small>
    </span>
    <textarea
      rows="4"
      placeholder="*.Designer.cs, docs/*"
      spellcheck="false"
      maxlength={MAX_QUICK_LOOK_LENGTH}
      value={popup.settings.quickLook}
      oninput={({ currentTarget }) => popup.changeSettings({ quickLook: currentTarget.value })}
    ></textarea>
  </label>
</div>
<button type="button" class="quiet" onclick={() => popup.changeSettings(DEFAULT_SETTINGS)}>
  Reset colours and options
</button>
