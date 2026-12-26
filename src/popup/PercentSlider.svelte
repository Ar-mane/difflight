<script lang="ts">
  import { NUMBER_LIMITS } from '../lib/settings';
  import type { PopupState } from './popup-state.svelte';

  interface Props {
    popup: PopupState;
    name: keyof typeof NUMBER_LIMITS;
    label: string;
    className?: string;
    step?: number;
  }
  let { popup, name, label, className = '', step = 1 }: Props = $props();
</script>

<label class={['slider', className]}>
  {label}
  <input
    type="range"
    {name}
    {...NUMBER_LIMITS[name]}
    {step}
    bind:value={() => popup.settings[name], (value) => popup.changeSettings({ [name]: value })}
  />
  <output>{popup.settings[name]}%</output>
</label>
