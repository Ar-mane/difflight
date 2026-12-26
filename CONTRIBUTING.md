# Working on Difflight

Difflight is a Chrome extension in plain JavaScript: no build step, no runtime dependency. Chrome runs the files of `extension/` as they are.

[JOURNAL.md](JOURNAL.md) tells what was done, what was decided and what comes next.

## How it works

1. The user adds a GitLab site in the pop-up and accepts Chrome's permission request.
2. `background.js` asks Chrome to run the content script on that site.
3. On a diff page, `content/main.js` does two things:
   - it **recolours** the lines and words that GitLab already marks, with CSS;
   - it **highlights** the changed text that GitLab does not mark, found by `content/changed-text.js`.
4. When a setting changes, or when GitLab loads more of the diff, it does this again.

## Where things are

| File | Its one job |
| --- | --- |
| `extension/background.js` | Runs the content script on the allowed sites |
| `extension/shared/settings.js` | Default settings, validation, storage |
| `extension/shared/sites.js` | GitLab addresses and permissions |
| `extension/shared/gitlab-selectors.js` | Everything we know about GitLab's HTML |
| `extension/shared/design.css` | Every colour and size of Difflight |
| `extension/shared/diff-css.js` | Turns the settings into CSS |
| `extension/content/changed-part.js` | Compares two lines of text |
| `extension/content/change-blocks.js` | Groups the changed lines of a file |
| `extension/content/changed-text.js` | Finds the text to highlight in the page |
| `extension/content/paint-diff.js` | Applies the settings to the diff of a page |
| `extension/content/main.js` | Starts, then follows page and settings changes |
| `extension/review/review-files.js` | Reads the files of a review, and marks them as reviewed |
| `extension/review/quick-look.js` | Tells which files rarely need a careful read, and why |
| `extension/review/review-tree.js` | Groups the files by folder, reviewed ones first |
| `extension/icons/find-icon.js` | Finds the icon of a file or folder from its name, in the background |
| `extension/icons/vscode/` | The icons and their names, written by `pnpm icons`, with their own license |
| `extension/review/tree-icon.js` | Asks the background for an icon and shows it |
| `extension/review/review-decision.js` | Approves or requests changes through GitLab's API |
| `extension/review/decision-buttons.js` | The **Approve** and **Request changes** buttons, clicked twice to confirm |
| `extension/review/diff-zoom.js` | The buttons for the size of the code, saved in the profile |
| `extension/review/review-panel.js` | The title bar and the list of files |
| `extension/review/review-resizer.js` | The edge to drag to widen the list, and its remembered width |
| `extension/review/review-page-css.js` | Hides everything but the diff in GitLab's page |
| `extension/review/review-comment-css.js` | Turns GitLab's comment boxes and threads into small pop-ups |
| `extension/review/comment-emojis.js` | The row of emojis in a comment box |
| `extension/review/review-mode.js` | Enters and leaves the review, opens files, handles keys |
| `extension/popup/state.js` | What the pop-up shows, and saving it |
| `extension/popup/page.js` | The elements of the pop-up, its messages and questions |
| `extension/popup/*-view.js` | One tab of the pop-up each |
| `extension/popup/preview.js` | The preview, painted by the same code as GitLab pages |
| `extension/popup/color.js` | Colour conversions and contrast |
| `extension/popup/popup.js` | Starts the pop-up |
| `tests/` | Tests, outside `extension/` so that they are never shipped |
| `tests/helpers/` | Loads the scripts as Chrome does, with a fake Chrome and small GitLab pages |

## Common changes

- **A GitLab update broke the colours**: fix `gitlab-selectors.js`, then update `tests/helpers/gitlab-pages.js` to match.
- **Add a setting**: add its default in `settings.js` (and its limits if it is a number), then an `<input>` with its name in `data-setting` in `popup.html`. Saving and import then work without more code.
- **Add a palette**: add it to `popup/palettes.js`.
- **Add a file**: list it in `CONTENT_SCRIPT_FILES` in `background.js` and/or in `popup.html`, after the files it uses.

## Commands

    pnpm install         # once
    pnpm check        # everything below; run it before each commit
    pnpm lint         # code rules
    pnpm test             # tests
    pnpm format       # fixes the layout

The tests use small copies of GitLab's HTML. After a change in `content/`, also look at a real merge request.

## Code rules

ESLint checks the rules marked with ✓, and Prettier handles the layout.

1. **Names say what a thing is or does.** Functions start with a verb (`findRanges`), booleans read as a question (`isHugeBlock`). No one-letter names ✓
2. **One function, one job.** 40 lines, 3 parameters, 2 levels of nesting at most ✓
3. **Leave early.** Handle the special case first with `return`, then write the normal case without `else`.
4. **Calculate apart from changing.** A function that finds something does not also change the page or the storage.
5. **Name the numbers and conditions that are not obvious**, such as `UPDATE_DELAY_MS`.
6. **Comments say why**, not what. If a comment explains what the code does, look for a better name first.
7. **`const` first, `===` always, braces always** ✓
8. **No clever shortcuts**: no nested ternary ✓, no assignment inside a condition or a call.

### Design

Difflight looks like a code editor: small, flat and dense, so that the code stands out.

- **Colours and sizes come from `shared/design.css`.** To change the look, change that file. A test refuses any other colour.
- **Each colour has one meaning**, so that every state is easy to spot:
  - blue: where the user is, and the next step;
  - green: approve, resolve, reviewed;
  - red: request changes, and errors;
  - amber: open threads, and a click to confirm.
- **Strong fills are for actions**. A decision already made gets a soft fill of the same colour.
- In the diff, and next to file names, green and red mean added and removed.
- **Three text sizes**: `small` for details, `text` for the interface, `reading` for comments.
- **Two heights**: `control` for buttons, fields and rows, `bar` for title bars.
- **Lines, not shadows**, except for comments: they are small pop-ups, so that nobody takes them for code.
- **Spaces** are 4, 8 or 12 pixels.

### How review mode stays compatible with GitLab

It never moves or rebuilds GitLab's diff: it hides the rest of the page with CSS, and adds its own panel in a shadow root. Comments, suggestions and pending reviews are therefore GitLab's own. The only thing it adds inside them is the row of emojis. When GitLab has a control, such as the "Viewed" checkbox, Difflight clicks it.

### What a pop-up cannot do

Chrome closes the pop-up when it loses focus, which its own windows can cause. So in `popup/`:

- save the site before asking for its permission;
- use `askConfirmation`, not `confirm()`;
- do not use file or colour inputs: profiles are copied and pasted, and colours have their own editor.

### Why there is no `import`

Chrome runs content scripts as plain scripts that share one scope. So each file says at the top what it takes from the others (`global`) and what it gives (`exported`). Read them as imports and exports: ESLint reports a missing `global`.

### Sources

- [Google JavaScript Style Guide](https://google.github.io/styleguide/jsguide.html)
- [Clean Code JavaScript](https://github.com/ryanmcdermott/clean-code-javascript)
- [ESLint configuration files](https://eslint.org/docs/latest/use/configure/configuration-files)
- [Chrome content scripts](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts)
