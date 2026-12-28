# Privacy policy of Difflight

Last updated: 28 December 2026

The author of Difflight receives no data from you, and sells none. The extension only talks to the sites you add: your GitLab, or GitHub and its API. It has no ads and no tracking.

## What the extension saves

In Chrome's synced storage (`chrome.storage.sync`):

- the addresses of the sites you add;
- your profiles: colours and options.

If you turned Chrome sync on, Google copies them to your other devices, under Google's own privacy rules. The author of the extension cannot see them.

In this browser only (`chrome.storage.local`):

- your GitHub token, if you give one. It is only sent to GitHub's API, and web pages cannot read it. The extension does not encrypt it: someone who can open your Chrome profile could read it. Use a token that only reads.

In this browser only, in the storage of the GitLab or GitHub site where you use review mode. That site's own pages can read it:

- the files you marked as reviewed;
- the comments you started and did not send;
- the layout of the diff, and how the file list is shown.

## What the extension reads

- On the GitLab sites you allowed, it reads the text of the diffs on the page to find what changed. This text stays in the page: it is neither saved nor sent.
- When you click its icon, it reads the address of the open tab, to offer to turn itself on for that site.

## What the extension asks GitLab and GitHub

In review mode, it asks the open site for the changed files and the comments, for the whole file when you show hidden lines, and asks GitLab whether you can approve. On GitLab, it uses your session. On GitHub, it uses your token if you gave one, and it only reads.

It sends something to your GitLab only when you ask for it: to preview, send, edit or delete a comment, react, reply, resolve or reopen a thread, apply a suggestion, approve or request changes.

Comments can contain pictures, such as the photo of their author. Your browser loads them from the address that the site gives, as it does on the site itself.

If the address of your GitLab starts with `http://`, what you read and send is not encrypted on the network, as when you use that site without the extension.

## How this data is used

Difflight's use of your data follows the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including the Limited Use requirements. The data only serves to show and review code changes.

## Delete your data

- Remove a site, a profile or the token in the pop-up, or uninstall the extension.
- The reviewed files, the unsent comments and the layout go away when you clear the data of the GitLab or GitHub site in Chrome.

## Contact

Ask a question at https://github.com/Ar-mane/difflight/issues. Everyone can read what you write there.
