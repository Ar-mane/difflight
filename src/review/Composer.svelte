<script lang="ts">
  import ConfirmedButton from './ConfirmedButton.svelte';
  import type { Review } from './review.svelte';
  import { createSafeContent } from './safe-html';
  import WritingTools from './WritingTools.svelte';

  interface Props {
    review: Review;
    place: string;
    label: string;
    /** What is written there before any change. */
    original?: string;
    /** What a suggestion would replace, when it can. */
    suggestedLines?: string[];
    onSend: (text: string) => Promise<unknown>;
  }
  let { review, place, label, original = '', suggestedLines, onSend }: Props = $props();

  let field = $state<HTMLTextAreaElement>();
  let isPreviewing = $state(false);

  const text = $derived(review.drafts.get(place)?.text ?? '');
  const isEmpty = $derived(text.trim() === '');
  const isUntouched = $derived(isEmpty || text === original);
  const isSending = $derived(review.conversation.isBusy(place));
  const error = $derived(review.conversation.errorAt(place));

  const preview = $derived(isPreviewing ? review.preview(text) : null);

  const close = () => review.dropDraft(place);

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !isEmpty) {
      event.preventDefault();
      onSend(text);
    } else if (event.key === 'Escape' && isUntouched) {
      close();
    }
  }

  function focusWhenAsked(element: HTMLElement) {
    if (review.placeToFocus === place) {
      element.focus();
      review.placeToFocus = '';
    }
  }
</script>

<div class="composer">
  <WritingTools {field} {suggestedLines} disabled={isSending} {isEmpty} bind:isPreviewing />
  <textarea
    hidden={isPreviewing}
    rows="3"
    placeholder="Write a comment, Markdown works"
    aria-label="Comment"
    disabled={isSending}
    onkeydown={handleKey}
    bind:this={field}
    {@attach focusWhenAsked}
    bind:value={() => text, (value) => review.changeDraft(place, value)}></textarea>
  {#if preview}
    <div class="previewed" aria-live="polite">
      {#await preview}
        Loading the preview…
      {:then html}
        <div
          class="content"
          {@attach (element) => element.replaceChildren(createSafeContent(html))}
        ></div>
      {:catch reason}
        <span class="error">{reason.message}</span>
      {/await}
    </div>
  {/if}
  <div class="actions">
    <span class="error" role="alert">{error}</span>
    {#if isUntouched}
      <button onclick={close}>Cancel</button>
    {:else}
      <ConfirmedButton
        label="Cancel"
        confirmLabel="Discard it?"
        className="cancel"
        title="Close without sending"
        disabled={isSending}
        onConfirm={close}
      />
    {/if}
    <button
      class="primary"
      title="Ctrl + Enter"
      disabled={isSending || isEmpty}
      onclick={() => onSend(text)}
    >
      {isSending ? 'Sending…' : label}
    </button>
  </div>
</div>
