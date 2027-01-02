# Privacy policy of Difflight

Last updated: 29 December 2026

The author of Difflight receives no data from you, and sells none. The extension only talks to the sites you add: your GitLab, or GitHub and its API. It has no ads and no tracking.

## What the extension saves

In Chrome's synced storage (`chrome.storage.sync`):

- the addresses of the sites you add, and which of them are GitHub;
- your colours, the combinations you make, and your options. Version 1.0 kept them in profiles: those stay there, unused, until you uninstall the extension.

If you turned Chrome sync on, Google copies them to your other devices, under Google's own privacy rules. The author of the extension cannot see them.

In this browser only (`chrome.storage.local`):

- the access token of each GitHub, if you give one. See [Your GitHub access token](#your-github-access-token).

In this browser only, in the storage of the GitLab or GitHub site where you use review mode. That site's own pages can read it:

- the files you marked as reviewed;
- the comments you started and did not send;
- the layout of the diff, and how the file list is shown;
- the review that is open, so that a reload keeps it. It goes away with the tab.

## What the extension reads

- On the GitLab sites you allowed, it reads the text of the diffs on the page to find what changed. This text stays in the page: it is neither saved nor sent.
- When you click its icon, it reads the address of the open tab, to offer to turn itself on for that site.

## What the extension asks GitLab and GitHub

In review mode, it asks the open site for the changed files and the comments, for a whole file when you show hidden lines or its preview, or when the code of a comment is gone, for the last pipeline, for the list of open merge or pull requests and where their reviews stand when you open it, and for your user name, to know which comments are yours. It also asks whether you can approve, and what you answered before. When you type `@` in a comment, it sends the letters that follow to that GitLab or GitHub, to find who has that name. When you can comment, it asks again for the comments every minute while the review is open, and when you come back to the page. On GitLab, it uses your session. On GitHub, it uses the token of that GitHub if you gave one. Without a token, it only reads. The preview of an HTML page runs no script, but it loads the pictures, fonts and styles that the page names, also from other sites, as opening the page would.

It sends something to GitLab or GitHub only when you ask for it: to preview, send, edit or delete a comment, react, reply, resolve or reopen a thread, approve, take an approval back, request changes, and, on GitLab, apply a suggestion.

Comments can contain pictures, such as the photo of their author. Your browser loads them from the address that the site gives, as it does on the site itself.

If the address of your GitLab starts with `http://`, what you read and send is not encrypted on the network, as when you use that site without the extension.

## Your GitHub access token

It is optional. Without it, you can still read public pull requests.

- It stays in this browser (`chrome.storage.local`). Chrome does not sync it, and the author never receives it.
- Each GitHub has its own token, only sent to the API of that GitHub, over an encrypted connection: `https://api.github.com` for github.com. A GitHub without https is refused.
- Only the extension itself can read it. Web pages, other extensions, and even the part of Difflight that runs in the page cannot. The pop-up never shows it again.
- Difflight only answers requests that come from a page of a GitHub in your list, for that same GitHub, and only those on a fixed list: read your user name, pull requests, their comments, pipelines, commits and files; preview, send, edit and delete comments; react; resolve and reopen threads. Nothing in it can merge, push, or change code or settings, even if the token could.
- It is erased at once when you remove it, or when you remove its GitHub from your sites. Uninstalling the extension erases it too.
- You decide what it can do: choose the repositories, give only the permissions that the pop-up lists, and an expiry date. The link in the pop-up proposes 90 days. You can revoke it on GitHub at any time.
- Chrome keeps it in your profile without encrypting it, as it does for the data of every extension. Someone who can open your computer session could read it, so lock your computer.

## How this data is used

Difflight's use of your data follows the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements. The data only serves to show and review code changes.

## Delete your data

- Remove a site or a token in the pop-up, or uninstall the extension. Removing a GitHub also erases its token.
- The reviewed files, the unsent comments and the layout go away when you clear the data of the GitLab or GitHub site in Chrome.

## Contact

Ask a question at https://github.com/Ar-mane/difflight/issues. Everyone can read what you write there.
