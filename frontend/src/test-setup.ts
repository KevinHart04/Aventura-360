import "@testing-library/jest-dom/vitest";

// NOTE: jsdom no trae showModal ni close, estos hacen lo mínimo que usa la app
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};
