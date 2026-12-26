# Journal

What was done, in order, why, and where we stopped. Read "Where we are" first, and update it at the end of each work session.

## Where we are

- **Branch**: `refactor-and-popup`. Nothing is pushed, there is no remote yet, and nothing is merged into `main`.
- **Committed**: everything, up to step 15 below.
- **Tests**: 140, all passing. `pnpm check` runs everything.

### Next

1. The list of files still counts resolved threads: "1 thread" stays after it is resolved. GitLab removes a folded thread from the page, so its state has to be found elsewhere.
2. Look at review mode with an account that uses GitLab's dark mode. It was only simulated.
3. Before going public:
   - translate `store/FICHE-STORE.md` and `store/PRIVACY.md` from French to English;
   - replace the contact placeholder in `store/PRIVACY.md`;
   - replace the old store images `3-couleurs.png` and `4-profils.png`;
   - decide whether the email address in the commits may be public;
   - choose the new version number: the manifest still says 3.1;
   - merge into `main`, then push.

### Never tried

- Approving the merge request of someone else. Both buttons were only used for real on the user's own, in a private test project.
- Sending a whole review, with pending comments, from review mode.
- GitLab 16.11 or older in review mode, which needs the recent diff page.
- A file with only whitespace changes, in a real page.

### Ideas, not decided

- Check the names of `gitlab-selectors.js` against the newest GitLab every week, to know before the users when an update breaks something.
- Show only what changed since the last visit.
- Group the files that all have the same small change.
- Follow a name from file to file.
- Make dragging the edge of the list smoother with 100 files or more.

## Decisions to keep

- **Outside review mode, Difflight only changes the code diff**: colours, marked text and code size, on the sites in the list. The one addition is the "Review mode" button, which has an option to hide it.
- **Everything else is only for review mode**: list of files, title bar, comments, emojis. Leaving the review removes it.
- **One profile at a time, for all sites.** A profile is not tied to a site.
- **Plain JavaScript, no build step**, small files with one job, and comments only when they are needed.
- **GitLab's own diff and comment form stay in place.** We restyle them, never rebuild them.
- **The look of a code editor**, small and flat. Comments are the exception: fully flat was tried and refused, so they are small pop-ups.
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
