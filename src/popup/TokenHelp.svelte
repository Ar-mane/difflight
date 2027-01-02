<script lang="ts">
</script>

<details name="token-help">
  <summary>Which permissions the token needs</summary>
  <ul>
    <li><b>Create a token</b> already fills in all of this, except the repositories.</li>
    <li><b>Repository access</b>: only the repositories you review.</li>
    <li><b>Pull requests</b>: Read and write, to comment, reply and react.</li>
    <li>
      <b>Contents</b>: Read and write. GitHub wants it to resolve threads; Difflight never changes
      your code. Read-only is enough if you do not resolve any.
    </li>
    <li><b>Actions</b>: Read-only, to show the last pipeline of a private project.</li>
    <li>
      A <b>classic token</b> needs <code>public_repo</code>, or <code>repo</code> for private projects.
      It opens every repository you can reach, so prefer the other kind.
    </li>
  </ul>
</details>
<details name="token-help">
  <summary>How the token is used and protected</summary>
  <ul>
    <li>It stays in this browser: Chrome does not sync it, and nobody else receives it.</li>
    <li>It is only sent to the GitHub it belongs to, over an encrypted connection.</li>
    <li>Web pages and other extensions cannot read it, and it is never shown again.</li>
    <li>
      Difflight only uses it to read your user name, the people you can mention, pull requests,
      their pipelines, commits and files, and for the comments, replies, reactions, resolved
      threads, approvals and requests for changes you ask for. It cannot merge, push or delete code.
    </li>
    <li>Remove the token or its GitHub here: it is erased at once.</li>
    <li>
      Chrome keeps it unencrypted in your profile: lock your computer, and give it an expiry date.
    </li>
  </ul>
</details>
