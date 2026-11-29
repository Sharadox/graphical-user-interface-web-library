// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { CopyButton } from "@sharadox/graphical-user-interface-web-library/copy-button";

afterEach(cleanup);

afterEach(() => vi.useRealTimers());

test("copies the value, says so for two seconds, and tells who asked", async () => {
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  const copied = vi.fn();
  const { rerender } = render(<CopyButton value="ABCD" label="Copy" copiedLabel="Copied." onCopied={copied} />);
  vi.useFakeTimers();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy" })));
  expect(writeText).toHaveBeenCalledWith("ABCD");
  expect(copied).toHaveBeenCalledOnce();
  // Its words give way to a check in the same place (its size never changes); it keeps its name, and says it copied.
  const button = screen.getByRole("button", { name: "Copy" });
  const [words, check] = [...button.querySelector('[data-section="content"] > span')!.children];
  expect(check!.hasAttribute("data-shown")).toBe(true);
  expect(check!.querySelector("svg")).not.toBeNull();
  expect(words!.getAttribute("aria-hidden")).toBe("true");
  expect(screen.getByRole("status").textContent).toBe("Copied.");
  expect(button.getAttribute("data-variant")).toBe("outlined");
  act(() => void vi.advanceTimersByTime(2000));
  expect(words!.hasAttribute("data-shown")).toBe(true);
  expect(words!.textContent).toBe("Copy");
  expect(screen.getByRole("status").textContent).toBe("");
  expect(screen.getByRole("button").getAttribute("data-size")).toBe("medium");
  expect(screen.getByRole("button").getAttribute("data-color")).toBe("index");
  rerender(<CopyButton value="EFGH" label="Copy" copiedLabel="Copied." />);
  await act(async () => fireEvent.click(screen.getByRole("button")));
  expect(writeText).toHaveBeenLastCalledWith("EFGH");
});

const looks = (element: Element) =>
  Object.fromEntries([...element.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));

test("takes every look, state and section of a button", () => {
  render(
    <CopyButton
      value="x"
      label="Copy"
      copiedLabel="Copied."
      variant="filled"
      state="hover"
      prefix="#"
      color="red"
      colorStyle="black"
      corner="circle"
      line="dashed"
      size="large"
      glass={false}
      glow
    />,
  );
  const button = screen.getByRole("button");
  expect(looks(button)).toEqual(
    expect.objectContaining({
      "data-color": "red",
      "data-style-color": "black",
      "data-style-corner": "circle",
      "data-style-line": "dashed",
      "data-size": "large",
      "data-glass": "false",
    }),
  );
  expect(button.getAttribute("data-variant")).toBe("filled");
  expect(button.getAttribute("data-state")).toBe("hover");
  expect(button.querySelector('[data-section="prefix"]')!.textContent).toBe("#");
});
