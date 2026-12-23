import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { within } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { PinTable } from "../../../src/ui/summary/PinTable";
import { makeDesign } from "../../support/makeDesign";
import { secretJoint } from "../../support/makeDesign";
import { fittedOf } from "../../support/makeDesign";

describe("PinTable", () => {
  it("lists the joint and every pin and tail from the bottom edge", () => {
    const { summary } = fittedOf(makeDesign());
    render(<PinTable summary={summary} units="in" />);
    screen.getByText(summary.lines[0] ?? "");
    const table = screen.getByRole("table", { name: "Pins and tails" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Part", "From the bottom edge", "At the baseline", "At the end"]);
    const rows = within(table).getAllByRole("row");
    expect(rows).toHaveLength(1 + summary.rows.length);
    expect(within(rows[1] ?? table).getByRole("rowheader").textContent).toBe("Pin 1");
    expect(within(rows[2] ?? table).getByRole("rowheader").textContent).toBe("Tail 1");
    expect(within(rows[2] ?? table).getAllByRole("cell")[1]?.textContent).toBe("1″");
  });

  it.each(["in", "mm"] as const)("marks the table with its units, %s", (units) => {
    render(<PinTable summary={fittedOf(makeDesign()).summary} units={units} />);
    expect(screen.getByRole("table", { name: "Pins and tails" }).className).toBe(units);
  });

  it("names a secret mitered joint's miters by their edges", () => {
    const { summary } = fittedOf(makeDesign({ joint: secretJoint(), layout: { type: "even" } }));
    render(<PinTable summary={summary} units="in" />);
    const headers = screen.getAllByRole("rowheader").map((header) => header.textContent);
    expect(headers[0]).toBe("Bottom miter");
    expect(headers[1]).toBe("Pin 1");
    expect(headers.at(-1)).toBe("Top miter");
  });
});
