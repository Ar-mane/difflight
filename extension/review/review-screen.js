/* global createElement, createTitleBar, createFileList, createResizer, restoreFilesWidth */
/* exported createReviewScreen */

const fade = (colour, opacity) => `color-mix(in srgb, ${colour} ${opacity}%, transparent)`;

const readColours = (settings) => ({
  '--added-word': settings.addedBg,
  '--added-word-text': settings.addedFg,
  '--removed-word': settings.removedBg,
  '--removed-word-text': settings.removedFg,
  '--added-line': fade(settings.addedLine, settings.addedLineOpacity),
  '--removed-line': fade(settings.removedLine, settings.removedLineOpacity),
  '--word-weight': settings.bold ? '600' : 'inherit',
  '--word-line': settings.underline ? 'underline' : 'none',
  '--zoom': settings.zoom / 100,
});

// The page behind stays as it is: it only stops scrolling and taking the keyboard
function setPageAside(isAside) {
  document.body.inert = isAside;
  document.documentElement.style.overflow = isAside ? 'hidden' : '';
}

function createReviewScreen(actions, css) {
  const host = createElement('difflight-review');
  const bar = createTitleBar(actions);
  const fileList = createFileList(actions);
  const resizer = createResizer();
  const diff = createElement('main', { className: 'diff', tabIndex: -1 });
  const screen = createElement(
    'div',
    { className: 'screen' },
    bar.element,
    fileList.element,
    diff,
    resizer,
  );
  host.attachShadow({ mode: 'open' }).append(createElement('style', {}, css), screen);
  restoreFilesWidth(resizer);
  // The page behind must not take what is typed here for its own shortcuts
  for (const eventName of ['keydown', 'keyup', 'keypress']) {
    host.addEventListener(eventName, (event) => event.stopPropagation());
  }

  const showMessage = (text, className = '') =>
    diff.replaceChildren(createElement('p', { className: `message ${className}` }, text));

  const showColours = (settings) => {
    const colours = Object.entries(readColours(settings));
    colours.forEach(([name, value]) => screen.style.setProperty(name, value));
    bar.showZoom(settings);
  };

  const open = () => {
    document.documentElement.append(host);
    setPageAside(true);
  };
  const close = () => {
    host.remove();
    setPageAside(false);
  };
  return { host, bar, fileList, diff, showMessage, showColours, open, close };
}
