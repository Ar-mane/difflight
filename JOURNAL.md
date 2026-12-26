# Journal

What was done, in order, why, and where we stopped. Read "Where we are" first, and update it at the end of each work session.

## Where we are

- **Branch**: `svelte-migration`, started from `own-review-screen`. Nothing is pushed, there is no remote yet, and nothing is merged into `main`.
- **In progress**: the move to TypeScript, WXT and Svelte. The new code is in `src/`. The extension that works is still the plain JavaScript one in `extension/`, until the last step.
- **Committed**: up to step 16 below, on `own-review-screen`. Step 17 is not committed yet. The branch `refactor-and-popup` keeps the old review mode, which restyled GitLab's page.
- **Tests**: `pnpm check` runs everything, and all pass.

### Next

1. Finish the migration, without adding features on the way:
   - connections: shared types, then `hosts/` and the diff logic, with their tests;
   - screens: the review, then the pop-up, looking the same as now. The page script also has to colour GitLab's own diffs, as `content/` does;
   - clean up: move `extension/icons`, remove `extension/` and the old tests, rewrite CONTRIBUTING and the install steps, and try both sites for real.
2. On GitHub: comment, reply, resolve, approve and request changes. It needs a token that can write.
3. What the old review mode had and the new one does not have yet: pending reviews, a button to suggest a change, bold and code buttons, emojis, attached files, editing a comment.
4. Show the hidden lines around a change, images, and comments that are not on a line.
5. Before going public:
   - choose a name: "Difflight for GitLab" is now too narrow;
   - translate `store/FICHE-STORE.md` and `store/PRIVACY.md` from French to English, and tell about GitHub in the first one;
   - replace the contact placeholder in `store/PRIVACY.md`;
   - replace the old store images `3-couleurs.png` and `4-profils.png`;
   - decide whether the email address in the commits may be public;
   - choose the new version number: the manifest still says 3.1;
   - merge into `main`, then push.

### Never tried

- A GitHub token: private repositories and resolved threads were only tested with fake answers.
- Approving the merge request of someone else.
- Review mode on a self-hosted GitLab, on another version than gitlab.com, or on a GitLab installed in a folder of its site.
- A change so large that GitLab does not send it.

### Ideas, not decided

- Show only what changed since the last visit.
- Group the files that all have the same small change.
- Follow a name from file to file.

## Decisions to keep

- **Outside review mode, Difflight only changes the code diff**: colours, marked text and code size, on the sites in the list. The one addition is the "Review mode" button, which has an option to hide it.
- **Review mode never restyles a page.** It draws its own screen above it, with data from the official API. This replaced the restyling of GitLab in step 16.
- **`review/` and `hosts/` do not know each other**, so that adding a site does not change the screen.
- **GitLab uses the session, GitHub uses a token.** GitHub's API does not accept the session. The token stays in the background, out of reach of the pages.
- **One profile at a time, for all sites.** A profile is not tied to a site.
- **TypeScript, WXT and Svelte**, chosen by the user for less code that is simple to read and maintain. This ends the rule of having no build step. Small files with one job, and comments only when they are needed.
- **TypeScript stays on version 6** until typescript-eslint accepts 7.
- **The look of a code editor**, small and flat. Comments are the exception: fully flat was tried and refused, so they are small cards.
- **Strong colours with one meaning each**: blue for the current file and the next step, green for go or done, red for stop, amber for open threads and confirmations. One accent for everything was too quiet.
- **The list of files is a tree with checkboxes**, reviewed files first.
- **Everything is in English**, and the license is MIT.

## What we did

### 1. The start (`271a27f`)

Difflight for GitLab 3.1, as it was before this work.

### 2. A clean code base (`a5fbb5d`)

- Reviewed the code, then split it into small files with one job each.
- Fixed profile names, refused saves, invalid imports and settings pages that showed old values.
- Added tests, ESLint, Prettier, the MIT license, the README and CONTRIBUTING.

### 3. The toolbar pop-up (`e512b02`)

- Replaced the settings page with a pop-up: live preview, colours changed by a click in it, and one click to turn Difflight on for the open site.
- Profiles are shared by copy and paste, as Chrome closes a pop-up that opens a file window.

### 4. Review mode (`afc7674`)

- Hid everything but the diff, one file at a time, with the keys J, K, V and N.
- The first side list was refused. After a few tries it became a tree with checkboxes, with reviewed files first.
- Added the icons of vscode-icons, found by file name, extension and folder name.
- Made the list resizable, with its width remembered.
- Translated the extension from French to English.

