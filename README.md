# Difflight for GitLab

A Chrome extension that makes the real changes stand out in GitLab diffs.

GitLab colours the whole line and barely marks the words that changed. Difflight fades the line and brings out the change, in the colours you choose.

![The same diff in GitLab alone, then with Difflight: the changed words stand out in green and orange](store/images/1-avant-apres.png)

## What it does

- Brings out the changed words, both added and removed.
- Marks new text even where GitLab marks nothing, such as a sentence added to a paragraph.
- Adds a review mode: only the diff, one file at a time, with a clear list of what is left to review.
- Works in side-by-side and inline views.
- Offers six palettes, and lets you change every colour: click it in the live preview.
- Saves your settings as profiles that you can copy and send to your team.
- Works with gitlab.com and self-hosted GitLab.

![The Difflight pop-up: a live diff preview on the left, colour settings on the right](store/images/popup.png)

## Review mode

On the changes of a merge request, or on a commit, click **Review mode** at the bottom right of the page, or in the pop-up. GitLab's menus and headers disappear. What stays is the diff of one file, a title bar and a tree of the files. Tick a file once you reviewed it, or a folder to tick all its files. Drag the edge of the tree to widen it.

The files that rarely need a careful read wait at the end, in **Quick look**, where one click ticks them all: lock files, snapshots, generated or third-party code, files that only moved, and whitespace changes. A file with a comment, or where indentation matters, such as Python or YAML, stays with the others.

![Review mode: the list of files on the left, the diff of one file on the right](store/images/review.png)

| Key | Action |
| --- | --- |
| `J` / `K` | Next or previous file |
| `V` | Mark the file as reviewed and open the next one |
| `N` | Next comment thread |

To comment, hover a line and click the bubble next to its number. The box is GitLab's own, made smaller, with the everyday tools and a row of emojis. Suggested changes and pending reviews work as usual. In merge requests, a reviewed file is also "Viewed" in GitLab.

## Install from source

You need Chrome 123 or later. There is nothing to build.

1. Download this repository and keep the folder: Chrome reads the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. Open your GitLab, click the Difflight icon, then **Turn on**, and accept Chrome's request.

You can also paste a link to your GitLab in the **Sites** tab of the pop-up.

## Privacy

Difflight collects nothing and sends nothing. It only runs on the GitLab sites you add, and your settings stay in Chrome's storage, which Google syncs if you turned sync on. See the [privacy policy](store/PRIVACY.md) (in French).

## Limits

- It supports the recent GitLab diff page (seen in 19.x) and the one from version 16.11. A GitLab update can require a fix.
- Review mode needs the recent GitLab diff page. It does not show up on version 16.11.
- A line with several separate changes can be marked as one wide part.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is organised, its rules and its commands.

## License

[MIT](LICENSE)

Difflight is an independent project, not affiliated with GitLab Inc. GitLab is a trademark of GitLab Inc.

The file and folder icons come from [vscode-icons](https://github.com/vscode-icons/vscode-icons). They keep [their own license](extension/icons/vscode/LICENSE.md), CC BY-SA 4.0.
