# Working on Difflight

Difflight is a Chrome extension written in TypeScript. [WXT](https://wxt.dev) builds it, [Svelte](https://svelte.dev) draws its screens and [Vitest](https://vitest.dev) runs its tests.

[JOURNAL.md](JOURNAL.md) tells what was done, what was decided and what comes next.

## Commands

    pnpm install      # once
    pnpm preview      # the review in a normal page, which follows your changes at once
    pnpm dev          # opens a Chrome with Difflight, which follows your changes
    pnpm check        # everything below; run it before each commit
    pnpm lint         # code rules
    pnpm types        # types
    pnpm test         # tests
    pnpm build        # writes .output/chrome-mv3
    pnpm try          # opens the build on two real pull requests
    pnpm format       # fixes the layout
    pnpm colors       # a page with every colour, in light and in dark
    pnpm zip          # the file for the Chrome Web Store

## See a change at once

`pnpm preview` opens the review screen in a normal page, with a real pull request and without the extension. Leave it open beside the code:

- A change in a style or a component shows up at once, and the open file stays open. After a change in the logic (`.ts`), the page loads again by itself.
- For another change, of GitHub or GitLab, add its address: `http://localhost:5199/preview/?url=https://github.com/owner/name/pull/1`.
- For GitHub, it needs the [GitHub CLI](https://cli.github.com), signed in. GitLab is asked without an account: only public projects work, and the review is read only.
- It asks once, then keeps the answers in `.output/`: `pnpm preview --fresh` asks again.
- It only reads: a comment is refused, and never reaches the pull request.

It has no pop-up and none of Chrome's permissions, and cannot open a private project of GitLab. For those, and before a release, use `pnpm dev` or `pnpm try`.

## Releases

Each push on `main` runs `pnpm check`, then puts the zip in the [release](https://github.com/Ar-mane/difflight/releases) of the version written in `package.json`. The same version replaces its release: change the version to keep the previous one. The Chrome Web Store is apart: its zip, texts and pictures are sent by hand.

## How it works

1. The user adds a site in the pop-up and accepts Chrome's permission request.
2. `background.ts` asks Chrome to run `page.content.ts` on that site.
3. On GitLab's own diffs, that script does two things:
   - it **recolours** the lines and words that GitLab already marks, with CSS;
   - it **highlights** the changed text that GitLab does not mark, found by `page/changed-text.ts`.
4. On a merge request, a pull request, a commit, or their list, it also shows the **Review with Difflight** button. A click loads `review.ts`, which opens the review.

## Where things are

| Folder | Its one job |
| --- | --- |
| `src/entrypoints/` | What Chrome starts: the background, the page script, the review and the pop-up. Nothing else may go there: WXT builds each file |
| `src/hosts/` | Talks to GitLab and GitHub, and turns their answers into one shape |
| `src/review/` | The review screen |
| `src/popup/` | The pop-up |
| `src/page/` | Colours GitLab's own diffs |
| `src/lib/` | What several parts use: settings, sites, addresses, messages |
| `preview/` | The page of `pnpm preview`, for development only. It is outside `src/`, so it is never in the extension, and ESLint refuses that `src/` uses it |
| `src/test/` | Small copies of GitLab and GitHub, a fake Chrome, and the tests of the entry points |
| `src/design.css` | Every colour and size of Difflight |
| `public/` | Copied as it is: icons and licenses |
| `difflight.schema.json` | What an editor knows about `.difflight.yml`. Editors read it on `main`: a test keeps it the same as `review/sections.ts` |

The files to know first:

| File | What it tells |
| --- | --- |
| `hosts/types.ts` | The one shape, and what a site can offer |
| `review/review.svelte.ts` | Everything the review shows, and everything the user can do there |
| `review/ReviewScreen.svelte` | The parts of the screen |
| `popup/popup-state.svelte.ts` | What the pop-up shows, and saving it |
| `lib/settings.ts` | Default settings, validation, storage |
| `hosts/github-api.ts` | The only requests that a GitHub token serves for. The README, the privacy policy, the store text and the pop-up describe them: change them together |
| `page/gitlab-selectors.ts` | Everything we know about GitLab's HTML |

A state class decides, and the `.svelte` files only draw it. Calculations are in plain `.ts` files, next to their tests.

## Common changes

- **Add a site**: see below.
- **A GitLab update broke the colours**: fix `page/gitlab-selectors.ts`, then update `test/gitlab-pages.ts` to match.
- **Add a setting**: add its default in `lib/settings.ts` (and its limits if it is a number), then a line in `popup/OptionTab.svelte`. Saving and import then work without more code.
- **Add a combination of colours**: add it to `popup/palettes.ts`. A test refuses text that is hard to read.
- **Add a writing tool**: add it to `review/writing-tools.ts`.
- **Add a key**: add it to `review/shortcuts.ts`.

The tests use small copies of the sites. After a change in `page/`, `hosts/` or `review/`, also run `pnpm try`: a Chrome without a window opens review mode on the two pull requests of [difflight-release-test](https://github.com/Ar-mane/difflight-release-test), counts the files, the deleted ones, the threads and the broken icons, and writes a picture of each in `.output/`. The first has the cases of real reviews: every kind of file change and of comment. The other has 100 files of 98 types, in up to nine levels of folders. Keep both open, with 100 files at most: if they change, update the numbers in `scripts/try-for-real.js`. For GitLab, look at a real merge request.

## Code rules

TypeScript checks the types, ESLint the rules marked with ✓, and Prettier handles the layout.

1. **Names say what a thing is or does.** Functions start with a verb (`findRanges`), booleans read as a question (`isHugeBlock`). No one-letter names ✓
2. **One function, one job.** 40 lines, 3 parameters, 2 levels of nesting at most ✓
3. **Leave early.** Handle the special case first with `return`, then write the normal case without `else`.
4. **Calculate apart from changing.** A function that finds something does not also change the page or the storage.
5. **Name the numbers and conditions that are not obvious**, such as `UPDATE_DELAY_MS`.
6. **Comments say why**, not what. If a comment explains what the code does, look for a better name first.
7. **`const` first, `===` always, braces always** ✓
8. **No clever shortcuts**: no nested ternary ✓, no assignment inside a condition or a call.

### Design

Difflight is quiet and flat, so that the code stands out.

- **Colours and sizes come from `src/design.css`.** To change the look, change that file. A test refuses any other colour, and any name that does not exist or is not used.
- **A colour is named after its role**, never after how it looks: `primary`, `danger-text`, `file-added`. Two roles can have the same value today, and still change apart. A theme is another value for each `--difflight-color-…`.
- **The colours that the user chooses are apart**: the changed lines and words, and the resolved threads. They are in `lib/settings.ts`, and a theme never touches them.
- **Each colour has one meaning**, so that every state is easy to spot:
  - blue: where the user is, and the next step;
  - green: approve, resolve, reviewed;
  - red: request changes, and errors;
  - amber: open threads, and a click to confirm.
- **Strong fills are for actions**. A decision already made gets a soft fill of the same colour.
- In the diff, and next to file names, green and red mean added and removed. File names have no colour of their own. The letter of a file has its own colour: A green, D red, M blue, R purple.
- **Three text sizes**: `small` for details, `text` for the interface, `reading` for comments.
- **Three heights**: `control` for buttons, fields and rows, `bar` for the title of a file, `top` for the title of the review.
- **One sheet**: everything around the code shares one background, without lines between its parts. Only the code is on a sheet.
- **Lines, not shadows**, except for comments: they are small pop-ups, so that nobody takes them for code.
- **Spaces** are 4, 8 or 12 pixels.

### How review mode works on every site

It never touches the page behind. It asks the site for the change through its official API, turns the answer into one common shape, and draws its own screen in a shadow root. So `review/` knows nothing about GitLab or GitHub, and `hosts/` knows nothing about the screen.

To add a site:

1. recognise its addresses in `lib/change-address.ts`;
2. write `hosts/<site>.ts`, which gives a `ChangeSource`. Only `load` is needed: the title, the files (made with `createFile`) and the threads;
3. add it to `hosts/index.ts`;
4. give it a card in `popup/SiteTab.svelte`.

To let the user write, set `canComment` and add `discussion`. For the two buttons, add `decision`. TypeScript then says what is missing, and `hosts/gitlab.ts` has them all.

### What a pop-up cannot do

Chrome closes the pop-up when it loses focus, which its own windows can cause. So in `popup/`:

- save the site before asking for its permission;
- do not use `confirm()`, nor file or colour inputs: colours have their own editor.
