<script lang="ts">
  import DataNotice from './DataNotice.svelte';
  import GithubToken from './GithubToken.svelte';
  import type { PopupState } from './popup-state.svelte';
  import SiteGroup from './SiteGroup.svelte';
  import TokenHelp from './TokenHelp.svelte';

  let { popup }: { popup: PopupState } = $props();

  const gitlabs = $derived(popup.sites.filter((site) => !popup.githubs.includes(site)));
</script>

<SiteGroup
  {popup}
  name="GitLab"
  sites={gitlabs}
  note="It uses your session: nothing else to set up."
/>
<SiteGroup
  {popup}
  name="GitHub"
  sites={popup.githubs}
  note="Reading public projects needs nothing. Commenting needs a token."
>
  {#snippet more(site)}
    <GithubToken {popup} {site} />
  {/snippet}
  {#snippet help()}
    <TokenHelp />
  {/snippet}
</SiteGroup>
<DataNotice />
