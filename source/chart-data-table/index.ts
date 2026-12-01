import type { ChartTable } from "@sharadox/graphical-user-interface-web-library/chart-frame/type";

/** An element holding a text. */
function cell(name: "th" | "td" | "caption", text: string, scope?: "col" | "row"): HTMLElement {
  const element = document.createElement(name);
  element.textContent = text;
  if (scope) element.setAttribute("scope", scope);
  return element;
}

/**
 * Fills a chart's table for screen readers with its numbers, straight in the page (thousands of rows in a few
 * milliseconds, none of them a component): its caption, a row of column headings, and a row per category, each led by
 * its row heading. Everything is text, never markup. Anything it held before is replaced.
 *
 * @example
 * fillChartTable(table, "Sales", { head: ["", "Shop"], rows: [["Jan", "10"]] });
 */
export function fillChartTable(table: HTMLTableElement, label: string, { head, rows }: ChartTable) {
  const headings = document.createElement("tr");
  headings.append(...head.map((heading) => cell("th", heading, "col")));
  const header = document.createElement("thead");
  header.append(headings);
  const body = document.createElement("tbody");
  for (const [heading, ...cells] of rows) {
    const row = document.createElement("tr");
    row.append(cell("th", heading!, "row"), ...cells.map((text) => cell("td", text)));
    body.append(row);
  }
  table.replaceChildren(cell("caption", label), header, body);
}
