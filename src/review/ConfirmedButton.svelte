<script lang="ts">
  import Icon, { type IconName } from './Icon.svelte';

  // The other people of the merge request are told at once, so one click is not enough
  const CONFIRM_DELAY_MS = 4000;

  interface Props {
    label: string;
    confirmLabel: string;
    icon?: IconName;
    className: string;
    title: string;
    disabled: boolean;
    onConfirm: () => void;
  }
  let { label, confirmLabel, icon, className, title, disabled, onConfirm }: Props = $props();

  let isConfirming = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function click({ detail: clickCount }: MouseEvent) {
    // The second half of a double click is not an answer
    if (isConfirming && clickCount > 1) {
      return;
    }
    clearTimeout(timer);
    if (isConfirming) {
      onConfirm();
    } else {
      timer = setTimeout(() => (isConfirming = false), CONFIRM_DELAY_MS);
    }
    isConfirming = !isConfirming;
  }
</script>

<button
  class={[className, { confirm: isConfirming }]}
  aria-label={isConfirming ? confirmLabel : label}
  {title}
  {disabled}
  onclick={click}
>
  {#if icon && !isConfirming}
    <Icon name={icon} />
  {:else}
    {isConfirming ? confirmLabel : label}
  {/if}
</button>
