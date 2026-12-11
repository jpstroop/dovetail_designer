import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { ProblemText } from "../../src/ui/ProblemText";

describe("ProblemText", () => {
  it("announces a problem", () => {
    render(<ProblemText text="Must be greater than zero" id="width-problem" />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("Must be greater than zero");
    expect(alert.className).toBe("dtaw-problem");
    expect(alert.id).toBe("width-problem");
  });

  it("shows nothing when there is no problem", () => {
    const { container } = render(<ProblemText text={undefined} />);
    expect(container.childElementCount).toBe(0);
  });
});
