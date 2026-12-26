# Difflight for GitLab

A Chrome extension that makes the real changes stand out in GitLab diffs.

GitLab colours the whole line and barely marks the words that changed. Difflight fades the line and brings out the change, in the colours you choose.

![The same diff in GitLab alone, then with Difflight: the changed words stand out in green and orange](store/images/1-avant-apres.png)

## What it does

- Brings out the changed words, both added and removed.
- Marks new text even where GitLab marks nothing, such as a sentence added to a paragraph.
- Works in side-by-side and inline views.
- Offers six palettes, and lets you change every colour with a live preview.
- Saves your settings as profiles that you can export and share with your team.
- Works with gitlab.com and self-hosted GitLab.

The settings page is in French for now.

## Install from source

You need Chrome 123 or later. There is nothing to build.

1. Download this repository and keep the folder: Chrome reads the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. In the page that opens, paste a link to your GitLab, click **Ajouter** (Add) and accept Chrome's request.

Shortcut: on a GitLab page, click the Difflight icon to open the settings with the address already filled in.

## Privacy

Difflight collects nothing and sends nothing. It only runs on the GitLab sites you add, and your settings stay in Chrome's storage, which Google syncs if you turned sync on. See the [privacy policy](store/PRIVACY.md) (in French).

## Limits

- It supports the recent GitLab diff page (seen in 19.x) and the one from version 16.11. A GitLab update can require a fix.
- A line with several separate changes can be marked as one wide part.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is organised, its rules and its commands.

## License

[MIT](LICENSE)

Difflight is an independent project, not affiliated with GitLab Inc. GitLab is a trademark of GitLab Inc.
