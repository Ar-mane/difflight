# Difflight

A Chrome extension that makes the real changes stand out in GitLab diffs, with its own review screen for GitLab and GitHub.

GitLab colours the whole line and barely marks the words that changed. Difflight fades the line and brings out the change, in the colours you choose.

![The same diff in GitLab alone, then with Difflight: the changed words stand out in strong green and red](store/images/1-before-after.png)

**[Download Difflight](https://github.com/Ar-mane/difflight/releases/latest/download/difflight-chrome.zip)**, then see [how to install it](#install).

## What it does

- Brings out the changed words, both added and removed.
- Marks new text even where GitLab marks nothing, such as a sentence added to a paragraph.
- Adds a review mode, on GitLab and GitHub: a screen of its own, one file at a time, with a clear list of what is left to review.
- Works in side-by-side and inline views.
- Offers a gallery of twelve combinations of colours, and keeps the ones you make: click a colour in the live preview to change it.
- Works with gitlab.com and self-hosted GitLab.

![The Difflight pop-up: a live diff preview on the left, colour settings on the right](store/images/popup.png)

## Review mode

On a merge request, a pull request or a commit, click **Review with Difflight**, beside the tabs of the page. Difflight opens its own screen above the page: the diff of one file, a title bar and a tree of the files. It is the same on GitLab and on GitHub. Tick a file once you reviewed it, or a folder to tick all its files: they fade behind a green tick, and stay in their place. If a file changes later, its tick goes away. A tick stays when only the line numbers moved, as after a rebase. Buttons above the tree switch between folders and a plain list of files. Drag the edge of the tree to widen it. Click the title at the top to open the menu of what is open in the project, the newest first: search a number, a title, a person or a branch, or keep only yours, or those of one person. Signs on the right of each one say if it is approved, how many threads are left to resolve, and if it has conflicts: hold the mouse over a sign to read it. A click outside closes the menu. On GitHub, this needs a token. Under the title, you see who opened it, and the branches and their commits are links. An icon copies the name of a branch. Then comes the last pipeline: passed, failed, running, pending or stopped. Click it to open it. It follows a running pipeline by itself. GitHub can run several workflows for one commit: Difflight shows the one that needs a look first, and only knows those of GitHub Actions. The arrow on the left leaves the review. The same button on the list of merge requests or pull requests starts there. 

**Preview** shows a file as it looks, before and after the change, side by side in **Split**:

- Images and SVG files.
- Markdown.
- HTML pages, with the styles and the pictures of the project. The page is isolated in a frame where no script runs, so what a script draws is missing.
- DBML schemas, as a diagram of the tables. What was added or removed is coloured. If the file has a mistake, the preview says on which line.

On the far right, a line of faces shows every thread, file by file, from top to bottom. A face with a yellow ring still waits for an answer, and a green one is resolved. Click one to go to its comment, in any file. When the code of a comment is gone, the comment stays at the top of the file, with the code as it was.

The files that rarely need a careful read wait at the end, in **Quick look**, where one click ticks them all: lock files, snapshots, generated or third-party code, files that only moved, and whitespace changes. You can add your own files in the **Options** tab, one per line or with commas between them, such as `*.Designer.cs` or `docs/*`. A file with a comment, or where indentation matters, such as Python or YAML, stays with the others.

A project can also split its changes into **sections**, such as domain, front and tests: see [the `.difflight.yml` file](#the-difflightyml-file).

![Review mode: the list of files on the left, and on the right the diff of one file, with a comment that suggests a change](store/images/review.png)

| Key | Action |
| --- | --- |
| `N` | Next file |
| `B` | Previous file |
| `X` | Mark the file as reviewed and open the next one |

| | GitLab | GitHub |
| --- | --- | --- |
| Read the changes and the threads | Yes | Yes |
| Comment, suggest, reply, react, resolve | Merge requests | Pull requests, with a token |
| Apply a suggestion | Merge requests | No, GitHub keeps it for its own page |
| Approve, request changes | Merge requests | Pull requests of others, with a token |

The field above the list also searches the added and removed lines. Files that cannot be shown are not searched.

Between two changes, a click shows 20 more lines. **Whole file**, next to the name, shows all the content of the file with the changes in place, also for a file that only moved. Another click goes back to the changes.

To comment, hover a line and click the `+` next to its number. Drag from that `+` to another line to comment on several lines. To comment on the whole file, use **Comment**, next to its name. **Preview** shows it as the site will. `Ctrl` + `Enter` sends it. Until then, the text is kept in your browser, even if you leave or reload the page. Type `@` to choose someone to mention. Hover a comment to react with an emoji. You can edit and delete your own comments, and **Apply** a suggestion, which adds a commit. A comment is sent at once: there are no pending reviews yet. **Request changes** opens a box to write what has to change: GitHub sends it with the answer, and GitLab as a comment. **Approve** asks for a second click, because the others are told at once. On GitHub, taking an approval back needs the right to write in the repository. When you can comment, new commits and comments are looked for every minute, and when you come back to the page. If new commits arrived since you opened the review, the approval is refused.

On GitHub, public repositories work without an account, for a few pull requests per hour. To comment, to open private repositories, and to see which threads are resolved, add an access token.

### The `.difflight.yml` file

By default, the review follows the folders. With a `.difflight.yml` file at the root of the project, in [YAML](https://yaml.org), the project chooses what everyone reads first, what is quick to read, and what nobody has to read. Its three parts are all optional:

```yaml
# Quick to read: at the end of the list
quick-look: |
  *.lock
  is:moved

# Nobody has to read them: closed, after all the others
hidden: |
  *.pdf
  /assets/

# Your own parts of the project, in the order of the review
sections:
  - name: Domain
    icon: target
    color: purple
    focus: true
    files: |
      src/domain/**

  - name: Back
    icon: server
    color: orange
    files: |
      src/api/**
      src/infrastructure/**

  - name: Tests
    icon: flask
    color: green
    list: true
    files: |
      *.test.ts
      e2e/**
```

**Your sections.** Each one has a `name` and its `files`, then what you want of these:

| Option | What it does |
| --- | --- |
| `icon` | `book`, `box`, `browser`, `card`, `code`, `database`, `flask`, `folder`, `globe`, `heart`, `hidden`, `lock`, `route`, `search`, `server`, `sliders` or `target`. Or any emoji, such as `🚀`: on Windows, `Win` + `.` opens the list. Or [your own drawing](#your-own-icon). Without it, or when it is wrong, a folder |
| `color` | `blue`, `green`, `orange`, `pink`, `purple`, `red` or `teal`. Without it, grey |
| `focus: true` | Colours the name too, for what matters most |
| `list: true` | Shows this section as a plain list, even when the others show their folders |

<a id="your-own-icon"></a>**Your own icon.** `icon` can be a drawing: the `d` of a `<path>` in an SVG, on a grid of 24, as on [Lucide](https://lucide.dev) or [Tabler](https://tabler.io/icons). It is drawn with a line, in the colour of the section:

```yaml
icon: M4 6h16v12H4zM4 10h16
```

Only this text is accepted, not a whole SVG. When an icon has several paths, write them one after the other, each starting with a capital `M`.

**Which files.** After the `|`, write one rule per line, as in [`.gitignore`](https://git-scm.com/docs/gitignore#_pattern_format). A list works too, `["*.pdf", "/assets/"]`, but YAML then wants quotes around what starts with `*` or `!`.

| Rule | Files |
| --- | --- |
| `*.pdf` | Every PDF, in any folder |
| `/assets/` | The `assets` folder at the root, with all it contains |
| `src/domain/**` | Everything in `src/domain` |
| `!*.sql` | Takes these files out of the rules above it |
| `is:moved` | Moved or renamed, without any other change |
| `is:whitespace` | Only spaces and line breaks changed, where indentation has no meaning |
| `is:generated` | Those that GitLab marks as generated. GitHub does not say it |

The `is:` rules are about what happened to a file, which its name cannot say. `!` does not work on them.

**When several parts want a file**, `hidden` wins, then `quick-look`, then the last of your sections. Above, `src/domain/price.test.ts` is in **Tests**, not in **Domain**. So put a wide rule, such as `src/**`, before the more precise ones. What no part wants is in **Everything else**, so no file is ever lost.

**Quick look.** Without `quick-look`, Difflight chooses [these files](#review-mode) by itself. With it, only what you write counts. This one does the same as Difflight by itself, so copy it, then add and remove what you want:

```yaml
quick-look: |
  # Lock files
  *.lock
  package-lock.json
  npm-shrinkwrap.json
  pnpm-lock.yaml
  packages.lock.json
  gradle.lockfile
  .terraform.lock.hcl
  Package.resolved
  bun.lockb
  go.sum

  # Snapshots of the tests
  *.snap
  __snapshots__/
  *-snapshots/

  # Generated code
  *.min.js
  *.min.css
  *.js.map
  *.css.map
  *.pb.go
  *.pb.cc
  *.pb.h
  *_pb2.py
  *_pb2_grpc.py
  *.g.dart
  *.g.cs
  *.gen.ts
  *.generated.*
  *_generated.*
  zz_generated*
  __generated__/
  is:generated

  # Code of others
  vendor/
  node_modules/

  # Moved or renamed, with nothing else changed
  is:moved

  # Only spaces and line breaks changed
  is:whitespace
```

**Hidden and quick files** do not count in what is left to read. One click still opens them. A file with a comment is never there: it stays in its section.

**On the screen.** A section folds once all its files are reviewed. Inside a section, the files are in their folders. Above the list, one button turns your sections on or off, and two others choose between folders and a plain list: they work together, in any combination. Without the sections, the hidden files are in **Quick look**.

**A mistake in the file**, such as an unknown colour, is written above the list. The rest of the file still counts.

**Help in your editor.** With this first line in the file, the editor suggests the icons, the colours and the options, and underlines what does not exist. In VS Code, it needs the [YAML extension](https://marketplace.visualstudio.com/items?itemName=redhat.vscode-yaml):

```yaml
# yaml-language-server: $schema=https://raw.githubusercontent.com/Ar-mane/difflight/main/difflight.schema.json
```

**Where to put it.** Difflight reads the file on the target branch, often `main`, and not in the change itself: nobody can hide files from who reviews them. So it works once it is merged, for every open merge request and pull request to that branch. Without the file, nothing changes.

### The GitHub access token

It is optional. GitLab does not need one: there, Difflight uses your session, which GitHub's API does not accept.

In the **Sites** tab of the pop-up, add `github.com` or the address of your company's GitHub, in the **GitHub** part. Then **Create a token** opens the right page of that GitHub, with the permissions already filled in. Paste the token beside it. What it needs:

- **Repository access**: only the repositories you review.
- **Pull requests**: Read and write, to comment, reply, react, approve and request changes. Read-only is enough to only read.
- **Contents**: Read and write. GitHub wants it to resolve and reopen threads, and Difflight never uses it to change code. Read-only is enough if you do not resolve any: whole files still show.
- **Actions**: Read-only, to show the last pipeline of a private repository. A token made before this feature does not have it: edit it on GitHub, or do without the pipeline.
- For a project where you are not a member, GitHub only accepts a **classic token**, which has its own link, with `public_repo`, or `repo` when it is private. It opens every repository you can reach, so prefer the other kind when you can.

How Difflight uses and protects it:

- It stays in this browser (`chrome.storage.local`). Chrome does not sync it, and the author never receives it.
- Each GitHub has its own token, only sent to the API of that GitHub, over an encrypted connection: `https://api.github.com` for github.com. A GitHub without https is refused.
- Only the extension itself can read it. Web pages, other extensions, and even the part of Difflight that runs in the page cannot. The pop-up never shows it again.
- Difflight only answers requests that come from a page of a GitHub in your list, for that same GitHub, and only those on a fixed list: read your user name, the people you can mention, pull requests, their comments, pipelines, commits and files; preview, send, edit and delete comments; react; resolve and reopen threads; approve, take an approval back and request changes. Nothing in it can merge, push, or change code or settings, even if the token could.
- It is erased at once when you remove it, or when you remove its GitHub from your sites. Uninstalling the extension erases it too.
- You decide what it can do: choose the repositories, give only the permissions above, and an expiry date. The link in the pop-up proposes 90 days. You can revoke it on GitHub at any time.
- Chrome keeps it in your profile without encrypting it, as it does for the data of every extension. Someone who can open your computer session could read it, so lock your computer.

## Install

You need Chrome 123 or later.

1. [Download the latest version](https://github.com/Ar-mane/difflight/releases/latest/download/difflight-chrome.zip) and unzip it in a folder that you keep: Chrome reads the extension from there.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose that folder.
4. Open your GitLab, click the Difflight icon, then **Turn on**, and accept Chrome's request.

You can also paste the link of a GitLab or of a GitHub in its part of the **Sites** tab.

Chrome does not update an extension installed this way. For a newer version, replace what is in the folder, then click the reload arrow of Difflight in `chrome://extensions`.

To build it yourself, you need [Node.js](https://nodejs.org) 22 or later and [pnpm](https://pnpm.io). Run `pnpm install`, then `pnpm build`, and choose the `.output/chrome-mv3` folder in step 3.

## Privacy

The author receives no data from you. Difflight only talks to the sites you add: each GitLab, with your session, and the API of each GitHub, with its token if you gave one. See [how this token is protected](#the-github-access-token). Difflight sends something only when you comment, preview, edit or delete a comment, react, apply a suggestion, reply, resolve, approve or request changes. It only runs on the sites you add, and your settings stay in Chrome's storage, which Google syncs if you turned sync on. See the [privacy policy](store/PRIVACY.md).

## Limits

- **Review mode** only uses the official APIs, so it does not depend on how the pages look. It was tried on gitlab.com and github.com. It should work from GitLab 16.11, but **Request changes** needs 19.0. GitHub Enterprise can be added, but was never tried on a real one.
- **Diff colours** on GitLab's own pages work from 16.11. They rely on names inside those pages, which a GitLab update can change. They do not exist on GitHub's own pages.
- Review mode does not show yet: comments on the whole merge request or pull request, and comments on commits.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) explains how the code is organised, its rules and its commands.

## License

[MIT](LICENSE)

Difflight is an independent project, not affiliated with GitLab Inc. or GitHub, Inc. GitLab is a trademark of GitLab Inc. and GitHub of GitHub, Inc.

The file and folder icons come from [vscode-icons](https://github.com/vscode-icons/vscode-icons). They keep [their own license](public/icons/vscode/LICENSE.md), CC BY-SA 4.0. The code is coloured by [highlight.js](https://highlightjs.org), and the screens are drawn by [Svelte](https://svelte.dev). [dbml](https://dbml.dbdiagram.io) reads the schemas, and [dagre](https://github.com/dagrejs/dagre) places their tables. [js-yaml](https://github.com/nodeca/js-yaml) reads the file of a project. [Their licenses](public/licenses) are BSD-3-Clause, MIT and Apache 2.0.
