import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { PicturePicker } from "@sharadox/graphical-user-interface-web-library/picture-picker";
import { buildsOnBox } from "@sharadox/graphical-user-interface-web-library/test-fixture/builds-on-box";
import { compiledStyle } from "@sharadox/graphical-user-interface-web-library/test-fixture/compiled-style";
import { followsThePointer } from "@sharadox/graphical-user-interface-web-library/test-fixture/follows-the-pointer";
import type { PicturePickerProperties } from "@sharadox/graphical-user-interface-web-library/picture-picker/type";

const revoked: string[] = [];
let made = 0;

beforeEach(() => {
  revoked.length = 0;
  made = 0;
  URL.createObjectURL = () => `blob:picture-${++made}`;
  URL.revokeObjectURL = (address: string) => void revoked.push(address);
  // The avatar loads its picture apart, to know whether it fails.
  vi.stubGlobal(
    "Image",
    class {
      set src(_value: string) {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const PICTURE = new File(["picture"], "ana.png", { type: "image/png" });

function Picker(properties: Partial<PicturePickerProperties>) {
  return (
    <PicturePicker
      name="Ana"
      chooseLabel="Choose a Picture"
      dropLabel="Drop a picture here"
      frameLabel="Picture: drag or use the arrow keys to move it, + and − to zoom"
      zoomLabel="Zoom"
      saveLabel="Save"
      cancelLabel="Choose Another"
      onCrop={() => {}}
      {...properties}
    />
  );
}

const zone = () => document.querySelector<HTMLElement>("[data-file-drop]")!;
const frame = () => screen.getByRole("group", { name: /Picture: drag/ });
const image = () => frame().querySelector("img")!;
const crop = () => frame().querySelector<HTMLElement>("[data-picture-crop]")!;
const zoom = () => screen.getByLabelText("Zoom") as HTMLInputElement;
const preview = () => screen.getByRole("img", { name: "Ana" });

/** Chooses the picture and lets it load at a size. */
function choose(width = 400, height = 200) {
  fireEvent.drop(zone(), { dataTransfer: { files: [PICTURE] } });
  Object.defineProperty(image(), "naturalWidth", { value: width, configurable: true });
  Object.defineProperty(image(), "naturalHeight", { value: height, configurable: true });
  fireEvent.load(image());
}

const styleOf = (element: HTMLElement) => {
  const { width, height, left, top } = element.style;
  return { width, height, left, top };
};

test("first a drop zone for one picture, nothing else", () => {
  render(<Picker maxSize={1000} errors={{ size: "Too big." }} />);
  expect(screen.getByRole("button", { name: "Choose a Picture" })).toBeTruthy();
  expect(zone().textContent).toContain("Drop a picture here");
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  expect(input.accept).toBe("image/*");
  expect(input.multiple).toBe(false);
  expect(screen.queryByRole("group")).toBeNull();
  fireEvent.drop(zone(), { dataTransfer: { files: [new File(["x".repeat(2000)], "big.png", { type: "image/png" })] } });
  expect(screen.getByRole("alert").textContent).toBe("Too big.");
});

test("a chosen picture shows whole in a frame, its largest square, centered, outlined on it; the preview shows the same", () => {
  render(<Picker />);
  fireEvent.drop(zone(), { dataTransfer: { files: [PICTURE] } });
  expect(image().getAttribute("src")).toBe("blob:picture-1");
  expect(image().getAttribute("alt")).toBe("");
  // Its shape unknown, the frame takes the crop's until it loads, with nothing outlined.
  expect((frame() as HTMLElement).style.aspectRatio).toBe("1 / 1");
  expect(frame().querySelector("[data-picture-crop]")).toBeNull();
  // Until it loads, nothing can be done with it.
  expect(zoom().disabled).toBe(true);
  expect(screen.getByRole("button", { name: "Save" }).hasAttribute("disabled")).toBe(true);
  Object.defineProperty(image(), "naturalWidth", { value: 400, configurable: true });
  Object.defineProperty(image(), "naturalHeight", { value: 200, configurable: true });
  fireEvent.load(image());
  expect(zoom().disabled).toBe(false);
  // The whole picture, the frame its shape.
  expect(styleOf(image())).toEqual({ width: "", height: "", left: "", top: "" });
  expect((frame() as HTMLElement).style.aspectRatio).toBe("400 / 200");
  expect((frame() as HTMLElement).style.getPropertyValue("--picture-ratio")).toBe("2");
  // The part it crops, outlined over it.
  expect(styleOf(crop())).toEqual({ width: "50%", height: "100%", left: "25%", top: "0%" });
  expect(frame().getAttribute("tabindex")).toBe("0");
  expect(preview().getAttribute("data-size")).toBe("large");
  expect((preview() as HTMLElement).style.getPropertyValue("--avatar-picture")).toBe('url("blob:picture-1")');
  expect((preview() as HTMLElement).style.backgroundSize).toBe("auto, 200% 100%, auto");
  expect((preview() as HTMLElement).style.backgroundPosition).toBe("0px 0px, 50% 0%, 0px 0px");
});

test("the zoom range zooms in around the center, up to maxZoom", () => {
  render(<Picker maxZoom={3} />);
  choose();
  expect(zoom().min).toBe("1");
  expect(zoom().max).toBe("3");
  expect(zoom().getAttribute("aria-valuetext")).toBe("100%");
  fireEvent.change(zoom(), { target: { value: "2" } });
  expect(styleOf(crop())).toEqual({ width: "25%", height: "50%", left: "37.5%", top: "25%" });
  expect(zoom().getAttribute("aria-valuetext")).toBe("200%");
});

test("the arrow keys move the crop, + and − zoom, within the picture's edges", () => {
  render(<Picker />);
  choose();
  fireEvent.keyDown(frame(), { key: "+" });
  // Zoom 1.25: a 160-pixel square around the center.
  expect(zoom().value).toBe("1.25");
  fireEvent.keyDown(frame(), { key: "ArrowRight" });
  // The square moves right, by a twentieth of it.
  expect(styleOf(crop()).left).toBe(`${((120 + 8) / 400) * 100}%`);
  fireEvent.keyDown(frame(), { key: "ArrowLeft" });
  fireEvent.keyDown(frame(), { key: "ArrowLeft" });
  expect(styleOf(crop()).left).toBe(`${((120 - 8) / 400) * 100}%`);
  fireEvent.keyDown(frame(), { key: "ArrowDown" });
  expect(styleOf(crop()).top).toBe(`${(28 / 200) * 100}%`);
  fireEvent.keyDown(frame(), { key: "ArrowUp" });
  expect(styleOf(crop()).top).toBe(`${(20 / 200) * 100}%`);
  fireEvent.keyDown(frame(), { key: "-" });
  fireEvent.keyDown(frame(), { key: "-" });
  expect(zoom().value).toBe("1");
  fireEvent.keyDown(frame(), { key: "=" });
  expect(zoom().value).toBe("1.25");
  const other = fireEvent.keyDown(frame(), { key: "a" });
  expect(other).toBe(true);
});

test("dragging moves the crop with the pointer; two fingers pinch to zoom", () => {
  render(<Picker />);
  choose();
  (frame() as HTMLElement).getBoundingClientRect = () => ({ width: 100, height: 100 }) as DOMRect;
  (frame() as HTMLElement).setPointerCapture = vi.fn();
  fireEvent.keyDown(frame(), { key: "+" });
  fireEvent.pointerDown(frame(), { pointerId: 1, clientX: 50, clientY: 50 });
  fireEvent.pointerMove(frame(), { pointerId: 1, clientX: 60, clientY: 50 });
  // 10 frame pixels are 40 picture pixels: the whole 400 shown in 100.
  expect(styleOf(crop()).left).toBe(`${((120 + 40) / 400) * 100}%`);
  // A pointer not pressed on it moves nothing.
  fireEvent.pointerMove(frame(), { pointerId: 9, clientX: 0, clientY: 0 });
  expect(styleOf(crop()).left).toBe(`${((120 + 40) / 400) * 100}%`);
  fireEvent.pointerDown(frame(), { pointerId: 2, clientX: 160, clientY: 50 });
  fireEvent.pointerMove(frame(), { pointerId: 2, clientX: 260, clientY: 50 });
  // From 100 apart to 200 apart: twice the zoom.
  expect(zoom().value).toBe("2.5");
  fireEvent.pointerUp(frame(), { pointerId: 2 });
  fireEvent.pointerCancel(frame(), { pointerId: 1 });
  fireEvent.pointerMove(frame(), { pointerId: 1, clientX: 0, clientY: 0 });
  expect(zoom().value).toBe("2.5");
});

test("the wheel zooms, without scrolling the page", () => {
  render(<Picker />);
  choose();
  const up = new WheelEvent("wheel", { deltaY: -100, cancelable: true });
  act(() => void frame().dispatchEvent(up));
  expect(up.defaultPrevented).toBe(true);
  expect(Number(zoom().value)).toBeCloseTo(Math.exp(0.2));
  act(() => void frame().dispatchEvent(new WheelEvent("wheel", { deltaY: 10_000, cancelable: true })));
  expect(zoom().value).toBe("1");
});

test("before the picture loads, moving and zooming do nothing", () => {
  render(<Picker />);
  fireEvent.drop(zone(), { dataTransfer: { files: [PICTURE] } });
  fireEvent.keyDown(frame(), { key: "+" });
  act(() => void frame().dispatchEvent(new WheelEvent("wheel", { deltaY: -100, cancelable: true })));
  fireEvent.pointerDown(frame(), { pointerId: 1, clientX: 0, clientY: 0 });
  expect(zoom().value).toBe("1");
});

test("Save crops it on a canvas at the output size and type, and hands out the blob, the rectangle and the file", async () => {
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as never);
  const blob = new Blob(["cropped"], { type: "image/png" });
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(blob));
  let finish = () => {};
  const onCrop = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  render(<Picker onCrop={onCrop} aspectRatio={2} outputWidth={300} type="image/png" quality={0.5} />);
  choose(400, 400);
  const save = screen.getByRole("button", { name: "Save" });
  await act(async () => void fireEvent.click(save));
  expect(drawImage).toHaveBeenCalledWith(image(), 0, 100, 400, 200, 0, 0, 300, 150);
  expect(toBlob).toHaveBeenCalledWith(expect.any(Function), "image/png", 0.5);
  expect(onCrop).toHaveBeenCalledWith({ blob, rectangle: { x: 0, y: 100, width: 400, height: 200 }, file: PICTURE });
  expect(save.getAttribute("data-state")).toBe("loading");
  await act(async () => finish());
  expect(save.getAttribute("data-state")).toBe("index");
});

test("a canvas that can't make the picture hands out nothing", async () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(null));
  const onCrop = vi.fn();
  render(<Picker onCrop={onCrop} />);
  choose();
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(onCrop).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "Save" }).getAttribute("data-state")).toBe("index");
});

