import type { OpenRequest } from '../hosts/types';
import type { ChangeAddress } from '../lib/change-address';
import type { Drawing } from './draw-schema';

export interface ReviewOptions {
  address: ChangeAddress;
  onLeave: () => void;
  /** The user wants to review another one. */
  onChoose: (request: OpenRequest) => void;
}

/** What review.js leaves for page.js: Chrome runs them in the same isolated world. */
export interface ReviewApi {
  open: (options: ReviewOptions) => void;
  close: () => void;
}

declare global {
  /** What schema.js leaves for review.js. */
  var difflightDrawSchema: ((text: string) => Drawing) | undefined;
  var difflightPage: boolean | undefined;
  var difflightReview: ReviewApi | undefined;
}
