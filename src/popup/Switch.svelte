<script lang="ts">
  import type { Settings } from '../lib/settings';
  import type { PopupState } from './popup-state.svelte';

  type SwitchName = {
    [Name in keyof Settings]: Settings[Name] extends boolean ? Name : never;
  }[keyof Settings];

  let { popup, name }: { popup: PopupState; name: SwitchName } = $props();
</script>

<input
  type="checkbox"
  role="switch"
  {name}
  bind:checked={() => popup.settings[name], (value) => popup.changeSettings({ [name]: value })}
/>