test("the output is webp, 512 wide, at 0.9, by default", async () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: () => {} } as never);
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(null));
  const created = vi.spyOn(document, "createElement");
  render(<Picker />);
  choose();
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Save" })));
  const canvas = created.mock.results.find((each) => each.value instanceof HTMLCanvasElement)!.value;
  expect([canvas.width, canvas.height]).toEqual([512, 512]);
  expect(toBlob).toHaveBeenCalledWith(expect.any(Function), "image/webp", 0.9);
});

test("Choose Another goes back to the drop zone and lets the picture go", () => {
  const onCancel = vi.fn();
  render(<Picker onCancel={onCancel} />);
  choose();
  fireEvent.click(screen.getByRole("button", { name: "Choose Another" }));
  expect(onCancel).toHaveBeenCalledOnce();
  expect(screen.queryByRole("group")).toBeNull();
  expect(zone()).not.toBeNull();
  expect(revoked).toEqual(["blob:picture-1"]);
  choose();
  fireEvent.click(screen.getByRole("button", { name: "Choose Another" }));
  expect(revoked).toEqual(["blob:picture-1", "blob:picture-2"]);
});

test("the crop is outlined in cyan lines as each corner style would cut it: square, rounded and circle at once", () => {
  render(<Picker />);
  choose();
  const outlines = [...crop().querySelectorAll("[data-crop-corner]")];
  expect(outlines.map((outline) => outline.getAttribute("data-crop-corner"))).toEqual(["square", "rounded", "circle"]);
  expect(crop().getAttribute("aria-hidden")).toBe("true");
  const sheet = compiledStyle("picture-picker");
  expect(sheet).toMatch(/\.outline\)? \{[^}]*border: var\(--line-thickness\) var\(--line-style\) var\(--cyan-color\)/);
  expect(sheet).toMatch(/\[data-crop-corner=square\]\)? \{[^}]*border-radius: 0/);
  expect(sheet).toMatch(/\[data-crop-corner=rounded\]\)? \{[^}]*border-radius: var\(--rounded-corner-radius\)/);
  expect(sheet).toMatch(/\[data-crop-corner=circle\]\)? \{[^}]*border-radius: 50%/);
  // The whole picture in the frame, never wider than 320 nor taller.
  expect(sheet).toMatch(/\.frame \{[^}]*inline-size: min\(320px, 100%, 320px \* var\(--picture-ratio, 1\)\)/);
});

