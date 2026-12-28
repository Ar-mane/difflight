<script lang="ts">
  import type { Comment, Thread } from '../hosts/types';
  import Composer from './Composer.svelte';
  import ConfirmedButton from './ConfirmedButton.svelte';
  import { reactPlaceOf } from './conversation.svelte';
  import { describeAge, describeDate } from './describe-thread';
  import Icon from './Icon.svelte';
  import ReactionPicker from './ReactionPicker.svelte';
  import Reactions from './Reactions.svelte';
  import { deletePlaceOf, editPlaceOf, type Review } from './review.svelte';
  import { createSafeContent } from './safe-html';
  import SuggestionView from './SuggestionView.svelte';

  interface Props {
    review: Review;
    thread: Thread;
    comment: Comment;
  }
  let { review, thread, comment }: Props = $props();

  const { conversation } = $derived(review);
  const deletePlace = $derived(deletePlaceOf(comment));
  const error = $derived(
    conversation.errorAt(deletePlace) || conversation.errorAt(reactPlaceOf(comment)),
  );
  const place = $derived(editPlaceOf(comment));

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
  <span class="facts">
    <time datetime={comment.date} title={describeDate(comment.date)}>
      {describeAge(comment.date)}
    </time>
    {#if thread.isResolved && comment === thread.comments[0]}
      <span class="tag">✓ Resolved</span>
    {/if}
  </span>
  {#if review.drafts.has(place)}
    <div class="edited">
      <Composer
        {review}
        {place}
        label="Save"
        original={comment.text}
        onSend={(text) => review.editComment(thread, comment, text)}
      />
    </div>
  {:else}
    <span class="own">
      {#if comment.canReact}
        <ReactionPicker {review} {comment} />
      {/if}
      {#if comment.canEdit}
        <button
          class="edit"
          title="Edit this comment"
          aria-label="Edit"
          onclick={() => review.write(place, { text: comment.text })}
        >
          <Icon name="pencil" />
        </button>
        <ConfirmedButton
          label="Delete"
          confirmLabel="Delete it?"
          icon="bin"
          className="delete"
          title="Delete this comment for everyone"
          disabled={conversation.isBusy(deletePlace)}
          onConfirm={() => review.deleteComment(thread, comment)}
        />
      {/if}
    </span>
    <div class="content" {@attach showContent(comment.html)}></div>
    {#each comment.suggestions as suggestion (suggestion.id)}
      <SuggestionView {review} {suggestion} />
    {/each}
    {#if comment.reactions.length > 0}
      <Reactions {review} {comment} />
    {/if}
    {#if error}
      <span class="content error" role="alert">{error}</span>
    {/if}
  {/if}
</article>
