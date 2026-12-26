/* global DEFAULT_SETTINGS, page, state, changeSettings */
/* exported showOptions, connectOptions */

function showOptions() {
  for (const input of page.settingInputs) {
    const value = state.settings[input.dataset.setting];
    if (input.type === 'checkbox') {
      input.checked = value;
    } else {
      input.value = value;
      input.parentElement.querySelector('output').textContent = `${value} %`;
    }
  }
}

function connectOptions() {
  for (const input of page.settingInputs) {
    const readValue = () => (input.type === 'checkbox' ? input.checked : input.valueAsNumber);
    input.addEventListener('input', () => changeSettings({ [input.dataset.setting]: readValue() }));
  }
  page.resetButton.addEventListener('click', () => changeSettings(DEFAULT_SETTINGS));
}
