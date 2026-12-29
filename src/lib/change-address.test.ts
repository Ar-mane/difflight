import { expect, test } from 'vitest';
import { readChangeAddress } from './change-address';

const describeLink = (link: string) => {
  const address = readChangeAddress(new URL(link), ['https://github.com', 'https://code.test']);
  return address && [address.host, address.project, address.kind, address.id].join(' ');
};

test.each([
  ['https://git.test/a/b/c/-/merge_requests/12', 'gitlab a/b/c request 12'],
  ['https://git.test/a/b/-/merge_requests/12/diffs?view=parallel', 'gitlab a/b request 12'],
  ['https://git.test/a/b/-/commit/0a1b2c3d', 'gitlab a/b commit 0a1b2c3d'],
  ['https://github.com/a/b/pull/12/files', 'github a/b request 12'],
  ['https://code.test/a/b/pull/12', 'github a/b request 12'],
  ['https://github.com/a/b/commit/0a1b2c3d', 'github a/b commit 0a1b2c3d'],
  ['https://git.test/a/b/-/merge_requests?scope=all', 'gitlab a/b list '],
  ['https://github.com/a/b/pulls', 'github a/b list '],
  ['https://git.test/a/b/-/merge_requests/new', null],
  ['https://git.test/a/b/-/merge_requests/12.diff', null],
  ['https://github.com/a/b/issues/12', null],
])('reads %s', (link, expected) => {
  expect(describeLink(link)).toBe(expected);
});
