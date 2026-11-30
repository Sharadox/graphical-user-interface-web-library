import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import {
  FileDrop,
  acceptsFile,
  formatFileSize,
  sortFiles,
} from "@sharadox/graphical-user-interface-web-library/file-drop";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";

afterEach(cleanup);

const file = (name: string, type: string, size = 10) => new File(["x".repeat(size)], name, { type });
const PNG = file("ana.png", "image/png");
const PDF = file("terms.pdf", "application/pdf");
const zone = () => document.querySelector<HTMLElement>("[data-file-drop]")!;
const input = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;

test("acceptsFile: by extension, by type, by type family; nothing to accept takes everything", () => {
  expect(acceptsFile(PNG, undefined)).toBe(true);
  expect(acceptsFile(PNG, "")).toBe(true);
  expect(acceptsFile(PNG, "image/*")).toBe(true);
  expect(acceptsFile(PNG, "image/png")).toBe(true);
  expect(acceptsFile(PNG, " .PNG , .jpg")).toBe(true);
  expect(acceptsFile(PDF, "image/*,.png")).toBe(false);
  expect(acceptsFile(PDF, "application/pdf")).toBe(true);
});

test("sortFiles: takes what fits, turns away the rest by reason, keeping to the count", () => {
  const big = file("big.png", "image/png", 2000);
  const { accepted, rejected } = sortFiles([PNG, PDF, big, PNG, PNG], {
    accept: "image/*",
    maxSize: 1000,
    maxFiles: 2,
  });
  expect(accepted).toEqual([PNG, PNG]);
  expect(rejected).toEqual([
    { file: PDF, reason: "type" },
    { file: big, reason: "size" },
    { file: PNG, reason: "count" },
  ]);
  expect(sortFiles([PNG, PDF], {}).accepted).toEqual([PNG, PDF]);
});

test("formatFileSize: in the locale, in the closest unit", () => {
  expect(formatFileSize(512, "en")).toBe("512 byte");
  expect(formatFileSize(1500, "en")).toBe("1.5 kB");
  expect(formatFileSize(2_500_000, "en")).toBe("2.5 MB");
  expect(formatFileSize(3_000_000_000, "en")).toBe("3 GB");
  expect(formatFileSize(1500, "pt")).toBe("1,5 kB");
});

test("a zone with its words and a real file input behind a choose button", () => {
  render(<FileDrop label="Choose a Picture" description="Drop a picture here" accept="image/*" onFiles={() => {}} />);
  expect(zone().textContent).toContain("Drop a picture here");
  expect(input().accept).toBe("image/*");
  expect(input().multiple).toBe(false);
  expect(input().tabIndex).toBe(-1);
  const button = screen.getByRole("button", { name: "Choose a Picture" });
  const click = vi.spyOn(input(), "click");
  fireEvent.click(button);
  expect(click).toHaveBeenCalledOnce();
});

test("neutral: an outlined index medium zone, enabled, a column padded 24", () => {
  render(<FileDrop label="Choose" onFiles={() => {}} />);
  expect(zone().getAttribute("data-variant")).toBe("outlined");
  expect(zone().getAttribute("data-color")).toBe("index");
  expect(zone().getAttribute("data-size")).toBe("medium");
  expect(zone().getAttribute("data-state")).toBe("enabled");
  expect(zone().getAttribute("data-direction")).toBe("top-to-bottom");
  expect(zone().getAttribute("data-padding")).toBe("24");
});

test("files chosen through the input go to onFiles; the input clears, so the same file can come again", () => {
  const onFiles = vi.fn();
  render(<FileDrop label="Choose" multiple onFiles={onFiles} />);
  expect(input().multiple).toBe(true);
  fireEvent.change(input(), { target: { files: [PNG, PDF] } });
  expect(onFiles).toHaveBeenCalledWith([PNG, PDF]);
  expect(input().value).toBe("");
  fireEvent.change(input(), { target: { files: [] } });
  expect(onFiles).toHaveBeenCalledOnce();
});

test("dragging files over it shows the active state; leaving or dropping ends it", () => {
  const onFiles = vi.fn();
  render(
    <FileDrop label="Choose" onFiles={onFiles}>
      <span data-inside="">Inside</span>
    </FileDrop>,
  );
  const over = fireEvent.dragOver(zone(), { dataTransfer: { types: ["Files"] } });
  expect(over).toBe(false);
  fireEvent.dragEnter(zone(), { dataTransfer: { types: ["Files"] } });
  expect(zone().getAttribute("data-state")).toBe("active");
  // Moving onto something inside it (entering it, then leaving the zone itself) is still over it.
  fireEvent.dragEnter(document.querySelector("[data-inside]")!, { dataTransfer: { types: ["Files"] } });
  fireEvent.dragLeave(zone(), { dataTransfer: { types: ["Files"] } });
  expect(zone().getAttribute("data-state")).toBe("active");
  fireEvent.dragLeave(document.querySelector("[data-inside]")!, { dataTransfer: { types: ["Files"] } });
  expect(zone().getAttribute("data-state")).toBe("enabled");
  // A leave without its enter (a drag that began inside) never counts below zero.
  fireEvent.dragLeave(zone(), {});
  expect(zone().getAttribute("data-state")).toBe("enabled");
  fireEvent.dragEnter(zone(), { dataTransfer: { types: ["Files"] } });
  const dropped = fireEvent.drop(zone(), { dataTransfer: { files: [PNG], types: ["Files"] } });
  expect(dropped).toBe(false);
  expect(zone().getAttribute("data-state")).toBe("enabled");
  expect(onFiles).toHaveBeenCalledWith([PNG]);
});

