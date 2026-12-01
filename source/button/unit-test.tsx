import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(cleanup);
import type { ButtonLinkProperties } from "@sharadox/graphical-user-interface-web-library/button/type";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { ButtonDefault } from "@sharadox/graphical-user-interface-web-library/button-default";
import { FormContext } from "@sharadox/graphical-user-interface-web-library/form-context";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";

test("without href it is a button: outlined, index, medium, left to the pointer (state index)", () => {
  const click = vi.fn();
  render(<Button onClick={click}>Save</Button>);
  const button = screen.getByRole("button", { name: "Save" });
  expect(button.tagName).toBe("BUTTON");
  expect(button.getAttribute("type")).toBe("button");
  expect(button.getAttribute("data-variant")).toBe("outlined");
  expect(button.getAttribute("data-color")).toBe("index");
  expect(button.getAttribute("data-state")).toBe("index");
  expect(button.getAttribute("data-interactive")).toBe("");
  fireEvent.click(button);
  expect(click).toHaveBeenCalledOnce();
});

test("with href it is a next/link link with the same look", () => {
  render(
    <Button href="/en/contact" variant="filled" color="middleground">
      Contact
    </Button>,
  );
  const link = screen.getByRole("link", { name: "Contact" });
  expect(link.tagName).toBe("A");
  expect(link.getAttribute("href")).toBe("/en/contact");
  expect(link.getAttribute("type")).toBeNull();
  expect(link.getAttribute("data-variant")).toBe("filled");
  expect(link.getAttribute("data-color")).toBe("middleground");
});

test("a site's own link component can draw the link", () => {
  const Own = ({ children, ...anchor }: ButtonLinkProperties) => (
    <a {...anchor} data-own="">
      {children}
    </a>
  );
  render(
    <Button href="/en#booking" link={Own}>
      Book
    </Button>,
  );
  expect(screen.getByRole("link", { name: "Book" }).getAttribute("data-own")).toBe("");
});

test("disabled: the button is disabled, a link loses its address and says it is disabled", () => {
  const click = vi.fn();
  const { rerender } = render(
    <Button disabled onClick={click}>
      Save
    </Button>,
  );
  const button = screen.getByRole("button", { name: "Save" });
  expect(button.hasAttribute("disabled")).toBe(true);
  expect(button.getAttribute("data-state")).toBe("disabled");
  rerender(
    <Button disabled href="/en">
      Home
    </Button>,
  );
  const link = screen.getByText("Home").closest("a")!;
  expect(link.hasAttribute("href")).toBe(false);
  expect(link.getAttribute("aria-disabled")).toBe("true");
  expect(link.getAttribute("role")).toBe("link");
});

test("loading: busy, the spinner instead of the words, and clicks ignored", () => {
  const click = vi.fn();
  render(
    <Button loading onClick={click} type="submit">
      Send
    </Button>,
  );
  const button = screen.getByRole("button", { name: "Send" });
  expect(button.getAttribute("type")).toBe("submit");
  expect(button.getAttribute("aria-busy")).toBe("true");
  expect(button.getAttribute("data-state")).toBe("loading");
  expect(button.querySelector("[data-spinner]")).not.toBeNull();
  fireEvent.click(button);
  expect(click).not.toHaveBeenCalled();
});

test("any state, size, corner, prefix and suffix, and icons sized like the words", () => {
  render(
    <Button state="hover" size={{ base: "small", 960: "large" }} corner="circle" prefix="+" suffix={<span>→</span>}>
      Add
    </Button>,
  );
  const button = screen.getByRole("button");
  expect(button.getAttribute("data-state")).toBe("hover");
  expect(button.getAttribute("data-size")).toBe("small");
  expect(button.getAttribute("data-size-960")).toBe("large");
  expect(button.getAttribute("data-style-corner")).toBe("circle");
  expect([...button.children].map((section) => section.getAttribute("data-section"))).toEqual([
    "prefix",
    "content",
    "suffix",
  ]);
});

test("an icon button is square and named by its label", () => {
  render(<Button square icon="close" aria-label="Close" />);
  const button = screen.getByRole("button", { name: "Close" });
  expect(button.getAttribute("data-square")).toBe("");
  expect(button.querySelector("svg")).not.toBeNull();
});

