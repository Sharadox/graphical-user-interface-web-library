import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { Button } from "@sharadox/graphical-user-interface-web-library/button";
import { ButtonDefault } from "@sharadox/graphical-user-interface-web-library/button-default";

afterEach(cleanup);

test("buttons inside take its look over their own defaults; what is passed to a button still wins", () => {
  render(
    <ButtonDefault.Provider value={{ variant: "transparent", color: "brand", size: undefined }}>
      <Button>Inside</Button>
      <Button variant="filled">Passed</Button>
    </ButtonDefault.Provider>,
  );
  const inside = screen.getByRole("button", { name: "Inside" });
  expect(inside.getAttribute("data-variant")).toBe("transparent");
  expect(inside.getAttribute("data-color")).toBe("brand");
  expect(screen.getByRole("button", { name: "Passed" }).getAttribute("data-variant")).toBe("filled");
  cleanup();
  // Nothing around it: the button's own defaults.
  render(<Button>Alone</Button>);
  expect(screen.getByRole("button", { name: "Alone" }).getAttribute("data-variant")).toBe("outlined");
});
