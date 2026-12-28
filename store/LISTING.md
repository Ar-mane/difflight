# Publish Difflight on the Chrome Web Store

Console: https://chrome.google.com/webstore/devconsole

## Before you start

1. Create the developer account, accept the terms and pay the registration fee, once.
2. Verify the contact email address of the account.
3. Run `pnpm install`, then `pnpm zip`. The zip file is written in `.output`.

Then choose **New item**, upload the zip file, and fill in the tabs below.

## Store listing

**Title and summary**: the name and the description in `wxt.config.ts`.

**Description**:

```text
Difflight brings out what really changed in your GitLab diffs, and gives GitLab and GitHub the same focused review screen.

GitLab colours the whole line and barely marks the words that changed. Difflight fades the line and brings out the change.

• The changed words stand out, both added and removed.
• New sentences and lines are marked, even where GitLab marks nothing.
• Review mode, on GitLab and GitHub: only the diff, one file at a time, with the list of what is left to review, as folders or as plain files.
• On GitLab, comment on one or several lines, suggest a change, preview it, reply, react with an emoji, resolve, approve or request changes without leaving review mode.
• Side-by-side and inline views.
• Six palettes, and every colour changes with a click in the preview.
• Profiles to save, copy and import, so that a team shares the same settings.
• Works with gitlab.com and self-hosted GitLab.

To start: open your GitLab, click the Difflight icon, then Turn on, and accept Chrome's request.

Difflight collects nothing, and only talks to the sites you add.

On GitHub, review mode only reads for now, and GitHub's own pages keep their colours. GitHub Enterprise is not supported yet.

Difflight is an independent project, not affiliated with GitLab Inc. or GitHub, Inc. GitLab is a trademark of GitLab Inc. and GitHub of GitHub, Inc.
```

**Category**: Developer Tools. **Language**: English.

**Images**, in the `images` folder:

| Field | File |
|---|---|
| Store icon | `icon-128.png` |
| Screenshots | `1-before-after.png`, `2-review-mode.png`, `3-comments.png`, `4-colours.png`, `5-profiles.png` |
| Small promo tile | `promo-440x280.png` |
| Marquee promo tile | `marquee-1400x560.png` |

The merge request in the pictures of review mode and comments is invented.

## Privacy

**Single purpose**:

```text
Make code changes easier to review on GitLab and GitHub.
```

**Why each permission is needed**:

`activeTab`

```text
When the user clicks the icon, the extension reads the address of the open tab, to offer to turn itself on for that site.
```

`scripting`

```text
Loads the script that colours the diffs and opens review mode, only on the sites that the user added and allowed.
```

`storage`

```text
Saves the user's sites, colours, profiles and, if the user gives one, a GitHub token that stays in this browser.
```

Host access (`optional_host_permissions`)

```text
GitLab can be hosted at any address, so it cannot be known in advance. Access is optional: the extension has none when it is installed. It asks only for the site that the user chooses, when they click Turn on or Add, and gives it back when they remove the site.
```

**Remote code**: No.

**Data usage**: read each category and certification in the console, and answer from `PRIVACY.md`. A GitHub token and the comments that the user sends may count as data that the extension handles, even though the author never receives them.

**Privacy policy**: https://github.com/Ar-mane/difflight/blob/main/store/PRIVACY.md

## Distribution

- **Visibility**: Unlisted to begin with. Only the people who have the link find the extension.
- **Price**: free. **Countries**: all.

## Test instructions

```text
No account is needed.
1. Open https://gitlab.com/gitlab-org/cli/-/merge_requests/4698/diffs
2. Click the Difflight icon, then Turn on, and accept Chrome's request.
3. Reload the page if needed: the changes are coloured.
4. Click Review mode, at the bottom right of the page, to open the review screen.
```

## Publish an update

Raise `version` in `package.json`, make the zip file again and upload it in the console.
