// The review screen in a normal page, without the extension: pnpm preview
import { readChangeAddress } from '../src/lib/change-address';
import '../src/review/global';
import { openReview } from '../src/review/open-review';
import { askServer } from './browser';

const DEFAULT_PULL_REQUEST = 'https://github.com/Ar-mane/difflight-release-test/pull/2';

const open = (url: string) => location.assign(`?url=${encodeURIComponent(url)}`);

const url = new URL(new URLSearchParams(location.search).get('url') ?? DEFAULT_PULL_REQUEST);
const address = readChangeAddress(url, ['https://github.com']);

// On GitLab, the review asks the site of the page. Here, that is another site, which would refuse
const askPage = window.fetch;
window.fetch = async (target, options = {}) => {
  const asked = new URL(target instanceof Request ? target.url : target, location.href);
  if (asked.origin !== url.origin) {
    return askPage(target, options);
  }
  const { method = 'GET', body } = options;
  const answer = await askServer({ url: asked.href, method, body });
  if (!answer) {
    throw new Error('The server of the preview got no answer');
  }
  const { status, text, nextPage } = answer;
  return new Response(text, { status, headers: { 'x-next-page': nextPage } });
};

if (address) {
  openReview({
    address,
    onLeave: () => open(DEFAULT_PULL_REQUEST),
    onChoose: (request) => open(request.url),
  });
} else {
  document.body.textContent = 'The preview opens a pull request, a merge request or a commit.';
}

// A new style takes the place of the old one, and the review stays as it is
import.meta.hot?.on('difflight:styles', (styles: string) => {
  const style = document.querySelector('difflight-review')?.shadowRoot?.querySelector('style');
  if (style) {
    style.textContent = styles;
  }
});