test("shape circle rounds the preview", () => {
  render(<Picker shape="circle" />);
  choose();
  expect(preview().getAttribute("data-style-corner")).toBe("circle");
});

test("it builds on Box: every base property reaches its column and wins over its defaults", () => {
  buildsOnBox(
    (base) => <Picker {...base} />,
    (container) => container.firstElementChild!,
  );
  followsThePointer(
    (base) => <Picker {...base} />,
    (container) => container.firstElementChild!,
  );
});

test("its parts build on Box", () => {
  buildsOnBox(
    (dropZone) => <Picker dropZone={dropZone} />,
    () => zone(),
  );
  const chosen = (find: () => Element) => () => {
    choose();
    return find();
  };
  buildsOnBox(
    (frame) => <Picker frame={frame} />,
    chosen(() => document.querySelector("[data-picture-frame]")!),
  );
  buildsOnBox(
    (zoomBox) => <Picker zoomBox={zoomBox} />,
    chosen(() => document.querySelector("[data-picture-zoom]")!),
  );
  buildsOnBox(
    (preview) => <Picker preview={preview} />,
    chosen(() => document.querySelector("[data-picture-preview]")!),
  );
  buildsOnBox(
    (saveButton) => <Picker saveButton={saveButton} />,
    chosen(() => document.querySelector("[data-picture-save]")!),
    { without: ["as"] },
  );
  buildsOnBox(
    (cancelButton) => <Picker cancelButton={cancelButton} />,
    chosen(() => document.querySelector("[data-picture-cancel]")!),
    { without: ["as"] },
  );
});

test("a property passed as undefined keeps its default", () => {
  const { container } = render(<Picker color={undefined} />);
  expect(container.firstElementChild!.getAttribute("data-color")).toBe("index");
});
