# Journal

What was done, in order, why, and where we stopped. Read "Where we are" first, and update it at the end of each work session.

## Where we are

- **Repository**: https://github.com/Ar-mane/difflight, public. Everything is on `main`, and only `main` is there.
- The other branches are only on the author's computer. `svelte-migration` is merged. The branch `own-review-screen` keeps the last version in plain JavaScript, and `refactor-and-popup` the old review mode, which restyled GitLab's page.
- **Tests**: `pnpm check` runs everything, and all pass.

### Next

1. Pending reviews: write several comments, then send them together. Today, each one is sent at once.
2. Comments on the whole change, written on the page of the request and not on a line: teammates asked for them, for example at the top of the review. Also its description, and attached files.
3. On GitHub: approve and request changes.
4. Make the extension public in the Chrome Web Store. Version 1.0.1 is approved and online, but unlisted: the search of the store does not show it. To change in the dashboard: Distribution, Visibility, Public, then submit again. Version 1.0.2 was never sent. Version 1.1.0 is ready but not sent: take new pictures first, those of `store/` still show the old design. Then upload `.output/difflight-1.1.0-chrome.zip`, made by `pnpm zip`, and copy the texts and pictures of `store/`. Remove the picture of the profiles there.

### Never tried

- GitHub Enterprise: only tested with fake answers.
- Approving the merge request of someone else.
- Review mode on a self-hosted GitLab, on another version than gitlab.com, or on a GitLab installed in a folder of its site.
- A change so large that GitLab does not send it.

### Ideas, not decided

- Show only what changed since the last visit.
- Follow a name from file to file.

## Decisions to keep

- **Outside review mode, Difflight only changes the code diff**: colours, marked text and code size, on the sites in the list. The one addition is the "Review with Difflight" button, which has an option to hide it.
- **Review mode never restyles a page.** It draws its own screen above it, with data from the official API. This replaced the restyling of GitLab in step 16.
- **`review/` and `hosts/` do not know each other**, so that adding a site does not change the screen.
- **GitLab uses the session, GitHub uses a token.** GitHub's API does not accept the session. The token stays in the background, out of reach of the pages, and only serves for the requests listed in `hosts/github-api.ts` and `hosts/github-queries.ts`. README, privacy policy, store text and pop-up all describe this: change them together.
- **One set of colours and options, for all sites.** Profiles were removed in step 40: the user had no use for them.
- **TypeScript, WXT and Svelte**, chosen by the user for less code that is simple to read and maintain. This ends the rule of having no build step. Small files with one job, and comments only when they are needed.
- **TypeScript stays on version 6** until typescript-eslint accepts 7.
- **Quiet and flat**: the code is a sheet on a soft background, and comments are small cards (step 58). Fully flat comments were tried and refused.
- **Strong colours with one meaning each**: blue for the current file and the next step, green for go or done, red for stop, amber for open threads and confirmations. One accent for everything was too quiet.
- **The list of files is a tree with checkboxes**, reviewed files first.
- **No focus view.** Folding the list of files, fading the lines that did not change and enlarging the code was drawn, and refused: the user finds the screen as it is much better.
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

- The name is now **Difflight**: it also works on GitHub. The version is **1.0.2**, written in `package.json` only.
- The texts tell about reactions, the preview and the two lists of files. The pictures show the new look, and one is about comments. It replaces the one about new lines, as the store takes five.
- Before the user adds a site, the pop-up says what Difflight reads there, as the store asks for it.
- **Sent to the store on 2026-12-28**, free, unlisted, in all regions. Its ID is `bdnlhcnjgjcmfppbdhcmehnjbboahnnc`. The data ticked: identity, sign-in, personal messages and website content.

### 26. Files and colours that are easy to spot

- **The list of files shows what happened to a file**: a deleted one is red and struck through, a new one is green, and a letter says A, D or R, as in VS Code. The title of the open file has the same colours.
- **The six palettes are new.** Before, a palette changed the marked words but left their line green or red, and four of them had the same pale orange. Now it sets the words and the lines together, and the lines are stronger.
- The default is now green and red. Blue and orange suits people who do not see red and green well. Two palettes have white text on a strong colour.
- To do: the pictures of the store and of the README still show the old colours.

