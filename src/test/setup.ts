import "@testing-library/jest-dom/vitest";
// jsdom does not implement scrolling.
Element.prototype.scrollIntoView = function () {};

// jsdom has no scrolling
window.scrollTo = (() => undefined) as typeof window.scrollTo;
