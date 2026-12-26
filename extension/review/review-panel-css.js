/* exported REVIEW_PANEL_CSS */

const REVIEW_PANEL_CSS = `
:host {
  position: fixed;
  inset: 0;
  background: var(--difflight-surface);
  color: var(--difflight-ink);
  font: var(--difflight-text)/1.5 var(--difflight-font);
}
* {
  box-sizing: border-box;
}
h1,
p,
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
button,
input {
  border: 0;
  border-radius: var(--difflight-corner);
  background: none;
  color: inherit;
  font: inherit;
}
button {
  cursor: pointer;
}
:focus-visible {
  outline: 1px solid var(--difflight-accent);
  outline-offset: -1px;
}
kbd {
  font: inherit;
}

.bar {
  position: fixed;
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  height: var(--difflight-bar);
  padding: 0 8px;
  border-bottom: 1px solid var(--difflight-line);
  background: var(--difflight-side);
}
.bar h1 {
  flex: 1;
  min-width: 0;
  padding: 0 8px;
  overflow: hidden;
  font-size: var(--difflight-text);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bar button {
  height: var(--difflight-control);
  padding: 0 8px;
  background: var(--difflight-surface);
  box-shadow: 0 0 0 1px var(--difflight-line);
  font-weight: 500;
  white-space: nowrap;
}
.bar button:hover {
  background: var(--difflight-hover);
}
.zoom {
  display: flex;
  border-radius: var(--difflight-corner);
  background: var(--difflight-surface);
  box-shadow: 0 0 0 1px var(--difflight-line);
}
.zoom[hidden] {
  display: none;
}
.bar .zoom button {
  box-shadow: none;
}
.bar .zoom .size {
  min-width: 48px;
  padding: 0;
  font-variant-numeric: tabular-nums;
}
.zoom :disabled {
  opacity: 0.4;
  cursor: default;
}
.decision {
  display: flex;
  align-items: center;
  gap: 8px;
}
.decision span {
  max-width: 280px;
  overflow: hidden;
  color: var(--difflight-removed);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bar :is(.good, .stop) {
  box-shadow: none;
  color: var(--difflight-on-strong);
}
.bar .good {
  background: var(--difflight-good);
}
.bar .good:hover {
  background: var(--difflight-good-hover);
}
.bar .stop {
  background: var(--difflight-stop);
}
.bar .stop:hover {
  background: var(--difflight-stop-hover);
}
.bar .decision :disabled {
  box-shadow: 0 0 0 1px var(--difflight-line);
  background: none;
  color: var(--difflight-muted);
  cursor: default;
}
.bar .good.done {
  box-shadow: none;
  background: var(--difflight-good-soft);
  color: var(--difflight-added);
}
.bar .stop.done {
  box-shadow: none;
  background: var(--difflight-stop-soft);
  color: var(--difflight-removed);
}
.bar .decision .confirm {
  background: var(--difflight-attention);
  color: var(--difflight-on-attention);
}
.bar .finish:not(.done) {
  box-shadow: none;
  background: var(--difflight-accent);
  color: var(--difflight-on-accent);
}
.bar .finish:not(.done):hover {
  background: var(--difflight-accent-hover);
}
.finish kbd {
  margin-left: 8px;
}

.files {
  position: fixed;
  inset: var(--difflight-bar) auto 0 0;
  display: flex;
  flex-direction: column;
  width: min(var(--difflight-files-width), 60vw);
  border-right: 1px solid var(--difflight-line);
  background: var(--difflight-side);
}
.resizer {
  position: fixed;
  inset: var(--difflight-bar) auto 0 calc(min(var(--difflight-files-width), 60vw) - 4px);
  width: 8px;
  outline: none;
  cursor: col-resize;
  touch-action: none;
  user-select: none;
}
.resizer::before {
  content: '';
  position: absolute;
  inset: 0 3px;
}
.resizer:hover::before,
.resizer:active::before,
.resizer:focus-visible::before {
  background: var(--difflight-accent);
}
/* The line under it grows with the review */
.progress {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: var(--difflight-bar);
  padding: 0 12px;
  color: var(--difflight-muted);
}
.progress::before,
.progress::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 3px;
  background: var(--difflight-line);
}
.progress::after {
  right: auto;
  width: var(--reviewed);
  background: var(--difflight-good);
  transition: width 0.3s ease-out;
}
.progress > * {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.progress strong {
  flex: none;
  color: var(--difflight-ink);
  font-weight: 600;
}
@media (prefers-reduced-motion: reduce) {
  .progress::after {
    transition: none;
  }
}
.files input {
  flex: none;
  height: var(--difflight-control);
  margin: 8px;
  padding: 0 8px;
  border: 1px solid var(--difflight-line);
  background: var(--difflight-surface);
}
.files input::placeholder {
  color: var(--difflight-muted);
  opacity: 1;
}

.list {
  flex: 1;
  min-height: 0;
  padding: 0 8px 8px;
  overflow: hidden auto;
  isolation: isolate;
  scrollbar-color: var(--difflight-line) transparent;
  scrollbar-width: thin;
}
li {
  position: relative;
}
ul ul {
  padding-left: 16px;
}
ul ul > li::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 -8px;
  border-left: 1px solid var(--difflight-line);
}

.row {
  position: relative;
  scroll-margin: 12px;
}
/* The whole width of the list, however deep the file is */
.row::before {
  content: '';
  position: absolute;
  inset: 0 -8px 0 -100vw;
  z-index: -1;
}
.row:hover::before {
  background: var(--difflight-hover);
}
.row.current::before {
  background: var(--difflight-selected);
}
.row.current strong {
  color: var(--difflight-ink);
  font-weight: 600;
}
.open,
.fold {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: var(--difflight-control);
  padding: 0 4px 0 24px;
  color: var(--difflight-muted);
  font-size: var(--difflight-small);
  font-variant-numeric: tabular-nums;
  text-align: left;
  white-space: nowrap;
}
.fold {
  padding-left: 40px;
}
.row strong {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--difflight-ink);
  font-size: var(--difflight-text);
  font-weight: 400;
  text-overflow: ellipsis;
}
.reviewed strong {
  color: var(--difflight-muted);
}
.fold::before {
  content: '';
  position: absolute;
  top: 9px;
  left: 4px;
  width: 5px;
  height: 5px;
  border: solid var(--difflight-control-line);
  border-width: 0 1px 1px 0;
  transform: rotate(-45deg);
}
.fold[aria-expanded='true']::before {
  top: 8px;
  transform: rotate(45deg);
}

.quick-look {
  margin-top: 8px;
}
.icon {
  flex: none;
  width: 16px;
  height: 16px;
  line-height: 16px;
  text-align: center;
}
.check {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 22px;
  height: var(--difflight-control);
  padding: 0;
}
.folder .check {
  left: 16px;
}
.check::before {
  content: '';
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border: 1px solid var(--difflight-control-line);
  border-radius: 4px;
  background: var(--difflight-surface);
  color: var(--difflight-on-strong);
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
}
.check:hover::before {
  border-color: var(--difflight-good);
}
.check[aria-checked='true']::before,
.check[aria-checked='mixed']::before {
  content: '✓';
  border-color: var(--difflight-good);
  background: var(--difflight-good);
}
.check[aria-checked='mixed']::before {
  content: '–';
}
.added,
.removed {
  font-weight: 500;
}
.added {
  color: var(--difflight-added);
}
.removed {
  color: var(--difflight-removed);
}
.threads {
  padding: 0 6px;
  border-radius: 8px;
  background: var(--difflight-attention);
  color: var(--difflight-on-attention);
  font-weight: 600;
  line-height: 16px;
}
.empty {
  padding: 4px;
  color: var(--difflight-muted);
}
.shortcuts {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  height: var(--difflight-control);
  padding: 0 12px;
  border-top: 1px solid var(--difflight-line);
  color: var(--difflight-muted);
  font-size: var(--difflight-small);
  white-space: nowrap;
}
.shortcuts kbd {
  margin-right: 4px;
  padding: 0 4px;
  border-radius: 4px;
  background: var(--difflight-line);
  color: var(--difflight-ink);
  font-weight: 500;
}`;
