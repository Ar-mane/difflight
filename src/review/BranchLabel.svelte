<script lang="ts">
  import type { Branch } from '../hosts/types';
  import Icon from './Icon.svelte';

  let { branch }: { branch: Branch } = $props();
</script>

<!-- In a new tab, to stay in the review -->
<code class="branch">
  <a
    class="branch-name"
    href={branch.url}
    title={branch.url ? `Open the branch ${branch.name}` : branch.name}
    target="_blank"
    rel="noreferrer"
  >
    <Icon name="branch" />
    <span>{branch.name}</span>
  </a>
  <a
    class="branch-commit"
    href={branch.commitUrl}
    title="Open the commit {branch.sha}"
    target="_blank"
    rel="noreferrer"
  >
    {branch.sha.slice(0, 7)}
  </a>
</code>
