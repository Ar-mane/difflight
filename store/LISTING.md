# Publish Difflight on the Chrome Web Store

Console: https://chrome.google.com/webstore/devconsole

## Before you start

1. Choose a Google account: the email of a developer account can never be changed. Turn on its 2-Step Verification.
2. Open the console, accept the terms and pay the registration fee, once.
3. On the **Account** page, write the publisher name and the contact email, then verify that email. Both are public.
4. Say whether you are a trader or not. A trader's legal name, address and phone number are public. Google does not choose for you.
5. Run `pnpm install`, then `pnpm zip`. The zip file is written in `.output`.

Then choose **New item**, upload the zip file, and fill in the tabs below.

## Store listing

**Title and summary**: the name and the description in `wxt.config.ts`.

**Description**:

```text
Difflight brings out what really changed in your GitLab diffs, and gives GitLab and GitHub the same focused review screen.

A normal diff colours the whole line and barely marks the words that changed. Difflight fades the line and brings out the change.

• The changed words stand out, both added and removed.
• New sentences and lines are marked too.
• Review mode: only the diff, one file at a time, with the list of what is left to review, as folders or as plain files.
• Your own sections: a .difflight.yml file in the project sorts the changes in the order to read them, with your names, icons and colours.
• Show the whole file, with its changes in place, or preview Markdown, pages, pictures and database schemas.
• Comment on a line, several lines or a whole file, suggest a change, preview it, reply, react with an emoji and resolve, without leaving review mode.
• Approve or request changes, the same way on GitLab and GitHub.
• The list of open requests says which are approved, how many comments are left to resolve, and which have conflicts. On GitHub, this needs a token.
• Side-by-side and inline views.
• A gallery of twelve combinations of colours, and your own: every colour changes with a click in the preview.
• Works with gitlab.com, self-hosted GitLab and github.com.

To start: open your site, click the Difflight icon, then Turn on, and accept Chrome's request.

The author receives no data from you. Difflight only talks to the sites you add.

On GitHub, public pull requests open without an account. To comment, or to open private repositories, add your own GitHub access token. It is optional, and this is how it is protected:

• It stays in your browser. Chrome does not sync it, and the author never receives it.
• Each GitHub has its own token, only sent to the official API of that GitHub, over an encrypted connection.
• Web pages and other extensions cannot read it, and it is never shown again.
• Difflight only uses it to read your user name, the people you can mention, pull requests, commits and files, and to send the comments, reactions, resolved threads, approvals and requests for changes you ask for. It cannot merge, push or change code.
• You choose its repositories, its permissions and its expiry date. The pop-up tells which ones are needed.
• Remove it in one click, or remove its GitHub from your sites: it is erased at once.

GitHub's own pages keep their colours. Applying a suggestion only works on GitLab, as GitHub keeps it for its own page. You can add your company's own GitHub, but it was not tested yet.

Difflight is an independent project, not affiliated with GitLab Inc. or GitHub, Inc. GitLab is a trademark of GitLab Inc. and GitHub of GitHub, Inc.
```

**Category**: Developer Tools. **Language**: English.

**Images**, in the `images` folder:

| Field | File |
|---|---|
| Store icon | `icon-128.png` |
| Screenshots | `1-before-after.png`, `2-review-mode.png`, `3-sections.png`, `4-comments.png`, `5-colours.png` |
| Small promo tile | `promo-440x280.png` |
| Marquee promo tile | `marquee-1400x560.png` |

The merge request in the pictures of review mode, sections and comments is invented.

**Homepage**: https://github.com/Ar-mane/difflight. **Support**: https://github.com/Ar-mane/difflight/issues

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
Saves the user's sites, colours, options and, if the user gives them, GitHub access tokens. The tokens stay in this browser: they are not synced, only the extension itself can read them, and each one is only sent to the API of the GitHub that it belongs to.
```

Host access (`optional_host_permissions`)

```text
The extension works on GitLab and GitHub, which companies can host at their own address, so it cannot be known in advance. Some GitLabs use http:// inside their network. Access is optional: the extension has none when it is installed. It asks only for the site that the user chooses, when they click Turn on or Add, and gives it back when they remove the site.
```

**Remote code**: No.

**Data usage**: data that stays in the browser counts too. Read each definition in the console before you tick:

| Category | Tick it? | Why |
|---|---|---|
| Authentication information | Yes | The GitHub access tokens, kept in the browser and only sent to the GitHub they belong to, and the GitLab session it uses |
| Website content | Yes | The diffs it reads, the comments it sends |
| Personal communications | Read the definition | The review comments |
| Personally identifiable information | Read the definition | The names and photos beside the comments |
| Web history | Read the definition | The address of the open tab, and the saved sites |
| Health, financial, location, user activity | No | |

Google announced a new version of this form for January 2027.

**Privacy policy**: https://github.com/Ar-mane/difflight/blob/main/store/PRIVACY.md

## Distribution

- **Publish date**: untick the automatic publishing to choose the day yourself, within 30 days of the approval.
- **Visibility**: Public, so that the search of the store shows it. Version 1.0.1 was first sent as Unlisted, for only the people who have the link.
- **Price**: free. **Countries**: all.

## Test instructions

```text
No account is needed.
1. Open https://gitlab.com/gitlab-org/cli/-/merge_requests/4698/diffs
2. Click the Difflight icon, then Turn on, and accept Chrome's request.
3. Reload the page if needed: the changes are coloured.
4. Click Review with Difflight, beside the tabs of the merge request, to open the review screen.
```

## Publish an update

Raise `version` in `package.json`, make the zip file again and upload it in the console.
