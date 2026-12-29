<script lang="ts">
  import type { Snippet } from 'svelte';
  import { GITHUB_SITE, toSite } from '../lib/sites';
  import type { PopupState } from './popup-state.svelte';
  import { addSite, allowedSites, allowSite, removeSite } from './site-access.svelte';

  interface Props {
    popup: PopupState;
    name: 'GitLab' | 'GitHub';
    sites: string[];
    note: string;
    /** Under each site. */
    more?: Snippet<[site: string]>;
    /** Once, under all of them. */
    help?: Snippet;
  }

  let { popup, name, sites, note, more, help }: Props = $props();

  let address = $state('');

  async function add(event: SubmitEvent) {
    event.preventDefault();
    const site = toSite(address.trim());
    const isGithub = name === 'GitHub' || site === GITHUB_SITE;
    if (!site) {
      popup.showStatus('This link is not a web address. Example: git.example.com', true);
    } else if (isGithub && site.startsWith('http:')) {
      popup.showStatus('A GitHub needs a link in https, to protect your token.', true);
    } else if (popup.sites.includes(site) && !sites.includes(site)) {
      popup.showStatus(`${site} is in the other list. Remove it there first.`, true);
    } else if (await addSite(popup, site, isGithub)) {
      address = '';
    }
  }
</script>

<section aria-label={name}>
  <h2>{name}</h2>
  <p>{note}</p>
  <ul>
    {#each sites as site (site)}
      <li>
        <div class="site">
          <span class={['dot', { on: allowedSites.has(site) }]}></span>
          <span class="host">{site.replace('https://', '')}</span>
          {#if allowedSites.has(site)}
            <small>Active</small>
          {:else}
            <button type="button" class="primary" onclick={() => allowSite(popup, site)}>
              Allow
            </button>
          {/if}
          <button
            type="button"
            class="quiet"
            aria-label="Remove {site}"
            onclick={() => removeSite(popup, site)}
          >
            Remove
          </button>
        </div>
        {@render more?.(site)}
      </li>
    {/each}
  </ul>
  <form onsubmit={add}>
    <input
      type="text"
      aria-label="Link to a {name}"
      placeholder="Add {name.toLowerCase()}.com, or your company's link"
      autocomplete="off"
      spellcheck="false"
      required
      bind:value={address}
    />
    <button>Add</button>
  </form>
  {#if sites.length > 0}
    {@render help?.()}
  {/if}
</section>
