import '@testing-library/jest-dom/vitest';

// Polyfill native <dialog> methods missing in jsdom
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
    this.open = false;
  };
}
if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

// Suppress specific React 19 console warnings in tests
// that are known and not actionable
const originalError = console.error;
console.error = (...args: unknown[]) => {
  const message = args[0];
  if (typeof message === 'string') {
    // Ignore act() warnings in component tests — expected with async state
    if (
      message.includes('Warning: An update to') &&
      message.includes('inside a test was not wrapped in act')
    ) {
      return;
    }
  }
  originalError(...args);
};
