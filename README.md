# Difflight for GitLab

A Chrome extension that makes the real changes stand out in GitLab diffs, with its own review screen for GitLab and GitHub.

GitLab colours the whole line and barely marks the words that changed. Difflight fades the line and brings out the change, in the colours you choose.

![The same diff in GitLab alone, then with Difflight: the changed words stand out in green and orange](store/images/1-avant-apres.png)

## What it does

- Brings out the changed words, both added and removed.
- Marks new text even where GitLab marks nothing, such as a sentence added to a paragraph.
- Adds a review mode, on GitLab and GitHub: a screen of its own, one file at a time, with a clear list of what is left to review.
- Works in side-by-side and inline views.
- Offers six palettes, and lets you change every colour: click it in the live preview.
- Saves your settings as profiles that you can copy and send to your team.
- Works with gitlab.com and self-hosted GitLab.

![The Difflight pop-up: a live diff preview on the left, colour settings on the right](store/images/popup.png)

## Review mode

On a merge request, a pull request or a commit, click **Review mode** at the bottom right of the page, or in the pop-up. Difflight opens its own screen above the page: the diff of one file, a title bar and a tree of the files. It is the same on GitLab and on GitHub. Tick a file once you reviewed it, or a folder to tick all its files. If a file changes later, its tick goes away. Drag the edge of the tree to widen it.

The files that rarely need a careful read wait at the end, in **Quick look**, where one click ticks them all: lock files, snapshots, generated or third-party code, files that only moved, and whitespace changes. A file with a comment, or where indentation matters, such as Python or YAML, stays with the others.

![Review mode: the list of files on the left, the diff of one file on the right](store/images/review.png)

| Key | Action |
| --- | --- |
| `J` / `K` | Next or previous file |
| `V` | Mark the file as reviewed and open the next one |
| `N` | Next open thread |
| `S` | Unified or side by side |
| `+` / `-` | Larger or smaller code |

| | GitLab | GitHub |
| --- | --- | --- |
| Read the changes and the threads | Yes | Yes |
| Comment, reply, resolve | Merge requests | Not yet |
| Approve, request changes | Merge requests | Not yet |

To comment, hover a line and click the `+` next to its number. `Ctrl` + `Enter` sends it. A comment is sent at once: there are no pending reviews yet. **Request changes** and **Approve** ask for a second click, because GitLab tells the others at once. If new commits arrived since you opened the review, GitLab refuses the approval.

On GitHub, public repositories work without an account, for a few pull requests per hour. For private ones, or to see which threads are resolved, add a token that only reads in the **Sites** tab of the pop-up.

## Install from source

You need Chrome 123 or later. There is nothing to build.

1. Download this repository and keep the folder: Chrome reads the extension from it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `extension` folder.
4. Open your GitLab, click the Difflight icon, then **Turn on**, and accept Chrome's request.

You can also paste a link to your GitLab, or `github.com`, in the **Sites** tab of the pop-up.

## Privacy

Difflight collects nothing. It only talks to the sites you add: your GitLab, with your session, and GitHub's API, with your token if you gave one. That token stays in this browser, and web pages cannot read it. Difflight sends something only when you comment, reply, resolve, approve or request changes. It only runs on the sites you add, and your settings stay in Chrome's storage, which Google syncs if you turned sync on. See the [privacy policy](store/PRIVACY.md) (in French).

## Limits

- **Review mode** only uses the official APIs, so it does not depend on how the pages look. It was tried on gitlab.com and github.com. It should work from GitLab 16.11, but **Request changes** needs 19.0. GitHub Enterprise is not supported yet.
- **Diff colours** on GitLab's own pages work from 16.11. They rely on names inside those pages, which a GitLab update can change. They do not exist on GitHub's own pages.
- Review mode does not show yet: the hidden lines around a change, images, comments that are not on a line, and comments on commits.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is organised, its rules and its commands.

## License

[MIT](LICENSE)

Difflight is an independent project, not affiliated with GitLab Inc. or GitHub, Inc. GitLab is a trademark of GitLab Inc. and GitHub of GitHub, Inc.

The file and folder icons come from [vscode-icons](https://github.com/vscode-icons/vscode-icons). They keep [their own license](extension/icons/vscode/LICENSE.md), CC BY-SA 4.0. The code is coloured by [highlight.js](https://highlightjs.org), under [its own license](extension/vendor/highlight/LICENSE), BSD-3-Clause.
