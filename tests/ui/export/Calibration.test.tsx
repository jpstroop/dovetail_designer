import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { Calibration } from "../../../src/ui/export/Calibration";
import { calibrationLength } from "../../../src/ui/export/Calibration";

describe("Calibration", () => {
  it("draws a 2″ bar in inches", () => {
    render(<Calibration units="in" />);
    const bar = screen.getByRole("img", { name: "Calibration bar, 2 inches" });
    expect(bar.getAttribute("width")).toBe("2.2in");
    expect(bar.querySelectorAll("line")).toHaveLength(9);
    expect([...bar.querySelectorAll("text")].map((t) => t.textContent)).toEqual(["0″", "1″", "2″"]);
    expect(calibrationLength("in")).toBe("2″");
  });

  it("draws a 50 mm bar in millimeters", () => {
    render(<Calibration units="mm" />);
    const bar = screen.getByRole("img", { name: "Calibration bar, 50 millimeters" });
    expect(bar.getAttribute("width")).toBe("55.08mm");
    expect(bar.querySelectorAll("line")).toHaveLength(11);
    expect(bar.querySelectorAll("text")).toHaveLength(6);
    expect(calibrationLength("mm")).toBe("50 mm");
  });
});
