import { join } from "node:path";
import { compileString } from "sass";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { usePresence } from "@sharadox/graphical-user-interface-web-library/presence";

afterEach(cleanup);

function Shown({ open }: { open: boolean }) {
  const { present, leaving, onAnimationEnd } = usePresence(open);
  return present ? (
    <div data-testid="shown" {...(leaving && { "data-leaving": "" })} onAnimationEnd={onAnimationEnd}>
      <span data-testid="inside" />
    </div>
  ) : null;
}

test("stays while it leaves, until its own animation ends; coming back cancels the leaving", () => {
  const { rerender } = render(<Shown open={false} />);
  expect(screen.queryByTestId("shown")).toBeNull();
  rerender(<Shown open />);
  expect(screen.getByTestId("shown").hasAttribute("data-leaving")).toBe(false);
  rerender(<Shown open={false} />);
  expect(screen.getByTestId("shown").hasAttribute("data-leaving")).toBe(true);
  // An animation of something inside it doesn't end its leaving.
  fireEvent.animationEnd(screen.getByTestId("inside"));
  expect(screen.queryByTestId("shown")).not.toBeNull();
  rerender(<Shown open />);
  expect(screen.getByTestId("shown").hasAttribute("data-leaving")).toBe(false);
  // An animation ending while it is shown changes nothing.
  fireEvent.animationEnd(screen.getByTestId("shown"));
  expect(screen.queryByTestId("shown")).not.toBeNull();
  rerender(<Shown open={false} />);
  fireEvent.animationEnd(screen.getByTestId("shown"));
  expect(screen.queryByTestId("shown")).toBeNull();
});

test("goes anyway when no animation runs (reduced motion)", () => {
  vi.useFakeTimers();
  const { rerender } = render(<Shown open />);
  rerender(<Shown open={false} />);
  act(() => void vi.advanceTimersByTime(500));
  expect(screen.queryByTestId("shown")).toBeNull();
  vi.useRealTimers();
});

test("comes in with a fade (and any move a piece sets) and leaves the same way, backwards; still for reduced motion", () => {
  const sheet = compileString('@use "presence";\n.sample { @include presence.presence; }', {
    loadPaths: [join(process.cwd(), "source")],
  }).css;
  expect(sheet).toMatch(/animation: [\w-]*presence-in var\(--duration\) var\(--easing\) both/);
  expect(sheet).toMatch(
    /\[data-leaving\][^{]*\{\s*animation: [\w-]*presence-out var\(--duration\) var\(--leaving-easing\) both/,
  );
  expect(sheet).toMatch(
    /@keyframes presence-in \{\s*from \{\s*opacity: 0;\s*translate: var\(--presence-translate, 0\);\s*scale: var\(--presence-scale, 1\)/,
  );
  expect(sheet).toMatch(
    /@keyframes presence-out \{\s*to \{\s*opacity: 0;\s*translate: var\(--presence-translate, 0\);\s*scale: var\(--presence-scale, 1\)/,
  );
  expect(sheet).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none/);
});
