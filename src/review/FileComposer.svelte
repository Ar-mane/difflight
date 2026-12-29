<script lang="ts">
  import Composer from './Composer.svelte';
  import { filePlaceOf } from './line-range';
  import type { OpenFile, Review } from './review.svelte';

  let { review, file }: { review: Review; file: OpenFile } = $props();

  const place = $derived(filePlaceOf(file));
</script>

<div class="thread new">
  <p class="range">On the whole file</p>
  <Composer
    {review}
    {place}
    label="Comment"
    onSend={(text) => review.startThread(place, { file, text })}
  />
</div>
