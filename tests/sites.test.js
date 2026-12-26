import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadScripts } from './helpers/load-scripts.js';

const toSite = loadScripts(['shared/sites.js'])('toSite');

test('finds the site of a merge request link', () => {
  const link = 'https://gitlab.exemple.com/a/b/-/merge_requests/1';
  assert.equal(toSite(link), 'https://gitlab.exemple.com');
});

test('uses https when the address does not say', () => {
  assert.equal(toSite('gitlab.exemple.com'), 'https://gitlab.exemple.com');
});

test('leaves the port out', () => {
  assert.equal(toSite('http://localhost:8080/x'), 'http://localhost');
});

test('refuses what is not a web address', () => {
  assert.equal(toSite('chrome://extensions'), null);
  assert.equal(toSite(''), null);
});
