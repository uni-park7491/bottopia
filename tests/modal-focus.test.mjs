import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activateModalFocus } from '../lib/modal-focus.ts';

class FocusDocument extends EventTarget {
  activeElement = null;
  defaultView = { getComputedStyle: element => ({ visibility: element.visibility }) };
}

class FocusElement {
  constructor(document, name, { disabled = false, hidden = false, blocked = false, tabIndex = 0 } = {}) {
    this.ownerDocument = document;
    this.name = name;
    this.disabled = disabled;
    this.hidden = hidden;
    this.blocked = blocked;
    this.tabIndex = tabIndex;
    this.isConnected = true;
    this.visibility = 'visible';
    this.attributes = new Map();
    this.children = [];
    this.focusCalls = [];
  }
  querySelectorAll() { return this.children; }
  matches(selector) { return selector === ':disabled' && this.disabled; }
  closest() { return this.blocked ? this : null; }
  getClientRects() { return this.hidden ? [] : [{}]; }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  hasAttribute(name) { return this.attributes.has(name); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  contains(element) { return element === this || this.children.includes(element); }
  focus(options) {
    this.focusCalls.push(options);
    this.ownerDocument.activeElement = this;
    this.ownerDocument.dispatchEvent(new Event('focusin'));
  }
}

function fixture() {
  const document = new FocusDocument();
  const opener = new FocusElement(document, 'open dialog');
  const dialog = new FocusElement(document, 'dialog', { tabIndex: -1 });
  const close = new FocusElement(document, 'close');
  const input = new FocusElement(document, 'input');
  const submit = new FocusElement(document, 'submit');
  dialog.children = [close, input, submit];
  opener.focus({ preventScroll: true });
  return { document, opener, dialog, close, input, submit };
}

function tab(document, shiftKey = false) {
  const event = new Event('keydown', { cancelable: true });
  Object.assign(event, { key: 'Tab', shiftKey, altKey: false, ctrlKey: false, metaKey: false });
  document.dispatchEvent(event);
  return event;
}

test('opening a modal focuses its first control and closing restores the actual opener without scrolling', () => {
  const { document, opener, dialog, close } = fixture();
  const stop = activateModalFocus(dialog);
  assert.equal(document.activeElement, close);
  assert.deepEqual(close.focusCalls.at(-1), { preventScroll: true });
  stop();
  assert.equal(document.activeElement, opener);
  assert.deepEqual(opener.focusCalls.at(-1), { preventScroll: true });
});

test('Tab and Shift+Tab wrap at modal boundaries, while normal middle navigation remains native', () => {
  const { document, dialog, close, input, submit } = fixture();
  const stop = activateModalFocus(dialog);
  assert.equal(tab(document, true).defaultPrevented, true);
  assert.equal(document.activeElement, submit);
  assert.equal(tab(document).defaultPrevented, true);
  assert.equal(document.activeElement, close);
  input.focus();
  assert.equal(tab(document).defaultPrevented, false);
  assert.equal(document.activeElement, input);
  stop();
});

test('focus cannot move to a background element while the modal is open, and listeners are removed on close', () => {
  const { document, dialog, close } = fixture();
  const background = new FocusElement(document, 'background link');
  const stop = activateModalFocus(dialog);
  background.focus();
  assert.equal(document.activeElement, close);
  stop();
  background.focus();
  assert.equal(document.activeElement, background);
  assert.equal(tab(document).defaultPrevented, false);
});

test('dynamic controls participate in the next Tab cycle and hidden, inert, disabled or negative-tab controls do not', () => {
  const { document, dialog, close, submit } = fixture();
  const stop = activateModalFocus(dialog);
  const note = new FocusElement(document, 'loaded community note');
  const disabled = new FocusElement(document, 'disabled', { disabled: true });
  const hidden = new FocusElement(document, 'hidden', { hidden: true });
  const blocked = new FocusElement(document, 'inert or aria-hidden ancestor', { blocked: true });
  const negative = new FocusElement(document, 'negative tab index', { tabIndex: -1 });
  const invisible = new FocusElement(document, 'visibility hidden');
  invisible.visibility = 'hidden';
  dialog.children.push(note, disabled, hidden, blocked, negative, invisible);
  tab(document, true);
  assert.equal(document.activeElement, note);
  note.disabled = true;
  close.focus();
  tab(document, true);
  assert.equal(document.activeElement, submit);
  stop();
});

test('a dialog with no available controls remains focusable and traps Tab, including when controls disappear', () => {
  const { document, dialog, close } = fixture();
  const stop = activateModalFocus(dialog);
  assert.equal(document.activeElement, close);
  dialog.children = [];
  assert.equal(tab(document).defaultPrevented, true);
  assert.equal(document.activeElement, dialog);
  assert.equal(dialog.getAttribute('tabindex'), '-1');
  assert.equal(tab(document, true).defaultPrevented, true);
  stop();
  assert.equal(dialog.hasAttribute('tabindex'), false);
});

test('closing tolerates a removed opener and preserves an existing dialog tabindex', () => {
  const { document, opener, dialog, close } = fixture();
  dialog.setAttribute('tabindex', '-1');
  const stop = activateModalFocus(dialog);
  opener.isConnected = false;
  stop();
  assert.equal(document.activeElement, close);
  assert.equal(dialog.getAttribute('tabindex'), '-1');
});
