import { browser } from 'wxt/browser';
import { cleanSettings, loadState, saveSettings, type Settings } from '../lib/settings';
import type { ColorName } from './clicked-color';
import { cleanPalettes, isUsed, toPalette, type Palette } from './palettes';

// Chrome limits the number of writes per minute: save once the user stops moving a slider
const SAVE_DELAY_MS = 300;

export type View = 'colors' | 'options' | 'sites';

/** What the pop-up shows, and saving it. */
export class PopupState {
  view = $state<View>('colors');
  isEditing = $state(false);
  editedColor = $state<ColorName>('addedBg');
  paletteName = $state('');
  status = $state.raw({ text: 'Everything is saved automatically.', isError: false });

  sites = $state.raw<string[]>([]);
  githubs = $state.raw<string[]>([]);
  settings = $state.raw(cleanSettings());
  /** The combinations of colours that the user made. */
  palettes = $state.raw<Palette[]>([]);

  #pendingSettings: Settings | null = null;
  #saveTimer: ReturnType<typeof setTimeout> | undefined;

  refresh = async () => {
    const state = await loadState();
    this.sites = state.sites;
    this.githubs = state.githubs;
    this.settings = state.settings;
    const { palettes } = await browser.storage.sync.get<{ palettes?: Palette[] }>('palettes');
    this.palettes = cleanPalettes(palettes);
  };

  editColor(name: ColorName) {
    this.view = 'colors';
    if (!this.isEditing) {
      this.openEditor(this.palettes.find((palette) => isUsed(palette, this.settings))?.name);
    }
    this.editedColor = name;
  }

  openEditor(paletteName = '') {
    this.paletteName = paletteName;
    this.editedColor = 'addedBg';
    this.isEditing = true;
  }

  async savePalette(name: string) {
    const others = this.palettes.filter((palette) => palette.name !== name);
    if (await this.#writePalettes([...others, toPalette(name, this.settings)])) {
      this.isEditing = false;
      this.showStatus(`“${name}” is in your gallery.`);
    }
  }

  removePalette = (name: string) =>
    this.#writePalettes(this.palettes.filter((palette) => palette.name !== name));

  async #writePalettes(palettes: Palette[]) {
    const isSaved = await this.save({ palettes });
    if (isSaved) {
      this.palettes = palettes;
    }
    return isSaved;
  }

  showStatus(text: string, isError = false) {
    this.status = { text, isError };
  }

  // Chrome refuses to write when there are too many writes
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
    this.#pendingSettings = this.settings;
    clearTimeout(this.#saveTimer);
    this.#saveTimer = setTimeout(this.savePendingSettings, SAVE_DELAY_MS);
  }

  savePendingSettings = async () => {
    clearTimeout(this.#saveTimer);
    const settings = this.#pendingSettings;
    this.#pendingSettings = null;
    if (settings && (await this.tryToWrite(() => saveSettings(settings)))) {
      this.showStatus('Saved.');
    }
  };
}
