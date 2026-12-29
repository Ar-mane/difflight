<script lang="ts">
  import type { Line } from '../hosts/types';
  import Composer from './Composer.svelte';
  import { describeRange, linePlaceOf, readNewTexts } from './line-range';
  import type { OpenFile, Review } from './review.svelte';

  interface Props {
    review: Review;
    file: OpenFile;
    range: Line[];
    line: Line;
  }
  let { review, file, range, line }: Props = $props();

  const place = $derived(linePlaceOf(file, line));
  const firstLine = $derived(range[0] ?? line);
</script>

<div class="thread new">
  {#if firstLine !== line}
    <p class="range">{describeRange(firstLine, line)}</p>
  {/if}
  <Composer
    {review}
    {place}
    label="Comment"
    suggestedLines={readNewTexts(range)}
    onSend={(text) =>
      review.startThread(place, { file, lines: { first: firstLine, last: line }, text })}
  />
</div>
