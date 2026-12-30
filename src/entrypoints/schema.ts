import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import '../review/global';
import { drawSchema } from '../review/draw-schema';

// Apart from the review: it is heavy, and few changes have a schema
export default defineUnlistedScript(() => {
  globalThis.difflightDrawSchema = drawSchema;
});
