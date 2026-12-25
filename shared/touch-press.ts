// A second finger gets pointer events, but browsers need not produce a click
// for it. Reuse the button's normal action (including sound and haptics).
export function touchPress(button: HTMLElement, mode: 'secondary' | 'immediate') {
  let handled = false;
  button.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    handled = e.pointerType === 'touch' && (!e.isPrimary || mode === 'immediate');
    if (!handled) return;
    e.preventDefault();
    if (button.getAttribute('aria-disabled') !== 'true') button.click();
  });
  // Stop the compatibility click at its source. A click listener on the
  // button runs too late for the native shell's capture-phase haptics.
  button.addEventListener(
    'touchend',
    (e) => {
      if (handled && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
  button.addEventListener('click', (e) => {
    // A primary touch can still generate a click on release. Never replay an
    // ability after a long hold. Keyboard and accessible activation use detail 0.
    if (handled && e.detail > 0) {
      e.preventDefault();
      e.stopPropagation();
    }
  });
}
