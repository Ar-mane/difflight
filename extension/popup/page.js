/* exported page, createElement, showStatus, askConfirmation */

const query = (selector) => document.querySelector(selector);
const queryAll = (selector) => [...document.querySelectorAll(selector)];

const page = {
  diffStyle: query('#diff-style'),
  preview: query('#preview'),
  status: query('#status'),

  currentSite: query('#current-site'),
  currentSiteName: query('#current-site-name'),
  currentSiteHint: query('#current-site-hint'),
  activateButton: query('#activate'),
  siteForm: query('#add-site'),
  siteInput: query('#site-address'),
  siteList: query('#sites'),

  palettes: query('#palettes'),
  colorsTab: query('[name=view][value=colors]'),
  colorChoices: queryAll('[name=color]'),
  colorEditor: query('#editor'),
  hexInput: query('#hex'),
  hueInput: query('#hue'),
  saturationInput: query('#saturation'),
  lightnessInput: query('#lightness'),
  contrast: query('#contrast'),

  settingInputs: queryAll('[data-setting]'),
  resetButton: query('#reset'),

  profileList: query('#profiles'),
  saveAsForm: query('#save-as'),
  profileNameInput: query('#profile-name'),
  copyButton: query('#copy'),
  importForm: query('#import'),
  profileCodeInput: query('#profile-code'),

  confirmDialog: query('#confirm'),
  confirmQuestion: query('#confirm-question'),
  confirmAction: query('#confirm-action'),
};

function createElement(tag, properties = {}, ...children) {
  const element = Object.assign(document.createElement(tag), properties);
  element.append(...children);
  return element;
}

function showStatus(message, kind = 'info') {
  page.status.textContent = message;
  page.status.dataset.kind = kind;
}

// The browser's own confirm() can close the pop-up
function askConfirmation(question, actionLabel) {
  const { confirmDialog } = page;
  page.confirmQuestion.textContent = question;
  page.confirmAction.textContent = actionLabel;
  confirmDialog.returnValue = '';
  confirmDialog.showModal();
  return new Promise((resolve) => {
    const answer = () => resolve(confirmDialog.returnValue === 'confirm');
    confirmDialog.addEventListener('close', answer, { once: true });
  });
}
