<script lang="ts">
  import { readGithubToken, removeGithubToken, saveGithubToken } from '../lib/github-token';
  import { GITHUB_SITE } from '../lib/sites';
  import type { PopupState } from './popup-state.svelte';

  let { popup, site }: { popup: PopupState; site: string } = $props();

  const PERMISSIONS = 'contents=write&pull_requests=write&actions=read';
  const createUrl = $derived(
    `${site}/settings/personal-access-tokens/new?name=Difflight&expires_in=90&${PERMISSIONS}`,
  );
  const scope = $derived(site === GITHUB_SITE ? 'public_repo' : 'repo');
  const createClassicUrl = $derived(
    `${site}/settings/tokens/new?description=Difflight&scopes=${scope}`,
  );

  let typedToken = $state('');
  // The token itself is never shown again
  let hasToken = $state(false);

  $effect(() => {
    readGithubToken(site).then((token) => (hasToken = token !== ''));
  });

  async function save(event: SubmitEvent) {
    event.preventDefault();
    await saveGithubToken(site, typedToken.trim());
    typedToken = '';
    hasToken = true;
    popup.showStatus(`Token saved for ${site}. Reload its pages to use it.`);
  }

  async function remove() {
    await removeGithubToken(site);
    hasToken = false;
    popup.showStatus(`Token of ${site} removed.`);
  }
</script>

{#if hasToken}
  <div class="token">
    <small>✓ Token saved. You can comment.</small>
    <button type="button" class="quiet" aria-label="Remove the token of {site}" onclick={remove}>
      Remove token
    </button>
  </div>
{:else}
  <div class="token">
    <small>
      To comment and open private projects,
      <a href={createUrl} target="_blank" rel="noreferrer">create a token ↗</a>
      and paste it here. Not a member, or no such page? Create a
      <a href={createClassicUrl} target="_blank" rel="noreferrer">classic token ↗</a>.
    </small>
    <form onsubmit={save}>
      <input
        type="password"
        aria-label="Token of {site}"
        placeholder="Paste the token"
        autocomplete="off"
        spellcheck="false"
        required
        bind:value={typedToken}
      />
      <button>Save</button>
    </form>
  </div>
{/if}
