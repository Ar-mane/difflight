// node test.js
const assert = require('node:assert');
const vm = require('node:vm');
const fs = require('node:fs');
const ctx = vm.createContext({ URL });
vm.runInContext(fs.readFileSync(`${__dirname}/shared.js`, 'utf8'), ctx);
const part = (text, ...others) => { const z = ctx.changedZone(text, others); return z && text.slice(...z); };

assert.equal(part('Step 9. After them:', 'Step 9.'), 'After them:');
assert.equal(part('  - new line;\n'), '- new line;');
assert.equal(part('a b c', 'a c'), 'b ');
assert.equal(part('same', 'same\n'), null);
assert.equal(part('aa', 'aaa'), null);
assert.equal(part('', ''), null);
// a line that only moved down is compared with itself, not with its neighbour
assert.equal(part('3. Never commit or push', '3. The user commits', '2. Never commit or push'), '3');
assert.equal(part('something else', 'nothing to do with it'), 'something else');

assert.equal(ctx.siteOf('https://gitlab.exemple.com/a/b/-/merge_requests/1'), 'https://gitlab.exemple.com');
assert.equal(ctx.siteOf('gitlab.exemple.com'), 'https://gitlab.exemple.com');
assert.equal(ctx.siteOf('http://localhost:8080/x'), 'http://localhost');
assert.equal(ctx.siteOf('chrome://extensions'), null);
assert.equal(ctx.siteOf(''), null);

const dirty = ctx.clean({ addedBg: 'red;} body{display:none', bold: 'yes', zoom: 9000, underline: true, extra: 1 });
assert.equal(dirty.addedBg, '#86e5a2');
assert.equal(dirty.bold, true);
assert.equal(dirty.zoom, 100);
assert.equal(dirty.underline, true);
assert.equal('extra' in dirty, false);
console.log('ok');
