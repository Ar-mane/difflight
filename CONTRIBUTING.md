# Working on Difflight

Difflight is a Chrome extension in plain JavaScript: no build step, no runtime dependency. Chrome runs the files of `extension/` as they are.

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
| `extension/shared/diff-css.js` | Turns the settings into CSS |
| `extension/content/changed-part.js` | Compares two lines of text |
| `extension/content/change-blocks.js` | Groups the changed lines of a file |
| `extension/content/changed-text.js` | Finds the text to highlight in the page |
| `extension/content/paint-diff.js` | Applies the settings to the diff of a page |
| `extension/content/main.js` | Starts, then follows page and settings changes |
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
