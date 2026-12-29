<script lang="ts">
  import type { Palette } from './palettes';

  interface Props {
    palette: Palette;
    isSelected: boolean;
    onclick: () => void;
  }
  let { palette, isSelected, onclick }: Props = $props();

  const colors = $derived(palette.settings);
</script>

{#snippet line(text: string, fill: string, ink: string, tint: string, opacity: number)}
  <span class="sample" style:--tint={tint} style:--opacity="{opacity}%">
    <span style:background={fill} style:color={ink}>{text}</span>
  </span>
{/snippet}

<button type="button" class="palette" aria-pressed={isSelected} {onclick}>
  <span class="samples" aria-hidden="true">
    {@render line(
      'before',
      colors.removedBg,
      colors.removedFg,
      colors.removedLine,
      colors.removedLineOpacity,
    )}
    {@render line(
      'after',
      colors.addedBg,
      colors.addedFg,
      colors.addedLine,
      colors.addedLineOpacity,
    )}
  </span>
  {palette.name}
</button>