### 5. Quick look (`6f2cc6a`, like steps 6 to 9)

- Grouped at the end of the list the files that rarely need a careful read: lock files, snapshots, generated and third-party code, moved files, whitespace.
- A file with a thread is never in that group.

### 6. Commenting in review mode

- Commenting was impossible in reviewed files, because GitLab folds them. They now stay open.
- An empty comment box no longer counts as a thread, and GitLab Duo's column is hidden.

### 7. A lighter comment box

- Made GitLab's box small, with fewer tools.
- Tried words to begin a comment (question, suggestion, nitpick…), then removed them: not useful.
- Brought back Suggest change, bold, italic, code, link and attach, and added ten emojis.

### 8. Threads

- Checked several threads on a line, replies, resolving and reopening.
- N now stops at the start of a thread, not in its middle.

### 9. The design system

- There were about 40 colours, 13 corner shapes and 23 heights. They are now in `extension/shared/design.css`, and a test refuses colour codes elsewhere.
- Three styles were drawn: Editor, Chat and Highlighter. Editor was chosen, for every screen.
- Comments between the lines of code looked too flat, so they became pop-ups again.

### 10. Nothing left behind after a review

- Compared a page before, during and after a review. Outside it, only the code diff changes.
- Found and fixed one leftover: the emojis stayed in a comment box that was open when leaving.

### 11. Approve and Request changes

- Added both buttons to the title bar. GitLab's diff page has none to click, so they use its API, with the session of the user.
- They ask for a second click, because the others are told at once.
- An approval names the version that was reviewed: GitLab refuses it if newer commits arrived.
- This is the first time Difflight sends something to GitLab by itself, so the privacy texts say it.
- Trying them for real showed two problems that fake answers had hidden, both fixed: an author who is not a reviewer cannot request changes, and a refused approval could be sent again for commits that were not reviewed.

### 12. Strong colours

- The buttons and states were hard to spot. Each colour now has one meaning, listed in CONTRIBUTING.md.
- Approve is green, Request changes is red, and a click to confirm is amber. Threads have an amber edge while open and a green one once resolved.

### 13. Softer borders, one font, and zoom

- The dark outlines, the amber edge that curled around a thread and two mixed fonts looked wrong. On GitLab, Difflight now uses GitLab's font, a little larger, with light outlines.
- Added `−`, the current size and `+` to the title bar, with the same keys. They change the code size of the profile, like the slider of the pop-up.

### 14. A neater reply box

- A reply is now the bottom of its thread instead of a box in a box, with "Resolve thread" on the line of the buttons. When a comment is edited, the button says "Save".

### 15. Which versions of GitLab work

- **Diff colours** depend on class names. The classic diff page has the same ones from 16.11 to at least 19.3.
- **Review mode** needs GitLab's new diff page, Rapid Diffs. In merge requests it is available since 18.0 behind a flag, on for self-managed since 19.0, the default since 19.4, and the only one since 19.6.
- **Approve and Request changes** use GitLab's official API. `mergeRequestRequestChanges` is missing in 18.6 and there in 19.0, so it exists wherever review mode is on by default.
- **Conclusion**: the approach is right. An extension has no official way to restyle a diff, so class names are the only choice, and they are kept in one file. For anything that sends, use the API.

### 16. Our own review screen, for GitLab and GitHub

- The user wanted a design of our own that does not fight the styles of GitLab, and that works on other sites too.
- Built it again: `hosts/` reads GitLab and GitHub through their APIs into one common shape, and `review/` draws it. The code that restyled GitLab's page is gone.
- Kept from before: the tree with its icons, Quick look, the profiles, zoom, and the two decision buttons.
- New: side by side or unified, code colouring, changed words found one by one instead of one wide part, resolved threads folded and no longer counted, and ticks that go away when a file changes.
- The review is only loaded when it is opened, so other pages stay light.
- Tried for real: comments on added, removed and unchanged lines, a reply and resolving, in the private test project. Reading a pull request and commits on github.com.

### 17. Migration, step 1: the tools

- WXT builds the extension, Svelte draws the screens, Vitest runs the new tests. `pnpm build` writes `.output/chrome-mv3`, and `pnpm check` covers the old and the new code.
- Moved to TypeScript: settings, sites, the address of a change, the background and the page script. The review is only a placeholder that proves that Svelte works in the shadow root.
- The risky point was that WXT does not document sites that each user adds. Checked in a real Chrome, on gitlab.com and github.com: the script is registered only for the allowed sites, starts in tabs that are already open, and loads the review on demand. Only Chrome's own permission window was skipped, by giving access in advance.
