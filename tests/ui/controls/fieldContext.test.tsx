import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import type { JSX } from "react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { FieldScope } from "../../../src/ui/controls/fieldContext";
import { useFieldId } from "../../../src/ui/controls/fieldContext";

function Shown(): JSX.Element {
  return <p>{useFieldId("width")}</p>;
}

describe("useFieldId", () => {
  it("prefixes an id with the nearest scope's", () => {
    render(
      <>
        <Shown />
        <FieldScope value="wizard-">
          <Shown />
        </FieldScope>
      </>,
    );
    expect(screen.getAllByRole("paragraph").map((p) => p.textContent)).toEqual([
      "width",
      "wizard-width",
    ]);
  });
});
