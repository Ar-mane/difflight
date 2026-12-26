import { browser } from 'wxt/browser';
import {
  cleanSettings,
  DEFAULT_PROFILE_NAME,
  loadState,
  profileKey,
  type Settings,
} from '../lib/settings';
import type { ColorName } from './clicked-color';

// Chrome limits the number of writes per minute: save once the user stops moving a slider
const SAVE_DELAY_MS = 300;

export type View = 'colors' | 'options' | 'profiles' | 'sites';

interface Question {
  text: string;
  action: string;
  answer: (isConfirmed: boolean) => void;
}

/** What the pop-up shows, and saving it. */
export class PopupState {
  view = $state<View>('colors');
  editedColor = $state<ColorName>('addedBg');
  status = $state.raw({ text: 'Everything is saved automatically.', isError: false });
  question = $state.raw<Question | null>(null);

  sites = $state.raw<string[]>([]);
  profiles = $state.raw<Record<string, Settings>>({});
  activeProfile = $state(DEFAULT_PROFILE_NAME);
  settings = $state.raw(cleanSettings());

  #pendingValues: Record<string, Settings> | null = null;
  #saveTimer: ReturnType<typeof setTimeout> | undefined;

  refresh = async () => {
    const state = await loadState();
    this.sites = state.sites;
    this.profiles = state.profiles;
    this.activeProfile = state.activeProfile;
    this.settings = state.settings;
  };

  editColor(name: ColorName) {
    this.view = 'colors';
    this.editedColor = name;
  }

  showStatus(text: string, isError = false) {
    this.status = { text, isError };
  }

  // The browser's own confirm() can close the pop-up
  askConfirmation = (text: string, action: string) =>
    new Promise<boolean>((answer) => {
      this.question = { text, action, answer };
    });

  // Chrome refuses to write when there are too many profiles or writes
  async tryToWrite(write: () => Promise<void>): Promise<boolean> {
    try {
      await write();
      return true;
    } catch (error) {
      this.showStatus(`Not saved: ${(error as Error).message}`, true);
      return false;
    }
  }

  save = (values: Record<string, unknown>) =>
    this.tryToWrite(() => browser.storage.sync.set(values));

  changeSettings(changes: Partial<Settings>) {
    this.settings = { ...this.settings, ...changes };
    this.#pendingValues = { [profileKey(this.activeProfile)]: this.settings };
    clearTimeout(this.#saveTimer);
    this.#saveTimer = setTimeout(this.savePendingSettings, SAVE_DELAY_MS);
  }

  savePendingSettings = async () => {
    clearTimeout(this.#saveTimer);
    const values = this.#pendingValues;
    this.#pendingValues = null;
    if (values && (await this.save(values))) {
      this.showStatus('Saved.');
    }
  };
}
