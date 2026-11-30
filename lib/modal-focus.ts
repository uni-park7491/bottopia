const focusableSelector = 'a[href],area[href],button,input:not([type="hidden"]),select,textarea,summary,video[controls],audio[controls],iframe,[contenteditable="true"],[tabindex]';

/** Keep keyboard focus in an open modal, then return it to the original opener. */
export function activateModalFocus(dialog: HTMLElement): () => void {
  const document = dialog.ownerDocument;
  const opener = document.activeElement as HTMLElement | null;
  const originalTabIndex = dialog.getAttribute('tabindex');

  function focusable() {
    return Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector)).filter(element =>
      element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[hidden],[inert],[aria-hidden="true"]') && element.getClientRects().length > 0 &&
      !['hidden', 'collapse'].includes(document.defaultView?.getComputedStyle(element).visibility ?? '')
    );
  }

  function focusDialog() {
    if (!dialog.hasAttribute('tabindex')) dialog.setAttribute('tabindex', '-1');
    dialog.focus({ preventScroll: true });
  }

  function focusFirst(preventScroll = false) {
    const first = focusable()[0];
    if (first) first.focus({ preventScroll });
    else focusDialog();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const elements = focusable();
    if (!elements.length) {
      event.preventDefault();
      focusDialog();
      return;
    }
    const index = elements.indexOf(document.activeElement as HTMLElement);
    if (event.shiftKey ? index <= 0 : index < 0 || index === elements.length - 1) {
      event.preventDefault();
      elements[event.shiftKey ? elements.length - 1 : 0].focus();
    }
  }

  function onFocusIn() {
    if (!dialog.contains(document.activeElement)) focusFirst();
  }

  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('focusin', onFocusIn);
  focusFirst(true);

  return () => {
    document.removeEventListener('keydown', onKeyDown, true);
    document.removeEventListener('focusin', onFocusIn);
    if (originalTabIndex === null) dialog.removeAttribute('tabindex');
    if (opener?.isConnected && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
  };
}
