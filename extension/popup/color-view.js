/* global HEX_COLOR, PALETTES, toHex, toHsl, measureContrast */
/* global page, createElement, state, changeSettings */
/* exported showColors, editColor, connectColors */

// The minimum that WCAG asks for text
const READABLE_CONTRAST = 4.5;

const findEditedColor = () => page.colorChoices.find((choice) => choice.checked).value;

const readSliders = () => ({
  hue: page.hueInput.valueAsNumber,
  saturation: page.saturationInput.valueAsNumber,
  lightness: page.lightnessInput.valueAsNumber,
});

function showSliders(color) {
  // Grey has no hue and black no saturation: leave the sliders where they are if they fit
  if (toHex(readSliders()) !== color.toLowerCase()) {
    const { hue, saturation, lightness } = toHsl(color);
    page.hueInput.value = hue;
    page.saturationInput.value = saturation;
    page.lightnessInput.value = lightness;
  }
  const { hue, saturation, lightness } = readSliders();
  const { style } = page.colorEditor;
  style.setProperty('--hue', hue);
  style.setProperty('--saturation', `${saturation}%`);
  style.setProperty('--lightness', `${lightness}%`);
  style.setProperty('--selected', color);
}

function showHexCode(color) {
  const isTyping = document.activeElement === page.hexInput;
  if (!isTyping) {
    page.hexInput.value = color;
    page.hexInput.ariaInvalid = 'false';
  }
}

function showContrast() {
  const { settings } = state;
  const contrast = findEditedColor().startsWith('added')
    ? measureContrast(settings.addedBg, settings.addedFg)
    : measureContrast(settings.removedBg, settings.removedFg);
  const isReadable = contrast >= READABLE_CONTRAST;
  const verdict = isReadable ? 'bien lisible' : 'difficile à lire';
  page.contrast.textContent = `Contraste ${contrast.toFixed(1).replace('.', ',')}, ${verdict}`;
  page.contrast.dataset.readable = isReadable;
}

function showPalettes() {
  Object.values(PALETTES).forEach((palette, index) => {
    const isUsed = Object.entries(palette).every(([name, color]) => state.settings[name] === color);
    page.palettes.children[index].ariaPressed = String(isUsed);
  });
}

function showColors() {
  for (const choice of page.colorChoices) {
    choice.parentElement.style.setProperty('--color', state.settings[choice.value]);
  }
  const color = state.settings[findEditedColor()];
  showSliders(color);
  showHexCode(color);
  showContrast();
  showPalettes();
}

function editColor(name) {
  page.colorsTab.checked = true;
  page.colorChoices.find((choice) => choice.value === name).checked = true;
  showColors();
}

function changeHexCode() {
  const typed = page.hexInput.value.trim();
  const color = typed.startsWith('#') ? typed : `#${typed}`;
  const isValid = HEX_COLOR.test(color);
  page.hexInput.ariaInvalid = String(!isValid);
  if (isValid) {
    changeSettings({ [findEditedColor()]: color.toLowerCase() });
  }
}

function createPaletteButton([name, palette]) {
  const createSlab = (color) => {
    const slab = createElement('span', { className: 'slab' });
    slab.style.background = color;
    return slab;
  };
  return createElement(
    'button',
    { type: 'button', onclick: () => changeSettings(palette) },
    createSlab(palette.removedBg),
    createSlab(palette.addedBg),
    name,
  );
}

function connectColors() {
  page.palettes.append(...Object.entries(PALETTES).map(createPaletteButton));
  for (const choice of page.colorChoices) {
    choice.addEventListener('change', showColors);
  }
  for (const slider of [page.hueInput, page.saturationInput, page.lightnessInput]) {
    slider.addEventListener('input', () =>
      changeSettings({ [findEditedColor()]: toHex(readSliders()) }),
    );
  }
  page.hexInput.addEventListener('input', changeHexCode);
  page.hexInput.addEventListener('blur', showColors);
}
