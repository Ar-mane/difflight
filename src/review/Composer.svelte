<script lang="ts">
  import type { Review } from './review.svelte';
  import WritingTools from './WritingTools.svelte';

  interface Props {
    review: Review;
    place: string;
    label: string;
    /** What a suggestion would replace, when it can. */
    suggestedLines?: string[];
    onSend: (text: string) => Promise<unknown>;
  }
  let { review, place, label, suggestedLines, onSend }: Props = $props();

  let field = $state<HTMLTextAreaElement>();
  let error = $state('');
  let isSending = $state(false);

  const text = $derived(review.drafts.get(place)?.text ?? '');
  const isEmpty = $derived(text.trim() === '');

  const close = () => review.dropDraft(place);

  async function send() {
    isSending = true;
    try {
      await onSend(text);
      close();
    } catch (reason) {
      error = `Not sent: ${(reason as Error).message}`;
    }
    isSending = false;
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !isEmpty) {
      event.preventDefault();
      send();
    } else if (event.key === 'Escape' && isEmpty) {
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
  <WritingTools {field} {suggestedLines} disabled={isSending} />
  <textarea
    rows="3"
    placeholder="Write a comment, Markdown works"
    aria-label="Comment"
    disabled={isSending}
    onkeydown={handleKey}
    bind:this={field}
    {@attach focusWhenAsked}
    bind:value={() => text, (value) => review.changeDraft(place, value)}></textarea>
  <div class="actions">
    <span class="error" role="alert">{error}</span>
    <button onclick={close}>Cancel</button>
    <button class="primary" title="Ctrl + Enter" disabled={isSending || isEmpty} onclick={send}>
      {label}
    </button>
  </div>
</div>
