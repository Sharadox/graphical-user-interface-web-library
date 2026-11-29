import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test("it tells whether the last thing done was pressing a pointer (a mouse, a finger, a pen) or a key", async () => {
  const { focusedByPointer } = await import("@sharadox/graphical-user-interface-web-library/focus-source");
  expect(focusedByPointer()).toBe(false);
  document.dispatchEvent(new Event("pointerdown"));
  expect(focusedByPointer()).toBe(true);
  document.dispatchEvent(new Event("keydown"));
  expect(focusedByPointer()).toBe(false);
});

test("on the server (no document) it listens to nothing and says the keyboard", async () => {
  vi.stubGlobal("document", undefined);
  const { focusedByPointer } = await import("@sharadox/graphical-user-interface-web-library/focus-source");
  expect(focusedByPointer()).toBe(false);
});