test("dragging something that isn't files (text) changes nothing", () => {
  render(<FileDrop label="Choose" onFiles={() => {}} />);
  fireEvent.dragEnter(zone(), { dataTransfer: { types: ["text/plain"] } });
  expect(zone().getAttribute("data-state")).toBe("enabled");
  fireEvent.dragEnter(zone(), {});
  expect(zone().getAttribute("data-state")).toBe("enabled");
});

test("files turned away go to onReject and show their messages, as an alert in the error color", () => {
  const onFiles = vi.fn();
  const onReject = vi.fn();
  const big = file("big.png", "image/png", 2000);
  render(
    <FileDrop
      label="Choose"
      accept="image/*"
      maxSize={1000}
      onFiles={onFiles}
      onReject={onReject}
      errors={{ type: "Only pictures.", size: "Up to 1 kB.", count: "One at a time." }}
    />,
  );
  fireEvent.drop(zone(), { dataTransfer: { files: [PDF, big, PNG, PNG] } });
  expect(onFiles).toHaveBeenCalledWith([PNG]);
  expect(onReject).toHaveBeenCalledWith([
    { file: PDF, reason: "type" },
    { file: big, reason: "size" },
    { file: PNG, reason: "count" },
  ]);
  const alert = screen.getByRole("alert");
  expect([...alert.querySelectorAll("li")].map((each) => each.textContent)).toEqual([
    "Only pictures.",
    "Up to 1 kB.",
    "One at a time.",
  ]);
  expect(alert.getAttribute("data-color")).toBe("error");
  // Good files next time clear the messages.
  fireEvent.drop(zone(), { dataTransfer: { files: [PNG] } });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("without a message for a reason, nothing shows for it; without onReject, nothing is told", () => {
  const onFiles = vi.fn();
  render(<FileDrop label="Choose" accept="image/*" onFiles={onFiles} />);
  fireEvent.drop(zone(), { dataTransfer: { files: [PDF] } });
  expect(onFiles).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("disabled: faded, no drop, no choosing", () => {
  const onFiles = vi.fn();
  render(<FileDrop label="Choose" disabled onFiles={onFiles} />);
  expect(zone().getAttribute("data-state")).toBe("disabled");
  expect(input().disabled).toBe(true);
  expect(screen.getByRole("button", { name: "Choose" }).hasAttribute("disabled")).toBe(true);
  fireEvent.dragEnter(zone(), { dataTransfer: { types: ["Files"] } });
  expect(zone().getAttribute("data-state")).toBe("disabled");
  fireEvent.drop(zone(), { dataTransfer: { files: [PNG] } });
  expect(onFiles).not.toHaveBeenCalled();
});

test("showFiles lists the files it took last, each with its size", () => {
  render(<FileDrop label="Choose" multiple showFiles onFiles={() => {}} />);
  expect(screen.queryByRole("list")).toBeNull();
  fireEvent.drop(zone(), { dataTransfer: { files: [file("a.png", "image/png", 1500), PNG] } });
  const items = [...screen.getByRole("list").querySelectorAll("li")].map((each) => each.textContent);
  expect(items).toEqual(["a.png1.5 kB", "ana.png10 byte"]);
});

test("a name reaches the input, for a form", () => {
  render(<FileDrop label="Choose" name="picture" onFiles={() => {}} />);
  expect(input().name).toBe("picture");
});

test("it builds on Box: every base property reaches the zone and wins over its defaults", () => {
  buildsOnBox(
    (base) => <FileDrop label="Choose" onFiles={() => {}} {...base} />,
    () => zone(),
  );
});

test("its parts build on Box", () => {
  buildsOnBox(
    (button) => <FileDrop label="Choose" onFiles={() => {}} button={button} />,
    () => document.querySelector("[data-file-drop] button")!,
    { without: ["as"] },
  );
  const showing = (part: object) => {
    const view = (
      <FileDrop label="Choose" accept="image/*" errors={{ type: "No." }} showFiles onFiles={() => {}} {...part} />
    );
    return view;
  };
  buildsOnBox(
    (fileList) => showing({ fileList }),
    () => {
      fireEvent.drop(zone(), { dataTransfer: { files: [PNG] } });
      return document.querySelector("[data-file-list]")!;
    },
  );
  buildsOnBox(
    (errorBox) => showing({ errorBox }),
    () => {
      fireEvent.drop(zone(), { dataTransfer: { files: [PDF] } });
      return document.querySelector("[data-file-errors]")!;
    },
  );
});

test("a property passed as undefined keeps its default", () => {
  render(<FileDrop label="Choose" onFiles={() => {}} variant={undefined} />);
  expect(zone().getAttribute("data-variant")).toBe("outlined");
});

test("it is enabled by default (nothing presses it), without the hand cursor; a set state stays", () => {
  followsThePointer(
    (base) => <FileDrop label="Choose" onFiles={() => {}} {...base} />,
    () => zone(),
  );
});

test("its hidden file input draws nothing: a gradient color's text paint never shows the input's own words", () => {
  // A gradient color paints its text with a background clipped to every word inside the box, and a file input's words
  // ("No file chosen") live in the browser's own parts, which no paint containment reaches: only hiding it does.
  expect(compiledStyle("file-drop")).toMatch(/\.input[^{]*\{[^}]*visibility: hidden/);
});