test("a forced disabled state looks disabled and refuses clicks, yet stays focusable (a calendar's day past a limit)", () => {
  const click = vi.fn();
  render(
    <Button state="disabled" onClick={click}>
      4
    </Button>,
  );
  const button = screen.getByRole("button", { name: "4" }) as HTMLButtonElement;
  expect(button.disabled).toBe(false);
  expect(button.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(button);
  expect(click).not.toHaveBeenCalled();
});

test("a set active state looks pressed and refuses clicks; a set enabled or hover state still works", () => {
  const click = vi.fn();
  const { rerender } = render(
    <Button state="active" onClick={click}>
      Current
    </Button>,
  );
  const button = screen.getByRole("button", { name: "Current" });
  fireEvent.click(button);
  expect(click).not.toHaveBeenCalled();
  for (const state of ["enabled", "hover"] as const) {
    rerender(
      <Button state={state} onClick={click}>
        Current
      </Button>,
    );
    fireEvent.click(button);
  }
  expect(click).toHaveBeenCalledTimes(2);
});

test("chosen: the active look over any set state, still taking clicks and focus; disabled and loading still win", () => {
  const click = vi.fn();
  const { rerender } = render(
    <Button chosen state="hover" onClick={click}>
      Chosen
    </Button>,
  );
  const button = screen.getByRole("button", { name: "Chosen" });
  expect(button.getAttribute("data-state")).toBe("active");
  expect(button.hasAttribute("chosen")).toBe(false);
  fireEvent.click(button);
  expect(click).toHaveBeenCalledTimes(1);
  button.focus();
  expect(document.activeElement).toBe(button);
  rerender(
    <Button chosen disabled onClick={click}>
      Chosen
    </Button>,
  );
  expect(button.getAttribute("data-state")).toBe("disabled");
  fireEvent.click(button);
  rerender(
    <Button chosen loading onClick={click}>
      Chosen
    </Button>,
  );
  expect(button.getAttribute("data-state")).toBe("loading");
  fireEvent.click(button);
  expect(click).toHaveBeenCalledTimes(1);
});

test("it builds on Box: every base property reaches it and wins over its defaults, a button or a link", () => {
  // Always a real button (for the keyboard) or its link component (`link`): its tag can't change.
  buildsOnBox(
    (base) => <Button {...base}>Save</Button>,
    (container) => container.querySelector("[data-interactive]")!,
    { without: ["as"] },
  );
  buildsOnBox(
    (base) => (
      <Button href="/en" {...base}>
        Home
      </Button>
    ),
    (container) => container.querySelector("[data-interactive]")!,
    { without: ["as"] },
  );
});

test("a submit button is filled in brand by default; what it is given, and a ButtonDefault around it, win", () => {
  const { rerender } = render(<Button type="submit">Send</Button>);
  const button = () => screen.getByRole("button", { name: "Send" });
  expect(button().getAttribute("type")).toBe("submit");
  expect(button().getAttribute("data-variant")).toBe("filled");
  expect(button().getAttribute("data-color")).toBe("brand");
  rerender(
    <Button type="submit" variant="outlined" color="red">
      Send
    </Button>,
  );
  expect(button().getAttribute("data-variant")).toBe("outlined");
  expect(button().getAttribute("data-color")).toBe("red");
  rerender(
    <ButtonDefault value={{ variant: "transparent" }}>
      <Button type="submit">Send</Button>
    </ButtonDefault>,
  );
  expect(button().getAttribute("data-variant")).toBe("transparent");
  expect(button().getAttribute("data-color")).toBe("brand");
  rerender(<Button type="reset">Send</Button>);
  expect(button().getAttribute("data-variant")).toBe("outlined");
  expect(button().getAttribute("data-color")).toBe("index");
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Button variant={undefined}>Save</Button>);
  expect(container.querySelector("button")!.getAttribute("data-variant")).toBe("outlined");
});

test("in a sending form, a submit button is busy and every other button disabled; links and idle forms change nothing", () => {
  const draw = (pending: boolean) => (
    <FormContext.Provider value={{ pending, register: () => () => {} }}>
      <Button type="submit">Save</Button>
      <Button>Cancel</Button>
      <Button href="/en/help">Help</Button>
    </FormContext.Provider>
  );
  const { rerender } = render(draw(true));
  expect(screen.getByRole("button", { name: "Save" }).getAttribute("data-state")).toBe("loading");
  const cancel = screen.getByRole("button", { name: "Cancel" });
  expect(cancel.getAttribute("data-state")).toBe("disabled");
  expect((cancel as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole("link", { name: "Help" }).getAttribute("data-state")).toBe("index");
  rerender(draw(false));
  expect(screen.getByRole("button", { name: "Save" }).getAttribute("data-state")).toBe("index");
  expect(screen.getByRole("button", { name: "Cancel" }).getAttribute("data-state")).toBe("index");
});
