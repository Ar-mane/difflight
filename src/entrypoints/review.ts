import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import '../review/global';
import { closeReview, openReview } from '../review/open-review';

export default defineUnlistedScript(() => {
  globalThis.difflightReview ??= { open: openReview, close: closeReview };
});
