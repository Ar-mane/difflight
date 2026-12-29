<script lang="ts">
  import { browser } from 'wxt/browser';
  import { looksLikeGithub, toSite } from '../lib/sites';
  import DataNotice from './DataNotice.svelte';
  import type { PopupState } from './popup-state.svelte';
  import { addSite, allowedSites } from './site-access.svelte';

  let { popup }: { popup: PopupState } = $props();

  let site = $state<string | null>(null);
  let seemsGithub = $state(false);
  let tabId: number | undefined;

  const isActive = $derived(site !== null && popup.sites.includes(site) && allowedSites.has(site));
  const isGithub = $derived(
    site !== null && popup.sites.includes(site) ? popup.githubs.includes(site) : seemsGithub,
  );
  const hint = $derived(
    isActive
      ? 'Difflight is active here.'
      : `Turn it on for this ${isGithub ? 'GitHub' : 'GitLab'}?`,
  );

  $effect(() => {
    allowedSites.refresh(popup.sites);
  });

  async function findSite() {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    site = toSite(tab?.url ?? '');
    seemsGithub = looksLikeGithub(tab?.url ?? '');
    tabId = tab?.id;
  }
  findSite();

  async function enterReview() {
    // Chrome refuses the message when the page does not run Difflight yet
    const isReviewing =
      tabId !== undefined &&
      (await browser.tabs.sendMessage(tabId, 'enter-review').catch(() => false));
    if (isReviewing) {
      window.close();
    } else {
      popup.showStatus('First open a merge request, a pull request or a commit.', true);
    }
  }
</script>

<section class={['current-site', { active: isActive }]} aria-label="Open site">
  <div>
    <strong>{site ?? 'No site open'}</strong>
    <span>{site ? hint : 'Open GitLab or GitHub to turn it on here.'}</span>
  </div>
  {#if isActive}
    <button type="button" class="primary" onclick={enterReview}>Review mode</button>
  {:else if site}
    <button type="button" class="primary" onclick={() => site && addSite(popup, site, isGithub)}>
      Turn on
    </button>
  {/if}
</section>
{#if site && !isActive}
  <DataNotice />
{/if}
