<script lang="ts">
  import type { Comment, Thread } from '../hosts/types';
  import Composer from './Composer.svelte';
  import ConfirmedButton from './ConfirmedButton.svelte';
  import { describeAge, describeDate } from './describe-thread';
  import { editPlaceOf, type Review } from './review.svelte';
  import { createSafeContent } from './safe-html';
  import SuggestionView from './SuggestionView.svelte';

  interface Props {
    review: Review;
    thread: Thread;
    comment: Comment;
  }
  let { review, thread, comment }: Props = $props();

  let error = $state('');
  let isDeleting = $state(false);

  const place = $derived(editPlaceOf(comment));

  async function remove() {
    isDeleting = true;
    await review.deleteComment(thread, comment).catch((reason) => (error = reason.message));
    isDeleting = false;
  }

  const showContent = (html: string) => (element: Element) =>
    element.replaceChildren(createSafeContent(html));
</script>

<article class="comment">
  {#if comment.author.picture}
    <img class="avatar" src={comment.author.picture} alt="" />
  {:else}
    <span class="avatar">{comment.author.name[0]}</span>
  {/if}
  <strong>{comment.author.name}</strong>
  <time datetime={comment.date} title={describeDate(comment.date)}>
    {describeAge(comment.date)}
  </time>
  {#if review.drafts.has(place)}
    <div class="edited">
      <Composer
        {review}
        {place}
        label="Save"
        onSend={(text) => review.editComment(thread, comment, text)}
      />
    </div>
  {:else}
    {#if comment.canEdit}
      <span class="own">
        <button onclick={() => review.write(place, { text: comment.text })}>Edit</button>
        <ConfirmedButton
          label="Delete"
          confirmLabel="Delete it?"
          className="delete"
          title="Delete this comment for everyone"
          disabled={isDeleting}
          onConfirm={remove}
        />
      </span>
    {/if}
    <div class="content" {@attach showContent(comment.html)}></div>
    {#each comment.suggestions as suggestion (suggestion.id)}
      <SuggestionView {review} {suggestion} />
    {/each}
    {#if error}
      <span class="content error" role="alert">{error}</span>
    {/if}
  {/if}
</article>