### 27. A calmer list of files

- Checkboxes in front of every row, folders too, hid what can be opened. They are now small and on the right, and turn into a green tick.
- **Only files react to the mouse with a background.** Folders are quiet headings: a click folds them, and their checkbox shows under the mouse only.
- Reviewed files fade, icon included. A line separates the quick look from the files to read.

### 28. Two real pull requests to test on

- [difflight-release-test](https://github.com/Ar-mane/difflight-release-test) is public, on GitHub. [The first pull request](https://github.com/Ar-mane/difflight-release-test/pull/1) has 81 files with the cases of real reviews: every kind of file change and of comment. And [the second one](https://github.com/Ar-mane/difflight-release-test/pull/2) has 100 files of 98 types, in up to nine levels of folders. Both have comments as in a real review: questions, replies, suggestions, resolved threads and reactions. **Keep both open, with 100 files at most**: the first version had 588, and the browser lagged. Difflight itself stayed fast: about 20 ms to open a file.
- `pnpm try` opens both in a real Chrome, signed out, and checks what review mode shows. It is not in `pnpm check`, as it needs the network. Signed out, GitHub does not say which threads are resolved, and allows about 60 requests an hour: a few runs, then wait.
- The same two exist on GitLab, in a private project, to try what only works there: writing, replying, resolving and approving.
- They found a bug, now fixed: a comment on a whole file of GitHub was shown as one on an older version.
- Not shown yet, for later: a change of permissions, the reactions of GitHub, and the general conversation of a pull request.
- To know: Git calls a deleted file "renamed" when a new one looks like it.

### 29. Images, preview of pages, and a clearer button

- Images show before and after the change, with their size. Markdown and SVG files have **Code** and **Preview**. In **Split**, before is on the left and after on the right. In **Unified**, images are one under the other, and a Markdown page only shows after.
- The site itself turns Markdown into a page, and we only keep harmless tags, as for comments. Images come from the address of the file on the site, so no new permission is needed.
- GitHub does not say from which commit both branches parted: it costs one more request, asked only when something shows "before".
- The button on the page is now a card with the logo, **Review with Difflight**, and a line that says what it does.
- Tried on both sites. To do: the pictures of the store still show the old button.

### 30. The button among the tabs, and a panel to choose what to review

- **Review with Difflight** is now right of **Changes** on GitLab and **Files changed** on GitHub: the corner was too easy to miss. GitLab keeps its tabs in sight while the page scrolls, GitHub does not. A commit or a list has no tabs, so the card stays in the corner there.
- **Other reviews**, in the title bar, slides a panel in from the left, with what is open in the project. It is closed until asked for. On the list of merge requests or pull requests, the review opens on it.
- Choosing one loads its page, and the review opens by itself: the address stays right, and so does the Back button. It takes about four seconds on GitLab.
- Limits: the 100 most recent of one project. On GitHub, **Waiting for you** and **Yours** need the user to be signed in on the site; not tried there yet.
- To do: the pictures of the store still show the old button and no panel.

### 31. A better panel

The first one was a plain list with three tabs, often at zero, and it went away without sliding.

- It now floats above the review, slides both ways, and follows the mouse: dragged to the left, it closes.
- The list is in groups instead of tabs: **Waiting for you**, **Yours**, **Everyone else**. The faces under the search show only one person.
- Each line has the branch, and says if it is a draft, the one open now, or how many of its files were reviewed.
- The arrows move in the list, Enter opens, Escape closes.
- A project with nothing open says so. `github.com/pulls`, with every project of the user, has no button.

### 32. The panel against the edge again, with numbers

- It is a sidebar over the whole height, without a gap. It still slides, and still closes when dragged to the left.
- The groups and the faces are gone: they broke the order of the dates and hid the filters. Now **All**, **Mine**, **Others**, **To review**, and a list of people, always in sight.
- One list, the newest first, by creation date.
- The number is big, in front of the title: people ask for a review by number. Typed as 17, #17 or !17, it comes first, and Enter opens it.
- Limit: a number that is closed, or not among the 100 newest, is not found.

### 33. A lighter sidebar, and two buttons in a better place

- The sidebar covers the files only, under the title bar, and leaves the code in sight. The number is right before the title, and each item takes two lines when its title is short.
- **All**, **Mine** and the list of people stay. **Others** and **To review** are gone.
- **Other reviews** is gone: the title of the change opens the list, like a menu. **Leave review** is now a cross at the far right, as for any full screen.
- The branches are shown as code, with the short ID of their commit. Both are links, and open in a new tab. On GitLab, the ID of the target is the commit where both branches parted; on GitHub, the one GitHub compares with. A deleted fork has no link.
- The title menu has a visible border, and the cross now says **Exit**.

### 34. A clearer file, and a lighter title bar

- The top of a file shows its icon, its folder in grey, its name in bold, a button to copy the path, and a badge when it is new, deleted or renamed.
- In the list, the open file has a blue edge on the side of its code.
- **Full screen** is now an icon, which leaves more room for the title and the branches.
- While the changes load, grey lines take the place of the code.

### 35. The reviewed button, next to the file

- It was at the top, among the buttons that act on the whole change. It is now on the line of the file, at the right of its name.
- It says **Mark as reviewed**, then a green **Reviewed**. Before, it said **Undo** with an X, which looked like a button to close. The X key still works.
- It stays in sight in a long file. A second button at the end of the file was tried and removed: it said the same thing, out of sight.

### 36. An Exit button that says what it leaves

- A white button with a cross said little. **Exit** now has the logo of Difflight and a door with an arrow, in the colours of the button that opens the review: the way out looks like the way in.

### 37. Comments on a whole file

- **Comment**, on the line of the file, opens a box above the code. It works with every file, even a picture or one without a diff. What is not sent is kept, as for a line.
- These comments, and those of GitHub, say **On the whole file**.

### 38. Comments on GitHub, with a protected token

- With a token, everything about comments works on GitHub as on GitLab: on lines, on a whole file, suggestions, preview, replies, reactions, resolving, editing and deleting. Only applying a suggestion is missing: GitHub's API has no way to do it.
- Without a token, **Read only** says how to add one.
- The token was already kept out of the pages. Now the background also refuses what a review does not need, answers only to the pages of GitHub, and erases the token with the site.
- The pop-up says which permissions the token needs, how it is used and how it is protected. Its link fills in the form of GitHub.
- Tried on the big test pull request, then cleaned up.

### 39. Several GitHubs, and a new Sites tab

- The tab has two cards, **GitLab** and **GitHub**, each with its own list and its own field. What a token needs, and how it is protected, is in the GitHub card: GitLab has no token. A third kind of site would be one more card.
- A company can host GitHub at its own address. Each GitHub has its own token, and its own link to create it with the right permissions.
- A page only reaches the GitHub it comes from, so a token never goes to another one. A GitHub without https is refused, because its token would travel in clear.
- The user tried a real fine-grained token: comments work. With **Contents: Read-only**, resolving was refused. With **Read and write**, the user checked that it works. The link now asks for it, the pop-up says why, and the error says what to change.
- Checked in a real Chrome: the token is only in the local storage, the page and the page script cannot read it, and it goes away with its site. This found a flaw: it was erased after the access of the site, so a refusal of Chrome left it there. It is now erased first.
- `githubs` in the settings says which sites are GitHubs. **Turn on** guesses it from the address, and says what it guessed.

### 40. No more profiles, and a clearer pop-up

- Profiles are gone: the tab, the copy and import, and the confirmation window that only they used. The settings are now under `settings`. Whoever comes from version 1.0 keeps the colours and options of the profile in use. The old profiles are not erased, only ignored.
- **Options**: each one says what it does in plain words, in three groups. The preview shows the result at once.

### 41. A gallery of colours, and a quieter right side

- **Colours** opens on a gallery of twelve combinations, 3 by 4. Each one is shown as two real lines, before and after. The colours and sliders are now on their own screen.
- **New combination** starts from the colours in use. Give it a name and it stays in the gallery, under `palettes`. Saving again under the same name changes it. Colours that match nothing show as "In use, not saved", so that they are not lost by mistake.
- The first try for Sites had frames, badges and coloured boxes: the user found it too bold. The right side now has no frames, small text buttons, and one thin line between GitLab and GitHub. The left side did not change.

### 42. Version 1.0.2

- The store pictures all show this version, with the colours it starts with. Review mode and comments are photographed on an invented merge request.

### 43. Lighter text and borders

- The user liked how the branches and commits look in the title bar: small and regular. The texts of the review and of the pop-up now have the same size, and titles, file names and buttons are no longer bold. The number of a request still is.
- The font of the code was tried for these texts too, but it spread them out. Only the code, the branches and the commits have it.
- The title button, the list of people and the current request lost their strong borders.

### 44. One way into the review

- **Review mode** in the pop-up did the same as **Review with Difflight** on the page, and showed even where there was nothing to review. It is gone. Turning off the button of the page now hides review mode, and the option says so.

### 45. Where each review stands, in the list

- Each open request says if it is approved, how many threads are left to resolve, and if it has conflicts. One question to the site brings them all, after the list, which does not wait for them.
- Without a token, GitHub does not tell: the list stays as it was. The checks (CI) are not there: on GitHub, they would need more permissions on the token.
- **Not approved** also covers a request with fewer approvals than the project wants.

### 46. A release at every push

- A push on `main` runs every check on GitHub, then publishes the zip as a release. The README links to the last one, so anybody can install Difflight without the store.
- No other store works for Chrome: outside of its own, an extension is loaded by hand and does not update itself.
- The pictures of the store show the lighter texts, still for version 1.0.2, which was not sent yet.

### 47. What teammates asked for

- **The files keep their place** when they are reviewed. Before, they went up. They turn green instead, and so does a folder where all is reviewed. X opens the next file down the tree.
- **The lines of the tree** are always there, not only under the mouse, and the one of the open folder is blue.
- **A line of faces** on the far right goes from comment to comment, through all the files. The user chose it over a shortcut.
- **A comment on code that is gone** shows that code. Hiding it would lose what was not answered. GitHub sends the old lines with the comment; on GitLab, the old file is read again.
- **HTML preview**: a frame without scripts, forms or windows. It keeps the origin of the page, only so that private pictures load. The sites send styles as plain text, so they are read and put inside the page.
- **DBML preview**: the official reader, so that no file is misread. It is heavy (700 KB), so it is a script of its own, `schema.js`, loaded at the first schema. No ready-made viewer was light enough, so the diagram is ours.
- Later: mark in the HTML preview what changed, and the comments on the whole change.
- **The last pipeline** is in the title bar, as a link. A fine-grained token cannot read the checks of GitHub, but it can read the runs of GitHub Actions, with **Actions: Read-only**: the link that creates a token now asks for it. Another tool than GitHub Actions is not shown. Both test pull requests have a pipeline of four minutes: the one of 1 fails on purpose, the one of 2 passes.
- To try it: `public/welcome.html`, `database/shop.dbml`, `database/draft.dbml` (with a mistake), `src/orders.ts` and `src/cart/discount.ts` in pull request 1 of the test project.

### 48. Large changes, and ticks that stay

- **One rule**, asked by the author: a feature has to work on GitLab and on GitHub, and later on the other sites. If it only works on one, it does not go in.
- **Ticks** no longer go away when only the line numbers moved, as after a rebase. The ticks of before this step are lost once.
- **New commits and comments** are looked for every minute, and when the user comes back. Only for who can comment: without a token, GitHub only answers a few times per hour.
- **Quick look** takes the user's own files, in the options. Only `*` has a meaning, without a RegExp, so that no pattern can block the page.
- **Search** also reads the changed lines, with what is already loaded.
- **Same change** groups three files or more with exactly the same lines. Their indentation only counts where it matters, such as Python or YAML. A file with a comment is never in it, as for the quick looks.
- **@** proposes the members of the project on GitLab, and on GitHub the people that GitHub itself proposes in that repository.
- The page script reads the lines again only when the diff changes, not at each change of the page.
- To know: a hunk has no real height before it is on the screen, so going to a line scrolls twice. Only a real browser shows it.
- Taken out until they work on both sites, each in its own pull request: pending comments, what changed since the last review, and the description with the general comments.
- Dropped: one commit at a time, the files too large for GitLab's list, hiding the reviewed files, and tests next to the file they are about. The list keeps the real order of the folders.

### 49. The same style on every row of the list

- **Every file shows the same things, in the same columns**: lines added, lines removed, a letter, the open threads, then the checkbox. Before, a letter or a longer number pushed the others. The numbers of lines end at the same place on every row.
- **The letter is always there**: M for a modified file, next to A, D and R. Before, a modified file had none, and the user took it for a mistake.
- **A folder has its number of files right after its name**, in brackets and in a lighter grey, and only its checkbox on the right, always in sight.
- The numbers of lines have their colours on every row, all the time: the user wants to see what changed at a glance. Grey until the mouse is over the row was tried and refused, as were a list without numbers and small squares in their place.
- **Three groups on the right**: the lines, the letter, the threads. The two numbers are close to each other and the groups are apart: with even gaps, "−0 A" read as one thing.
- A grey slash holds the two numbers together, as in +2/−1. It is only there when a file has both.
- **A zero is not shown**, in the list and above the open file. What is left stays against the letter: a file that only adds has its green number where the red one would be.
- Each letter has its colour: A green, D red, M blue, R purple. The threads are an amber speech bubble with their number beside it, as in the list of requests, in place of an amber pill.

### 50. Every colour has a name

- The user wants to change the colours later, and maybe to have themes. So each colour is now `--difflight-color-` and its role, in groups, in `src/design.css`. A theme is another value for each of them.
- One name had several meanings: `added` was for added lines, new files and what is done; `removed` for removed lines, deleted files and errors; `attention` for open threads and warnings. Each meaning has its own name now, with the same value as before.
- **The colours of the diff stay out of it**: the user chooses them, with those of the resolved threads.
- Nothing changed on the screen: once each name is replaced by its value, the styles are the same as before, to the character.
- The test that refuses other colours was gone since step 18, while CONTRIBUTING.md still spoke of it. It is back, and also finds names that do not exist or are not used.
- `pnpm colors` writes a page with every colour and a few parts of the screen, in light and in dark. It is not in the extension.

### 51. The title has a fixed width

- The button with the title is 360 px wide for every request, and only gets narrower when the window has no room. A long title ends with "…", and the mouse shows it whole. Before, it pushed the branches out of the bar.

### 52. What changed in the name of a renamed file

- Above the open file, a renamed file shows its old name, an arrow and its new name, with **only the words that changed** in colour: those of the removed and added words of the diff, which the user chooses. There is no "Renamed from" badge any more: both names say it.
- The folders that did not change are written once, in front. When there is no room, they give way first, then the old name.
- A name is cut into words at each capital letter, `_` or `-`: in `findRoute` and `findNewRoute`, only `New` is marked.

### 53. No more "Same change"

- The group of step 48 is gone, and its files are back in their folders. The author did not understand it: its title only showed the first removed line, the files lost their place, and the same lines can be right in one file and wrong in another.
- "Quick look" stays the only group at the end of the list.

### 54. Sections, from a `.difflight` file

- A project can split its changes by what they are about (domain, front, tests…) rather than by folder, in a `.difflight` file at its root. Drawn with the author first. It began as a `.difflightignore` file, never published: what nobody has to read is now a `folded` section, so there is one file and not two.
- **The order of the file is the order of the review**, also for the keys and the faces on the right. **The last section that matches wins**, as in `.gitignore`, so that the tests of the domain can be with the tests.
- Each file says its folder in grey: the lack of it is one of the reasons why "Same change" was not understood.
- A section folds once it is reviewed. `folded` ones start folded, count as quick looks, and never hold a file with a comment.
- It is the first view when the project has the file, until the user chooses another one. Without the file, nothing changes, and nothing is guessed from the names of the folders.
- **The colours are names**, from the colours of the platform: they stay readable in the dark and follow a theme. The project cannot write its own.
- **It is read on the target branch**, where it is now. Otherwise a change could hide its own files from who reviews it. The branch is asked by its name: the commit that GitHub gives for the target branch of a pull request can be an old one. Only a real pull request showed it.
- The rules were compared with `git check-ignore` on 119,000 random cases, without a difference. One known one is left: Git reads `a**/b` in a way its own documentation does not say. Nothing is turned into a RegExp, because the file can come from a project that the user does not know.
- On GitHub, it is one more question each time a review opens.

### 55. A fast preview of the review

- `pnpm preview` shows the review in a normal page, with a real pull request. Before, each change had to be built, then the extension and the page loaded again.
- **A style shows up at once, and a component in less than 0.1 s, without losing the open file.** A change in the logic loads the page again, in about 0.5 s.
- The review only reaches Chrome through `wxt/browser`: the preview puts a small fake in its place, and nothing in the review knows about it.
- The data is real rather than invented: it comes once from the GitHub CLI, then from a file in `.output/`. No token is read or kept, and nothing is ever sent.
- It does not replace the real test: the page of GitHub around the review, and the permissions are not there.
- GitLab is asked without an account. The extension uses the sign-in of the page, which a local page cannot have, so private projects do not open yet.
- **It is for development only.** It is in `preview/`, outside `src/`, the only folder that WXT builds, and ESLint refuses that the extension uses it.

### 56. Clearer titles of sections

- The name is larger, and the icon is white on the colour of the section.
- A line under the title fills as its files are reviewed: how far each section is shows without reading the numbers.

### 57. Sections with folders, or with a plain list

- The sections were a third view, always without folders. They are now a button of their own, which works with the folders as with the plain list: four combinations. Folders come first, as without sections.
- The same folder can be in several sections, and folds in each one apart.
- In `.difflight`, `list` keeps one section without folders, for those where they say little. Folded sections never have them, as "Quick look".

### 58. A calmer screen, the same on both sites

- The user asked for a complete new design with the same features: smooth, clean and professional, and one view for GitHub and GitLab.
- **The title is on two lines**: the title, then the branches, the pipeline and "Read only". On one line, GitLab had two buttons more than GitHub, and its target branch was cut to one letter. Now nothing that follows the title can move, so its fixed width (step 51) is gone.
- **The way out is on the left**, as an arrow and the logo. The layouts are icons.
- **The code is the only sheet.** The lists and bars around it share one background, without lines between them.
- **A reviewed file fades behind a green tick.** The green rows of before were stronger than the code. Its place, its letter and its numbers do not change.
- **File names have no colour**: the letter already says what happened. A deleted file is still struck through.
- **The title of a section stays in sight** while its files scroll, and a level of folders takes 12 px rather than 16: in deep folders, names were cut to three letters.
- **Approve is quiet until every file is reviewed**, then green. It can be used at any time.
- A thread has a thin edge all around, in its colour, in place of a thick one on the left.
- No fade when a file opens: it must show at once.
- Approve and Request changes are still only on GitLab, as before.

### 59. What is open, in a menu under the title

- The list of what to review was a card over the files, with a dark layer over the code. The user found it imperfect.
- Tried and refused: the list in the place of the files. One place then showed two kinds of things, and a click outside did not close it.
- It is now a menu under the title, which opens it. The side list only ever shows files. A click anywhere else closes it, or Escape. The dark layer and the drag to close (steps 30 to 32) are gone.
- A row is the title, then one line: number, person, age, and the signs on the right, always in the same order. The words of the signs are in their tooltip: "Not approved" on every row said little and took a third line.
- **The branches have room.** The copy button only showed under the mouse, over the arrow or the next branch. It is now always in sight, beside the name that it copies. The commit is under the name, smaller and lighter, as the user asked.
- **The title is one large button**, with the face, the title, then the number and who opened it, and two arrows on the right. A click anywhere on it opens the list. Drawn in three ways first, and chosen by the user.
- Tried and refused for it: plain text with a grey arrow, which nobody took for a button; a white box with an edge, which looked like a form; a small "Switch" button after the title, when the whole title should be the button.
- The branches are beside it, then the pipeline with "Read only" under it. In a narrow window, the title and the branches share the room.
- **The way out has its own icon**, a door with an arrow going out, in a soft square. An arrow beside the logo looked like a brand, not like a button. The logo stays on the button that opens Difflight.
- **Fewer boxes in the title bar**: the branches are plain text again, and only space parts the person, the branches and the pipeline.

### 60. `.difflight.yml`: the quick looks, what is hidden, and the sections

- The user opened the `.difflight` file to see how Difflight knows what is generated, and found nothing: the rules were only in the code. They also asked if the format was the right one.
- **It is now YAML**, in place of our own format of step 54. Kept in mind and not chosen: our format, the shortest, but no editor knew it; TOML, with quotes around every rule; JSON, without comments.
- **Two parts have a known name, `quick-look` and `hidden`, and `sections` holds those of the project.** `hidden` takes the place of the word `folded`.
- **`quick-look` takes the place of all the rules of Difflight.** Adding to them was not enough: what is not written would still be a surprise. Without it, nothing changes.
- **Rules are in a text, after `|`**, and stay as in `.gitignore`. In a YAML list, `*.lock` without quotes is an error, because `*` has another meaning there. A list is still accepted, and the error says to add quotes.
- Three things are not in the name of a file: `is:moved`, `is:whitespace` and `is:generated`. They work everywhere.
- **Mistakes are written above the list.** Before, an unknown colour did nothing and said nothing.
- A file with a comment now stays in its section, rather than going to "Everything else".
- The old `.difflight` is not read any more. It was published for one day, and no other project is known to use it.
- `js-yaml` reads it: the file can come from a project that the user does not know, and it runs nothing.
- **An icon can be any emoji.** The 17 drawings are made by hand for Difflight, and a project wanted its own. A picture of the project was not chosen: it is one more file to ask for, and it can be anything.
- **`difflight.schema.json` tells editors what can be written.** It is read on `main`, so it only works once pushed. A test compares it with what Difflight reads.

### 61. The whole file

- **Whole file** shows all the lines, with the changes in place, and **Only changes** goes back. Opening the raw file in a new tab was the other idea: it loses the changes, the comments and the place in the review.
- The line that the user looks at stays at the same height. At the top of the file, it shows from line 1.
- It also opens a file that only moved, where there was nothing to see. A new or deleted file is already whole.

### 62. Version 1.1.0

- The new design, `.difflight.yml` and the whole file make a new version, so the release 1.0.2 stays.

### 63. Selecting on one side

- In two columns, selecting on the left also selected on the right: both are cells of the same table, which the browser selects row by row. The side where the selection starts is now the only one that can be selected, without the comments.
- A copy kept no blank lines: an empty cell has nothing to copy. They are there now, in both layouts.

### 64. Icons that a project draws

- `icon` can be the path of an SVG, as the user proposed. Our 17 names stay: `icon: card` is easier to read than a path, and editors suggest it.
- **The grid is 24**, when ours is 16: the sites of free icons use it, and most people will copy a path rather than draw one.
- **Only a path is accepted, letter by letter**, never a whole SVG, which can hold scripts and links. A wrong one shows a folder, and the mistake above the list.
