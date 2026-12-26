import { mount, unmount } from 'svelte';
import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import type { ReviewOptions } from '../review/global';
import ReviewScreen from '../review/ReviewScreen.svelte';

let close = () => {};

function open(options: ReviewOptions) {
  close();
  const host = document.createElement('difflight-review');
  const target = host.attachShadow({ mode: 'open' });
  document.documentElement.append(host);
  const screen = mount(ReviewScreen, { target, props: options });
  document.body.inert = true;
  close = () => {
    unmount(screen);
    host.remove();
    document.body.inert = false;
    close = () => {};
  };
}

export default defineUnlistedScript(() => {
  globalThis.difflightReview ??= { open, close: () => close() };
});
