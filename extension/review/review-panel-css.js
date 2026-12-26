/* exported REVIEW_PANEL_CSS */

const REVIEW_PANEL_CSS = `
:host {
  --paper: light-dark(#f3f2ec, #101714);
  --surface: light-dark(#ffffff, #18211d);
  --ink: light-dark(#14211d, #e7eeea);
  --muted: light-dark(#586761, #96a69e);
  --edge: light-dark(#dbdad1, #2d3a34);
  --control-edge: light-dark(#8b9691, #64746c);
  --added: light-dark(#0a7048, #4fd6a0);
  --removed: light-dark(#b3261e, #ff9d8f);
  --marker: light-dark(#a5ecbd, #1d6a47);
  position: fixed;
  inset: 0;
  background: light-dark(#ecebe4, #0b110f);
  color: var(--ink);
  font: 14px/1.4 'Segoe UI Variable Text', system-ui, sans-serif;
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
  color: inherit;
  font: inherit;
}
button {
  cursor: pointer;
}
:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}

.bar {
  position: fixed;
  inset: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 52px;
  padding: 0 14px 0 10px;
}
.bar h1 {
  flex: 1;
  min-width: 0;
  padding: 0 10px;
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bar button {
  height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: 8px;
  background: none;
  color: var(--muted);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
}
.bar button:hover {
  background: light-dark(#dfded5, #1b2722);
  color: var(--ink);
}
.bar .finish,
.bar .finish:hover {
  margin-left: 6px;
  background: #0a7a4e;
  color: #fff;
  font-weight: 600;
}
.bar .finish:hover {
  background: #086841;
}
kbd {
  font: 600 11px/1 ui-monospace, Consolas, monospace;
}
.finish kbd {
  margin-left: 9px;
  padding: 3px 6px;
  border-radius: 4px;
  background: rgb(255 255 255 / 20%);
}

.files {
  position: fixed;
  inset: 52px auto 10px 10px;
  display: flex;
  flex-direction: column;
  width: min(var(--difflight-files-width), 60vw);
  overflow: hidden;
  border: 1px solid var(--edge);
  border-radius: 14px;
  background: var(--surface);
  font-size: 13px;
}
.resizer {
  position: fixed;
  inset: 52px auto 10px calc(min(var(--difflight-files-width), 60vw) + 10px);
  display: grid;
  place-items: center;
  width: 10px;
  outline: none;
  cursor: col-resize;
  touch-action: none;
  user-select: none;
}
.resizer::before {
  content: '';
  width: 3px;
  height: 36px;
  border-radius: 2px;
  background: var(--edge);
  transition:
    height 0.15s,
    background 0.15s;
}
.resizer:hover::before,
.resizer:active::before,
.resizer:focus-visible::before {
  height: 72px;
  background: #0b8a58;
}
/* A highlighter stroke that grows with the review */
.progress {
  position: relative;
  z-index: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 38px;
  margin: 10px 10px 8px;
  padding: 0 12px;
  overflow: hidden;
  border-radius: 8px;
  background: var(--paper);
  color: light-dark(#3f4d47, #c5d3cb);
  font-size: 12px;
}
.progress::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 -14px;
  z-index: -1;
  width: calc(var(--reviewed) + 6px + var(--reviewed) * 0.05);
  background: var(--marker);
  transform: skewX(-14deg);
  transition: width 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.progress strong {
  color: var(--ink);
  font-size: 13px;
  font-weight: 650;
}
@media (prefers-reduced-motion: reduce) {
  .progress::before {
    transition: none;
  }
}
.files input {
  flex: none;
  height: 30px;
  margin: 0 10px 8px;
  padding: 0 10px;
  border: 1px solid var(--edge);
  border-radius: 7px;
  background: var(--surface);
}
.files input::placeholder {
  color: var(--muted);
  opacity: 1;
}

.list {
  flex: 1;
  min-height: 0;
  padding: 0 8px 12px;
  overflow-y: auto;
  scrollbar-color: var(--edge) transparent;
  scrollbar-width: thin;
}
li {
  position: relative;
}
ul ul {
  padding-left: 20px;
}
/* The line that goes down to the next item, and the curve that goes to this one */
ul ul > li:not(:last-child)::before,
ul ul > li::after {
  content: '';
  position: absolute;
  top: 0;
  left: -11px;
  border-left: 1px solid var(--edge);
}
ul ul > li:not(:last-child)::before {
  bottom: 0;
}
ul ul > li::after {
  width: 9px;
  height: 14px;
  border-bottom: 1px solid var(--edge);
  border-bottom-left-radius: 7px;
}

.row {
  position: relative;
  scroll-margin: 12px;
  border-radius: 6px;
}
.row:hover {
  background: var(--paper);
}
.row.current {
  background: light-dark(#d9f5e2, #1c4231);
}
.row button {
  border: 0;
  background: none;
}
.row :focus-visible {
  outline-offset: -2px;
}
.open,
.fold {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 28px;
  padding: 3px 8px 3px 27px;
  color: var(--muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-align: left;
}
.fold {
  padding-left: 44px;
}
.row strong {
  flex: 1;
  min-width: 0;
  color: var(--ink);
  font-size: 13px;
  font-weight: 400;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.current strong {
  font-weight: 600;
}
.reviewed strong {
  color: var(--muted);
}
.fold::before {
  content: '';
  position: absolute;
  top: 11px;
  left: 6px;
  width: 5px;
  height: 5px;
  border: solid var(--control-edge);
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(-45deg);
}
.fold[aria-expanded='true']::before {
  top: 10px;
  transform: rotate(45deg);
}

.icon {
  flex: none;
  width: 16px;
  height: 16px;
}
.check {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 25px;
  height: 28px;
  padding: 0;
}
.folder .check {
  left: 18px;
}
.check::before {
  content: '';
  display: grid;
  place-items: center;
  width: 14px;
  height: 14px;
  border: 1.5px solid var(--control-edge);
  border-radius: 4px;
  background: var(--surface);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
}
.check:hover::before {
  border-color: #0b8a58;
}
.check[aria-checked='true']::before,
.check[aria-checked='mixed']::before {
  content: '✓';
  border-color: #0b8a58;
  background: #0b8a58;
}
.check[aria-checked='mixed']::before {
  content: '–';
}
.added {
  color: var(--added);
}
.removed {
  color: var(--removed);
}
.threads {
  padding: 0 6px;
  border-radius: 8px;
  background: var(--edge);
  color: var(--ink);
  white-space: nowrap;
}
.empty {
  padding: 12px 6px;
  color: var(--muted);
}
.shortcuts {
  display: flex;
  justify-content: space-between;
  padding: 8px 14px;
  border-top: 1px solid var(--edge);
  color: var(--muted);
  font-size: 11px;
}
.shortcuts kbd {
  margin: 0 3px 0 0;
  color: var(--ink);
  font-size: 11px;
  opacity: 1;
}`;
