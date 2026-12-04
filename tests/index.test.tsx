import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { DovetailDesigner } from "../src/index";

describe("DovetailDesigner", () => {
  it("mounts the designer", () => {
    render(<DovetailDesigner />);
    expect(screen.getByRole("heading", { name: "Dovetail Designer" })).toBeTruthy();
  });
});
