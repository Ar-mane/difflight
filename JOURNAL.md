# Journal

What was done, in order, why, and where we stopped. Read "Where we are" first, and update it at the end of each work session.

## Where we are

- **Repository**: https://github.com/Ar-mane/difflight, public. Everything is on `main`, and only `main` is there.
- The other branches are only on the author's computer. `svelte-migration` is merged. The branch `own-review-screen` keeps the last version in plain JavaScript, and `refactor-and-popup` the old review mode, which restyled GitLab's page.
- **Tests**: `pnpm check` runs everything, and all pass.

### Next

1. Pending reviews: write several comments, then send them together. Today, each one is sent at once.
2. Comments that are not on a line, the description of the change, images, and attached files.
3. On GitHub: comment, reply, resolve, approve and request changes. It needs a token that can write.
4. Run `pnpm check` on GitHub at every push.
5. Wait for the answer of the Chrome Web Store on version 1.0.1, sent on 2026-12-28. Once approved, it goes online by itself, unlisted: only people with the link find it.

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

### 18. Migration, steps 2 to 4: everything in TypeScript and Svelte

- Moved the connections, the diff logic, the review and the pop-up to `src/`, with all their tests. `extension/` and `tests/` are gone.
- One class holds what the review shows, one holds what the pop-up shows, and the `.svelte` files only draw them.
- Compared the old and the new version in Chrome on a public change of each site: same lines, marks, threads and characters. The screens are the same to the pixel, in light and dark, except for the title bar on GitHub, 8 pixels narrower.
- On the test project: wrote a comment, resolved it, and checked that **Approve** asks for a second click.
- The tests found one bug of the new pop-up, now fixed: a colour that the sliders cannot give exactly made them turn in circles.
- Then removed the tests that only repeated others or checked details of the look. A test stays only if breaking the code it covers would hurt someone.
- Then added tests for what would really hurt: large changes read to the end, files that are cut or not sent, comments on renamed files, the two decision buttons, ticks after a change, and the protection of the GitHub token. Each was proved by breaking the code it covers.
- To know: WXT builds every file of `entrypoints/`, so tests cannot be there. `pnpm check` also builds, to catch this.

### 19. Writing tools in the comment box

- The tools of step 7 were GitLab's own buttons, so they went away with step 16. They are back in our box: Suggest change, bold, italic, code, link and the ten emojis. Ctrl + Z undoes them.
- Suggest change is only there on a line of the new version, for a new comment or a reply: GitLab cannot replace another one.
- Tried on the test project: wrote a comment with a suggestion, sent it and resolved it.

### 20. Several lines, drafts, hidden lines, suggestions, editing

Sixteen missing features were listed, in three groups. The user chose group A, which is done:

- **Several lines**: drag from one "+" to another line, up or down. Suggest change then takes them all.
- **Drafts**: an unsent comment is kept in the storage of the site, after leaving or reloading. A pencil marks its file. If its line is gone, the text is shown at the top of the file.
- **Hidden lines**: buttons between the changes show 20 more, on both sites.
- **Suggestions** show what they replace. Apply adds a commit, after a second click.
- **Edit and delete**, for the user's own comments only.

To know:

- GitLab gives the comments through GraphQL, but the suggestions and the first line of a thread only through its older API, which refuses people who are not signed in. So these details are optional.
- When a commit touches a commented line, GitLab adds a note of its own to the thread. A thread with only such notes is hidden.
- Tried on the test project, where one suggestion was applied (commit `638eea55`), and signed out on a public change of each site.

Next, group B: pending reviews, comments that are not on a line, the description, images. Group C: writing on GitHub, only what changed since the last visit, search in all files, preview, names after @.

### 21. Only three shortcuts

- N opens the next file, B the previous one, and X marks the file as reviewed, then opens the next one. The user wants no other key, so J, K, V, S, + and - are gone, and so is the jump to the next open thread, which had no button.
- Ctrl + Enter still sends a comment, and Escape still closes an empty box.

### 22. The public page

- Difflight went public on GitHub. The user chose to keep their email address in the commits.
- The store texts are in English, and tell about GitHub, the unsent comments and the token. For questions, they point to the issues of the repository.
- The pictures are new, with English titles. The merge request in the review mode pictures is invented, so no real person is in them. The diffs in the before and after pictures are real, from `gitlab-org/cli`.

### 23. Ready for a wide release

Tried on a private project made for this (`difflight-release-test`, 62 changed files), with real mouse events, then with the network cut and answers that are late or broken. What was wrong, and is fixed:

- **Edit and Delete** were drawn in the column of the avatar, half cut off, and only while the mouse was over the comment. They are now on the right, always visible, as two icons: a blue pencil and a red bin.
- **A resolved thread** has a green edge and a small green tag, “✓ Resolved”. The rest keeps the normal colours: a card that is green everywhere was too much. The user picks this colour in the pop-up, under **Resolved**.
- **Choosing lines**: pressing "+" and letting go beside it opened nothing. Each "+" left one more empty box. A range from a removed line to an added one was shown as one line. Escape now forgets a range that is being chosen.
- **Sending**: a comment that was sent, but could not be read back, was called "not sent", so it could be sent twice. Now it is sent once, the comments are read again until the new one is there, and a notice says when it is not. Going to another file while sending changes nothing.
- **Throwing away**: a double click on Delete no longer deletes, and Cancel asks first when something is written.
- **New commits** are announced, with a button that loads them in place.
- **Threads of a file that left the change** are still shown.
- **Errors** say what to do: no connection, signed out, too many requests, GitLab in trouble, no access. When loading fails, there is a **Try again** button.
- **Storage** of the site that is full, blocked or broken no longer stops the review.
- **An update of the extension** while a page is open no longer leaves two buttons, or one that does nothing.

To know:

- jsdom does not draw, so no test can see a button in the wrong place. Look at the screen, or ask the browser which element is under the mouse.
- A draft belongs to the text of its line, not only to its number. Drafts written before this step are shown at the top of their file.

### 24. Reactions, preview and a reply field

- **Reactions**: six emojis show up when the mouse is over a comment. Those already given are under the text, with who gave them. A click on one adds or removes the user's own, at once: if GitLab refuses, it is taken back with the reason. GitLab only: GitHub is still read only.
- **Preview** next to the writing tools shows the comment as GitLab will. A suggestion is shown as green lines.
- **A reply field** is always at the bottom of a thread, as on GitLab and GitHub. A click opens the whole box.
- The pencil and the bin are thin and grey, and take their colour under the mouse. A line separates the writing tools from the emojis.
- **No strip above a thread any more**: it repeated the name and the line. A thread is never folded. Its place is written only when the lines around do not show it: several lines, an older version, or a line that is not on the screen.
- **The list of files has two modes**: folders, or files only with their folder after the name. The order is the same, so N and B do not change. The choice is remembered.
- The list is calmer: the numbers of lines take their colours under the mouse only, a folder shows its number of files until one is reviewed, and its guide lines show under the mouse.

### 25. Ready for the Chrome Web Store

- The name is now **Difflight**: it also works on GitHub. The version is **1.0.1**, written in `package.json` only.
- The texts tell about reactions, the preview and the two lists of files. The pictures show the new look, and one is about comments. It replaces the one about new lines, as the store takes five.
- Before the user adds a site, the pop-up says what Difflight reads there, as the store asks for it.
- **Sent to the store on 2026-12-28**, free, unlisted, in all regions. Its ID is `bdnlhcnjgjcmfppbdhcmehnjbboahnnc`. The data ticked: identity, sign-in, personal messages and website content.
