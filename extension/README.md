# Difflight for GitLab

A Chrome extension that makes added and removed text stand out in GitLab diffs, in the colours you choose. It sends nothing. Your settings stay in Chrome, and follow your Google account if sync is on.

## Install

1. Unzip it into a folder you will keep, because Chrome reads the files from there.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped folder.
4. Open your GitLab, click the Difflight icon, then **Turn on**, and accept Chrome's request.

You can also paste a link to your GitLab in the **Sites** tab.

## Profiles

- Every change is saved in the selected profile.
- **Save a copy** keeps the settings under another name.
- **Copy the profile** and **Import** share a profile with your team. For a file exported by an older version, paste its content.

## Review mode

In the changes of a merge request or a commit, click **Review mode**, at the bottom right of the page or in the pop-up. It keeps only the diff, one file at a time, with a tree of the files. Tick a file once you reviewed it, or a folder to tick everything in it. Drag the edge of the tree to widen it. Files that rarely need a careful read, such as lock files or files that only moved, wait at the end in **Quick look**. Keys: `J` and `K` to change file, `V` to mark it as reviewed, `N` for the next comment thread. You can hide the button on the page in the **Options** tab.

## Limits

- GitLab: the recent diff page (seen in 19.x) and the page of version 16.11. A GitLab update may require a fix.
- Review mode needs the recent diff page. It does not appear in 16.11.
- A line that is mostly rewritten stands out as a single block.

## Develop

See `CONTRIBUTING.md` at the root of the project for the code organisation, rules and commands. `pnpm check` runs every check.
