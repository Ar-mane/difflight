# Difflight

A Chrome extension that makes the real changes stand out in GitLab diffs, with its own review screen for GitLab and GitHub.

GitLab colours the whole line and barely marks the words that changed. Difflight fades the line and brings out the change, in the colours you choose.

![The same diff in GitLab alone, then with Difflight: the changed words stand out in green and orange](store/images/1-before-after.png)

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

On a merge request, a pull request or a commit, click **Review with Difflight**, beside the tabs of the page, or **Review mode** in the pop-up. Difflight opens its own screen above the page: the diff of one file, a title bar and a tree of the files. It is the same on GitLab and on GitHub. Tick a file once you reviewed it, or a folder to tick all its files. If a file changes later, its tick goes away. Two buttons above the tree switch between folders and a plain list of files. Drag the edge of the tree to widen it. Click the title at the top to slide in the list of what is open in the project, the newest first: search a number, a title, a person or a branch, or keep only yours, or those of one person. Next to it, the branches and their commits are links. **Exit** on the right leaves the review. The same button on the list of merge requests or pull requests starts there. Images show before and after the change, and **Preview** does the same for Markdown and SVG files: side by side in **Split**.

The files that rarely need a careful read wait at the end, in **Quick look**, where one click ticks them all: lock files, snapshots, generated or third-party code, files that only moved, and whitespace changes. A file with a comment, or where indentation matters, such as Python or YAML, stays with the others.

![Review mode: the list of files on the left, and on the right the diff of one file, with a comment that suggests a change](store/images/review.png)

| Key | Action |
| --- | --- |
| `N` | Next file |
| `B` | Previous file |
| `X` | Mark the file as reviewed and open the next one |

| | GitLab | GitHub |
| --- | --- | --- |
| Read the changes and the threads | Yes | Yes |
| Comment, suggest, reply, react, resolve | Merge requests | Not yet |
| Approve, request changes | Merge requests | Not yet |

To comment, hover a line and click the `+` next to its number. Drag from that `+` to another line to comment on several lines. **Preview** shows it as GitLab will. `Ctrl` + `Enter` sends it. Until then, the text is kept in your browser, even if you leave or reload the page. Hover a comment to react with an emoji. You can edit and delete your own comments, and **Apply** a suggestion, which adds a commit. A comment is sent at once: there are no pending reviews yet. **Request changes** and **Approve** ask for a second click, because GitLab tells the others at once. If new commits arrived since you opened the review, GitLab refuses the approval.

On GitHub, public repositories work without an account, for a few pull requests per hour. For private ones, or to see which threads are resolved, add a token that only reads in the **Sites** tab of the pop-up.

## Install from source

You need Chrome 123 or later, [Node.js](https://nodejs.org) 22 or later and [pnpm](https://pnpm.io).

1. Download this repository, open a terminal in it, and run `pnpm install`, then `pnpm build`.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `.output/chrome-mv3` folder. Keep it: Chrome reads the extension from there.
4. Open your GitLab, click the Difflight icon, then **Turn on**, and accept Chrome's request.

You can also paste a link to your GitLab, or `github.com`, in the **Sites** tab of the pop-up.

## Profiles

- Every change is saved in the selected profile.
- **Save a copy** keeps the settings under another name.
- **Copy the profile** and **Import** share a profile with your team.

## Privacy

The author receives no data from you. Difflight only talks to the sites you add: your GitLab, with your session, and GitHub's API, with your token if you gave one. That token stays in this browser, and web pages cannot read it. Difflight sends something only when you comment, preview, edit or delete a comment, react, apply a suggestion, reply, resolve, approve or request changes. It only runs on the sites you add, and your settings stay in Chrome's storage, which Google syncs if you turned sync on. See the [privacy policy](store/PRIVACY.md).

## Limits

- **Review mode** only uses the official APIs, so it does not depend on how the pages look. It was tried on gitlab.com and github.com. It should work from GitLab 16.11, but **Request changes** needs 19.0. GitHub Enterprise is not supported yet.
- **Diff colours** on GitLab's own pages work from 16.11. They rely on names inside those pages, which a GitLab update can change. They do not exist on GitHub's own pages.
- Review mode does not show yet: comments that are not on a line, and comments on commits.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is organised, its rules and its commands.

## License

[MIT](LICENSE)

Difflight is an independent project, not affiliated with GitLab Inc. or GitHub, Inc. GitLab is a trademark of GitLab Inc. and GitHub of GitHub, Inc.

The file and folder icons come from [vscode-icons](https://github.com/vscode-icons/vscode-icons). They keep [their own license](public/icons/vscode/LICENSE.md), CC BY-SA 4.0. The code is coloured by [highlight.js](https://highlightjs.org), and the screens are drawn by [Svelte](https://svelte.dev). [Their licenses](public/licenses) are BSD-3-Clause and MIT.
