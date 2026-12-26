import { expect, test } from 'vitest';
import { toSite } from './sites';

test('keeps only the site of a link', () => {
  expect(toSite('gitlab.test/team/shop/-/merge_requests/1')).toBe('https://gitlab.test');
  expect(toSite('http://gitlab.test:8080/team')).toBe('http://gitlab.test');
});

test('refuses what is not a web address', () => {
  expect(toSite('')).toBeNull();
  expect(toSite('chrome://extensions')).toBeNull();
});
