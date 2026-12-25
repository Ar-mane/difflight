// GitLab marks no word when a block adds or removes lines: mark that text here.
globalThis.difflight ??= (async () => {
  let { settings } = await load();
  const style = document.createElement('style');
  const root = (cell) => cell.querySelector('pre') ?? cell;

  const range = (node, [from, to]) => {
    const r = new Range();
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    let pos = 0, started = false;
    for (let n; (n = walker.nextNode()); pos += n.length) {
      if (!started && from < pos + n.length) { r.setStart(n, from - pos); started = true; }
      if (started && to <= pos + n.length) { r.setEnd(n, to - pos); return r; }
    }
    return null;
  };

  // The blocks of changed lines of one file, side by side or inline
  const blocksOf = (rows) => {
    const blocks = [];
    let block = null, context = false;
    for (const row of rows) {
      const removed = row.querySelector(CELL.removed), added = row.querySelector(CELL.added);
      if (!removed && !added) {
        block = null;
        context ||= !row.querySelector('.match');
        continue;
      }
      const inline = !row.matches('.rd-hunk-lines-parallel') && !(removed ?? added).matches('.parallel');
      if (!block || (inline && removed && block.added.length)) blocks.push(block = { removed: [], added: [] });
      if (removed) block.removed.push(removed);
      if (added) block.added.push(added);
    }
    return { blocks, context };
  };

  const mark = () => {
    const ranges = { added: [], removed: [] };
    const add = (change, cells, others) => {
      const texts = others.map((cell) => root(cell).textContent);
      cells.forEach((cell, i) => {
        if (cell.querySelector('.idiff')) return;
        // a huge rewrite: compare line by line only, to stay fast
        const near = cells.length * texts.length > 40000 ? texts.slice(i, i + 1) : texts;
        const zone = changedZone(root(cell).textContent, near);
        const r = zone && range(root(cell), zone);
        if (r) ranges[change].push(r);
      });
    };
    if (settings.enabled && (settings.markAdded || settings.markRemoved)) {
      const files = Map.groupBy(document.querySelectorAll(ROW),
        (row) => row.closest('table.rd-text-view-root, .diff-file, .file-holder') ?? row.parentElement);
      for (const rows of files.values()) {
        const { blocks, context } = blocksOf(rows);
        const partly = context || (blocks.some((b) => b.added.length) && blocks.some((b) => b.removed.length));
        if (!partly && !settings.markWholeFiles) continue;
        for (const { removed, added } of blocks) {
          if (settings.markAdded) add('added', added, removed);
          if (settings.markRemoved) add('removed', removed, added);
        }
      }
    }
    for (const change of ['added', 'removed']) {
      CSS.highlights.set(`difflight-${change}`, new Highlight(...ranges[change]));
    }
  };

  const paint = () => {
    style.textContent = settings.enabled ? buildCss(settings) : '';
    mark();
  };

  let timer = 0;
  const later = () => { timer ||= setTimeout(() => { timer = 0; mark(); }, 300); };

  document.documentElement.append(style);
  paint();
  new MutationObserver(later).observe(document, { childList: true, subtree: true });
  chrome.storage.sync.onChanged.addListener(async () => {
    ({ settings } = await load());
    paint();
  });
})();
