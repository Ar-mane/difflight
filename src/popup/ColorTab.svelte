<script lang="ts">
  import { untrack } from 'svelte';
  import { isColor, type Settings } from '../lib/settings';
  import type { ColorName } from './clicked-color';
  import { measureContrast, toHex, toHsl, type Hsl } from './color';
  import { PALETTES } from './palettes';
  import PercentSlider from './PercentSlider.svelte';
  import type { PopupState } from './popup-state.svelte';

  let { popup }: { popup: PopupState } = $props();

  // The minimum that WCAG asks for text
  const READABLE_CONTRAST = 4.5;
  const CHANGES: { title: string; choices: [ColorName, string][] }[] = [
    {
      title: 'Added',
      choices: [
        ['addedBg', 'Fill'],
        ['addedFg', 'Text'],
        ['addedLine', 'Line'],
      ],
    },
    {
      title: 'Removed',
      choices: [
        ['removedBg', 'Fill'],
        ['removedFg', 'Text'],
        ['removedLine', 'Line'],
      ],
    },
    { title: 'Resolved', choices: [['resolved', 'Comment']] },
  ];
  const SLIDERS: { name: keyof Hsl; label: string; max: number }[] = [
    { name: 'hue', label: 'Hue', max: 360 },
    { name: 'saturation', label: 'Saturation', max: 100 },
    { name: 'lightness', label: 'Lightness', max: 100 },
  ];

  const settings = $derived(popup.settings);
  const color = $derived(settings[popup.editedColor]);
  const contrast = $derived(
    popup.editedColor.startsWith('added')
      ? measureContrast(settings.addedBg, settings.addedFg)
      : measureContrast(settings.removedBg, settings.removedFg),
  );
  const isReadable = $derived(contrast >= READABLE_CONTRAST);

  const changeColor = (value: string) => popup.changeSettings({ [popup.editedColor]: value });

  // Grey has no hue and black no saturation: leave the sliders where they are if they fit.
  // Many colours never fit exactly, so moving a slider must not run this again.
  let hsl = $state.raw(toHsl('#000000'));
  $effect.pre(() => {
    if (untrack(() => toHex(hsl)) !== color.toLowerCase()) {
      hsl = toHsl(color);
    }
  });

  function moveSlider(name: keyof Hsl, value: number) {
    hsl = { ...hsl, [name]: value };
    changeColor(toHex(hsl));
  }

  let typedCode = $state<string | null>(null);
  const isValidCode = $derived(typedCode === null || isColor(addHash(typedCode)));

  function addHash(code: string) {
    const trimmed = code.trim();
    return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  }

  function typeCode(code: string) {
    typedCode = code;
    if (isColor(addHash(code))) {
      changeColor(addHash(code).toLowerCase());
    }
  }

  const isUsed = (palette: Partial<Settings>) =>
    Object.entries(palette).every(([name, value]) => settings[name as keyof Settings] === value);
</script>

<div class="palettes" role="group" aria-label="Palettes">
  {#each PALETTES as { name, settings: palette } (name)}
    <button
      type="button"
      aria-pressed={isUsed(palette)}
      onclick={() => popup.changeSettings(palette)}
    >
      <span class="sample" aria-hidden="true">
        <span style:background={palette.removedBg} style:color={palette.removedFg}>−</span>
        <span style:background={palette.addedBg} style:color={palette.addedFg}>+</span>
      </span>
      {name}
    </button>
  {/each}
</div>

<div class="changes" role="radiogroup" aria-label="Colour to change">
  {#each CHANGES as { title, choices } (title)}
    <div class="change">
      <h2>{title}</h2>
      {#each choices as [name, label] (name)}
        <label style:--color={settings[name]}>
          <input type="radio" name="color" value={name} bind:group={popup.editedColor} />{label}
        </label>
      {/each}
    </div>
  {/each}
</div>

<div
  class="editor"
  style:--hue={hsl.hue}
  style:--saturation="{hsl.saturation}%"
  style:--lightness="{hsl.lightness}%"
  style:--selected={color}
>
  <div class="editor-head">
    <label class="hex">
      Code
      <input
        type="text"
        maxlength="7"
        autocomplete="off"
        spellcheck="false"
        aria-invalid={!isValidCode}
        bind:value={() => typedCode ?? color, typeCode}
        onblur={() => (typedCode = null)}
      />
    </label>
    {#if /Bg|Fg/.test(popup.editedColor)}
      <span class={['contrast', { hard: !isReadable }]}>
        Contrast {contrast.toFixed(1)}, {isReadable ? 'easy to read' : 'hard to read'}
      </span>
    {/if}
  </div>
  {#each SLIDERS as { name, label, max } (name)}
    <label class={['slider', name]}>
      {label}
      <input
        type="range"
        {name}
        min="0"
        {max}
        bind:value={() => hsl[name], (value) => moveSlider(name, value)}
      />
    </label>
  {/each}
  {#if popup.editedColor === 'addedLine'}
    <PercentSlider {popup} name="addedLineOpacity" label="Intensity" className="intensity" />
  {:else if popup.editedColor === 'removedLine'}
    <PercentSlider {popup} name="removedLineOpacity" label="Intensity" className="intensity" />
  {/if}
</div>
