import logo from '../../public/icons/icon-small.svg?inline';

// “Changes” on GitLab, “Files changed” on GitHub. A commit has no tabs
const CHANGES_TAB = `.merge-request-tabs-container .diffs-tab,
  nav a[href*="/pull/"]:is([href$="/files"], [href$="/changes"])`;

export function createReviewButton(onClick: () => void) {
  const picture = Object.assign(document.createElement('img'), { src: logo, alt: '' });
  const title = document.createElement('strong');
  const hint = document.createElement('small');
  const label = document.createElement('span');
  title.textContent = 'Review with Difflight';
  hint.textContent = 'One file at a time, nothing forgotten';
  label.append(title, hint);

  const button = document.createElement('button');
  button.id = 'difflight-review-button';
  button.type = 'button';
  button.append(picture, label);
  button.addEventListener('click', onClick);

  /** Beside the tabs of the site, or else in a corner. The site can draw its tabs again. */
  function show() {
    const tab = document.querySelector(CHANGES_TAB);
    if (button.isConnected && button.previousElementSibling === tab) {
      return;
    }
    button.classList.toggle('in-tabs', tab !== null);
    if (tab) {
      tab.after(button);
    } else {
      document.body.prepend(button);
    }
  }

  function explainFailure() {
    title.textContent = 'Reload the page to review';
    hint.textContent = 'Difflight was updated since it opened';
  }
  return { show, hide: () => button.remove(), explainFailure };
}
