<script lang="ts">
  import { toSite } from '../lib/sites';
  import DataNotice from './DataNotice.svelte';
  import GithubToken from './GithubToken.svelte';
  import type { PopupState } from './popup-state.svelte';
  import { allowedSites, allowSite, removeSite } from './site-access.svelte';

  let { popup }: { popup: PopupState } = $props();

  let address = $state('');

  async function addSite(event: SubmitEvent) {
    event.preventDefault();
    const site = toSite(address.trim());
    if (!site) {
      popup.showStatus('This link is not a web address. Example: gitlab.example.com', true);
    } else if (await allowSite(popup, site)) {
      address = '';
    }
  }
</script>

<h2>Your sites</h2>
<form onsubmit={addSite}>
  <input
    type="text"
    aria-label="Link to a site"
    placeholder="Link to your GitLab, or github.com"
    autocomplete="off"
    spellcheck="false"
    required
    bind:value={address}
  />
  <button class="primary">Add</button>
</form>
<DataNotice />
<ul>
  {#each popup.sites as site (site)}
    <li>
      <span>{site}</span>
      {#if !allowedSites.has(site)}
        <button type="button" onclick={() => allowSite(popup, site)}>Allow</button>
      {/if}
      <button
        type="button"
        class="quiet"
        aria-label="Remove {site}"
        onclick={() => removeSite(popup, site)}
      >
        Remove
      </button>
    </li>
  {/each}
</ul>
<GithubToken {popup} />
<p>Difflight only talks to the sites in this list.</p>
