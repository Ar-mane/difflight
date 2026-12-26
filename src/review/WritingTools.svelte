<script lang="ts">
  import { applyEdit, EMOJIS, FORMATS, suggestChange, type WritingTool } from './writing-tools';

  interface Props {
    field?: HTMLTextAreaElement;
    suggestedLines?: string[];
    disabled: boolean;
  }
  let { field, suggestedLines, disabled }: Props = $props();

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
    <button {disabled} onclick={() => suggest(suggestedLines)}>Suggest change</button>
  {/if}
  {#each FORMATS as format (format.name)}
    <button
      class="tool {format.name.toLowerCase()}"
      title={format.name}
      aria-label={format.name}
      {disabled}
      onclick={() => use(format)}
    >
      {#if format.name === 'Link'}
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M6 10l4-4M7 4.5l1.5-1.5a3.2 3.2 0 0 1 4.5 4.5L11.5 9M9 11.5l-1.5 1.5a3.2 3.2 0 0 1-4.5-4.5L4.5 7"
          />
        </svg>
      {:else}
        {format.name === 'Code' ? '<>' : format.name[0]}
      {/if}
    </button>
  {/each}
  <div class="emojis">
    {#each EMOJIS as { emoji, meaning } (emoji)}
      <button title={meaning} {disabled} onclick={() => insertEmoji(emoji)}>{emoji}</button>
    {/each}
  </div>
</div>
