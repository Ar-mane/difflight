<script lang="ts">
  import type { OpenRequest, RequestStatus } from '../hosts/types';
  import { describeAge, describeDate } from './describe-thread';
  import Face from './Face.svelte';
  import RequestStatuses from './RequestStatuses.svelte';
  import { countReviewedFiles } from './reviewed-files';

  interface Props {
    request: OpenRequest;
    status: RequestStatus | undefined;
    isCurrent: boolean;
    onChoose: (event: MouseEvent) => void;
  }
  let { request, status, isCurrent, onChoose }: Props = $props();

  const reviewedCount = $derived(countReviewedFiles(request.changeId));
</script>

<a
  href={request.url}
  title={request.branch}
  aria-current={isCurrent ? 'page' : undefined}
  onclick={onChoose}
>
  <Face person={request.author} />
  <strong>{request.title}</strong>
  <span class="details">
    <b class="request-number">{request.reference}</b>
    <span class="author">{request.author.name}</span>
    <time datetime={request.date} title="Created {describeDate(request.date)}">
      {describeAge(request.date)}
    </time>
    {#if request.isDraft}<span class="mark">Draft</span>{/if}
    {#if reviewedCount > 0}
      <span class="mark done" title="Files that you reviewed">
        ✓ {reviewedCount} <span class="unseen">reviewed</span>
      </span>
    {/if}
    {#if status}<RequestStatuses {status} />{/if}
  </span>
</a>
