<script lang="ts">
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import { applyEdit, EMOJIS, FORMATS, suggestChange, type WritingTool } from './writing-tools';

  interface Props {
    field?: HTMLTextAreaElement;
    suggestedLines?: string[];
    disabled: boolean;
    isEmpty: boolean;
    isPreviewing: boolean;
  }
  let { field, suggestedLines, disabled, isEmpty, isPreviewing = $bindable() }: Props = $props();

  const isLocked = $derived(disabled || isPreviewing);

  async function togglePreview() {
    isPreviewing = !isPreviewing;
    await tick();
    field?.focus();
  }

  function use({ edit }: WritingTool) {
    if (field) {
      applyEdit(field, edit(field.value.slice(field.selectionStart, field.selectionEnd)));
    }
  }

  function suggest(lines: string[]) {
    if (field) {
      // After the selected text, which must not be lost
      field.setSelectionRange(field.selectionEnd, field.selectionEnd);
      applyEdit(field, suggestChange(lines, field.value.slice(0, field.selectionEnd)));
    }
  }

  function insertEmoji(emoji: string) {
    if (field) {
      applyEdit(field, { before: emoji, content: '', after: '' });
    }
  }
</script>

<div class="tools" role="toolbar" aria-label="Writing tools">
  {#if suggestedLines}
    <button disabled={isLocked} onclick={() => suggest(suggestedLines)}>Suggest change</button>
  {/if}
  {#each FORMATS as format (format.name)}
    <button
      class="tool {format.name.toLowerCase()}"
      title={format.name}
      aria-label={format.name}
      disabled={isLocked}
      onclick={() => use(format)}
    >
      {#if format.name === 'Link'}
        <Icon name="link" />
      {:else}
        {format.name === 'Code' ? '<>' : format.name[0]}
      {/if}
    </button>
  {/each}
  <div class="emojis">
    {#each EMOJIS as { emoji, meaning } (emoji)}
      <button title={meaning} disabled={isLocked} onclick={() => insertEmoji(emoji)}>
        {emoji}
      </button>
    {/each}
  </div>
  <button class="preview" disabled={disabled || isEmpty} onclick={togglePreview}>
    {isPreviewing ? 'Write' : 'Preview'}
  </button>
</div>
