import { expect, test } from "vitest";
import { fillChartTable } from "@sharadox/graphical-user-interface-web-library/chart-data-table";

test("fills a table with its caption, its column headings and its rows, each led by its row heading, as text", () => {
  const table = document.createElement("table");
  table.append(document.createElement("tbody"));
  fillChartTable(table, "Sales <b>", { head: ["", "Shop"], rows: [["Jan", "<i>10</i>"]] });
  expect(table.querySelector("caption")!.textContent).toBe("Sales <b>");
  expect([...table.querySelectorAll("thead th")].map((cell) => [cell.textContent, cell.getAttribute("scope")])).toEqual(
    [
      ["", "col"],
      ["Shop", "col"],
    ],
  );
  const row = table.querySelector("tbody tr")!;
  expect(row.firstElementChild!.getAttribute("scope")).toBe("row");
  expect(row.lastElementChild!.textContent).toBe("<i>10</i>");
  expect(table.querySelector("i")).toBeNull();
  // Filled again, it holds only the new numbers.
  fillChartTable(table, "Visits", { head: ["", "Visits"], rows: [] });
  expect(table.querySelectorAll("tbody tr")).toHaveLength(0);
  expect(table.querySelectorAll("caption")).toHaveLength(1);
});
